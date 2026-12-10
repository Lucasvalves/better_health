import {
	ICreate,
	ICreateAvailableDays,
	IFilter,
	IObject,
} from '../interfaces/AppointmentsInterface'
import { AppointmentsRepository } from '../repositories/AppointmentsRepository'
import { DoctorsRepository } from '../repositories/DoctorsRepository'
import { TimesRepository } from '../repositories/TimesRepository'
import { SpecialtiesRepository } from '../repositories/SpecialtiesRepository'
import { getMinutes, addMinutes } from 'date-fns'
import { breakTimeRange, splitByvalue, chunk } from '../utils/util'
import {
	addDaysToKey,
	clinicDateKey,
	clinicDateTimeToUtc,
	clinicDayRange,
	clinicTime,
	clinicWeekday,
	formatKeyBR,
	wallClockTime,
	weekdayOfKey,
} from '../utils/clinicTime'
import { PatientsRepository } from '../repositories/PatientsRepository'
import { appointmentQueue } from '../queues/appointmentQueue'

class AppointmentsServices {
	private appointmentsRepository: AppointmentsRepository
	private patientsRepository: PatientsRepository
	private doctorsRepository: DoctorsRepository
	private specialtiesRepository: SpecialtiesRepository
	private timesRepository: TimesRepository

	constructor() {
		this.appointmentsRepository = new AppointmentsRepository()
		this.patientsRepository = new PatientsRepository()
		this.doctorsRepository = new DoctorsRepository()
		this.specialtiesRepository = new SpecialtiesRepository()
		this.timesRepository = new TimesRepository()
	}
	async store({ patients_id, specialties_id, doctors_id, date }: ICreate) {
		const doctors = await this.doctorsRepository.findDoctorId(doctors_id)
		const specialty = await this.specialtiesRepository.find(specialties_id)
		const patients = await this.patientsRepository.findPatient(patients_id)

		if (!specialty) {
			throw new Error('Especialidade inválida.')
		}
		if (specialty?.id != doctors?.specialties_id) {
			throw new Error('Este médico não atende esta especialidade.')
		}
		if (!patients) {
			throw new Error('Paciente inválido.')
		}

		const appointmentStart = new Date(date)
		const dayOfWeek = clinicWeekday(appointmentStart)

		const doctorTimes = await this.timesRepository.findByDoctorAndDay(
			doctors_id,
			dayOfWeek,
			appointmentStart,
		)

		if (doctorTimes.length === 0) {
			throw new Error('O médico não possui agenda neste dia.')
		}

		const appointmentEnd = addMinutes(
			appointmentStart,
			getMinutes(specialty.duration),
		)
		const appointmentDay = clinicDateKey(appointmentStart)

		const fitsInSchedule = doctorTimes.some((t) => {
			const start = clinicDateTimeToUtc(
				appointmentDay,
				wallClockTime(t.startHour),
			)
			const end = clinicDateTimeToUtc(appointmentDay, wallClockTime(t.endHour))

			return appointmentStart >= start && appointmentEnd <= end
		})

		if (!fitsInSchedule) {
			throw new Error('O horário está fora da agenda do médico.')
		}

		const existingAppointments =
			await this.appointmentsRepository.findByDoctorsId(doctors_id, date)

		const hasConflict = existingAppointments.some((app) => {
			const existingStart = app.date
			const existingEnd = addMinutes(
				app.date,
				getMinutes(app.Specialties.duration),
			)

			return appointmentStart < existingEnd && existingStart < appointmentEnd
		})

		if (hasConflict) {
			throw new Error('O médico já possui uma consulta neste horário.')
		}

		const result = await this.appointmentsRepository.create({
			patients_id,
			specialties_id,
			doctors_id,
			date,
		})

		if (patients.email) {
			await appointmentQueue.add('send-confirmation', {
				patientName: patients.name,
				patientEmail: patients.email,
				doctorName: doctors!.name,
				specialty: specialty.name,
				date: date,
			})
		}

		return result
	}

	async index({ range, specialties_id }: IFilter) {
		if (range.start != undefined && range.end != undefined) {
			const start = clinicDayRange(range.start).start
			const end = clinicDayRange(range.end).end

			const result = await this.appointmentsRepository.find({
				specialties_id,
				start,
				end,
			})
			return result
		}

		throw new Error('Data inicial ou final não informada.')
	}

	async availableDays({ date, specialties_id }: ICreateAvailableDays) {
		const specialty = await this.specialtiesRepository.find(specialties_id)
		if (!specialty) {
			throw new Error('Especialidade não encontrada.')
		}
		const schedule = []
		let doctrs: IObject = []
		const now = new Date()
		const tomorrowKey = addDaysToKey(clinicDateKey(now), 1)
		const requestedKey = clinicDateKey(date)
		const firstKey = requestedKey > tomorrowKey ? requestedKey : tomorrowKey

		const minutesDuration = getMinutes(specialty.duration)

		const timers = await this.timesRepository.allTimes()

		for (let i = 0; i <= 365 && schedule.length <= 7; i++) {
			const dayKey = addDaysToKey(firstKey, i)
			const weekday = weekdayOfKey(dayKey)
			const middayOfDay = clinicDateTimeToUtc(dayKey, '12:00')

			const validSpaces = timers.filter((timer) => {
				const coversDay =
					timer.startDate <= middayOfDay && timer.endDate >= middayOfDay
				const isValidNow =
					timer.validFrom <= now &&
					(timer.validUntil === null || timer.validUntil >= now)

				return (
					timer.days === weekday &&
					timer.specialties_id === specialties_id &&
					coversDay &&
					isValidNow
				)
			})

			if (validSpaces.length > 0) {
				let allDayTimers: IObject = {}
				for (let space of validSpaces) {
					let doctors_id = space.doctors_id
					if (!allDayTimers[doctors_id]) {
						allDayTimers[doctors_id] = []
					}

					allDayTimers[doctors_id] = [
						...allDayTimers[doctors_id],
						...breakTimeRange(
							dayKey,
							wallClockTime(space.startHour),
							wallClockTime(space.endHour),
							minutesDuration,
						),
					]
				}
				for (let doctors_id of Object.keys(allDayTimers)) {
					const schedules = await this.appointmentsRepository.findByDoctorsId(
						doctors_id,
						middayOfDay,
					)

					let busySchedules: IObject = schedules
						.map((schedule) => ({
							start: clinicTime(schedule.date),
							end: clinicTime(
								addMinutes(
									schedule.date,
									getMinutes(schedule.Specialties.duration),
								),
							),
						}))
						.flat()

					busySchedules = busySchedules
						.map((timer: string) => Object.values(timer))
						.flat()

					let freeTimer: IObject = splitByvalue(
						allDayTimers[doctors_id]?.map((freeTimer: string) => {
							return busySchedules.includes(freeTimer) ? '-' : freeTimer
						}),
						'-',
					)
						.filter((space) => space.length > 0)
						.flat()

					freeTimer = chunk(freeTimer, 2)

					allDayTimers[doctors_id] = freeTimer
				}
				const doctorsTotal = Object.keys(allDayTimers).length
				if (doctorsTotal > 0) {
					doctrs.push(Object.keys(allDayTimers))
					schedule.push({
						[formatKeyBR(dayKey)]: allDayTimers,
					})
				}
			}
		}

		doctrs = [...new Set(doctrs.flat())]

		return {
			doctrs,
			schedule,
		}
	}
	async findAppointmentsPatient(patient_id: string) {
		const patient = await this.patientsRepository.findPatient(patient_id)

		if (!patient) {
			throw new Error('Paciente inválido.')
		}

		const result =
			await this.appointmentsRepository.findAppointmentsPatient(patient_id)

		return result
	}

	async delete(id: string) {
		const appointment = await this.appointmentsRepository.findAppointment(id)

		if (!appointment) {
			throw new Error('Consulta não encontrada.')
		}

		const result = await this.appointmentsRepository.delete(id)

		return result
	}

	async update(id: string, newDate: string) {
		const appointment = await this.appointmentsRepository.findAppointment(id)

		if (!appointment) {
			throw new Error('Consulta não encontrada.')
		}

		const specialty = await this.specialtiesRepository.find(
			appointment.specialties_id,
		)

		if (!specialty) {
			throw new Error('Especialidade inválida.')
		}

		const appointmentStart = new Date(newDate)
		const appointmentEnd = addMinutes(
			appointmentStart,
			getMinutes(specialty.duration),
		)

		const existingAppointments =
			await this.appointmentsRepository.findByDoctorsId(
				appointment.doctors_id,
				appointmentStart,
			)

		const hasConflict = existingAppointments.some((app) => {
			if (app.id === id) {
				return false
			}

			const existingStart = app.date
			const existingEnd = addMinutes(
				app.date,
				getMinutes(app.Specialties.duration),
			)

			return appointmentStart < existingEnd && existingStart < appointmentEnd
		})

		if (hasConflict) {
			throw new Error('O médico já possui uma consulta neste horário.')
		}

		const result = await this.appointmentsRepository.update(
			id,
			appointmentStart,
		)

		return result
	}
}
export { AppointmentsServices }
