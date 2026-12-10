jest.mock('../queues/appointmentQueue', () => ({
	appointmentQueue: { add: jest.fn() },
}))

import { AppointmentsServices } from '../services/AppointmentsServices'
import { TimesServices } from '../services/TimesServices'
import {
	clinicDateKey,
	clinicDateTimeToUtc,
	clinicDayRange,
	wallClockTime,
	weekdayOfKey,
} from '../utils/clinicTime'

const SPECIALTY_ID = 'specialty-1'
const DOCTOR_ID = 'doctor-1'
const NOW = new Date('2026-12-08T14:13:00.000Z')

const specialty = {
	id: SPECIALTY_ID,
	name: 'Dermatologia',
	duration: new Date('2029-02-01T00:30:00.000Z'),
}

const wednesdaySchedule = {
	id: 'times-1',
	days: 3,
	validFrom: new Date('2026-12-01T00:00:00.000Z'),
	validUntil: null,
	startDate: new Date('2026-12-09T03:00:00.000Z'),
	endDate: new Date('2026-12-10T02:59:59.999Z'),
	startHour: new Date('1970-01-01T08:00:00.000Z'),
	endHour: new Date('1970-01-01T10:00:00.000Z'),
	doctors_id: DOCTOR_ID,
	specialties_id: SPECIALTY_ID,
}

function appointmentsService(
	appointments: Array<{ date: Date }> = [],
	times = [wednesdaySchedule]
) {
	const service = new AppointmentsServices() as any
	const created: unknown[] = []
	service.specialtiesRepository = { find: jest.fn(async () => specialty) }
	service.doctorsRepository = {
		findDoctorId: jest.fn(async () => ({
			id: DOCTOR_ID,
			name: 'Dra. Erica',
			specialties_id: SPECIALTY_ID,
		})),
	}
	service.patientsRepository = {
		findPatient: jest.fn(async () => ({ id: 'patient-1', name: 'Lucas' })),
	}
	service.timesRepository = {
		allTimes: jest.fn(async () => times),
		findByDoctorAndDay: jest.fn(async () => times),
	}
	service.appointmentsRepository = {
		findByDoctorsId: jest.fn(async () =>
			appointments.map((appointment) => ({
				...appointment,
				Specialties: specialty,
			}))
		),
		create: jest.fn(async (data: unknown) => {
			created.push(data)
			return data
		}),
	}
	return { service: service as AppointmentsServices, created }
}

describe('Clinic time zone', () => {
	beforeEach(() => {
		jest.useFakeTimers({ now: NOW })
	})

	afterEach(() => {
		jest.useRealTimers()
	})

	it('reads dates and hours in the clinic time zone', () => {
		expect(clinicDateKey('2026-12-09T03:00:00.000Z')).toBe('2026-12-09')
		expect(clinicDateKey('2026-12-09T02:59:00.000Z')).toBe('2026-12-08')
		expect(clinicDateKey('2026-12-09')).toBe('2026-12-09')
		expect(weekdayOfKey('2026-12-09')).toBe(3)
		expect(clinicDateTimeToUtc('2026-12-09', '08:00').toISOString()).toBe(
			'2026-12-09T11:00:00.000Z'
		)
		expect(wallClockTime(new Date('1970-01-01T08:00:00.000Z'))).toBe('08:00')
		expect(clinicDayRange('2026-12-09T15:00:00.000Z')).toEqual({
			start: new Date('2026-12-09T03:00:00.000Z'),
			end: new Date('2026-12-10T03:00:00.000Z'),
		})
	})

	it('creates the schedule for the picked day in the clinic time zone', async () => {
		const service = new TimesServices() as any
		const create = jest.fn(async (data: unknown) => data)
		service.doctorsRepository = {
			findDoctorId: jest.fn(async () => ({ specialties_id: SPECIALTY_ID })),
		}
		service.timesRepository = {
			findByDoctorAndDay: jest.fn(async () => []),
			create,
		}

		await (service as TimesServices).store({
			dates: ['2026-12-09T03:00:00.000Z'],
			startHour: '08:00',
			endHour: '10:00',
			doctors_id: DOCTOR_ID,
			specialties_id: SPECIALTY_ID,
		})

		expect(create).toHaveBeenCalledWith(
			expect.objectContaining({
				days: 3,
				startDate: new Date('2026-12-09T03:00:00.000Z'),
				endDate: new Date('2026-12-10T02:59:59.999Z'),
				startHour: new Date('1970-01-01T08:00:00.000Z'),
				endHour: new Date('1970-01-01T10:00:00.000Z'),
			})
		)
	})

	it('shows tomorrow and does not repeat a dated schedule on the next weeks', async () => {
		const { service } = appointmentsService()

		const result = await service.availableDays({
			date: NOW,
			specialties_id: SPECIALTY_ID,
		})

		expect(result.schedule).toEqual([
			{
				'09-12-2026': {
					[DOCTOR_ID]: [
						['08:00', '08:30'],
						['09:00', '09:30'],
					],
				},
			},
		])
	})

	it('hides schedules that are no longer valid', async () => {
		const { service } = appointmentsService([], [
			{ ...wednesdaySchedule, validUntil: new Date('2026-12-07T00:00:00.000Z') } as any,
		])

		const result = await service.availableDays({
			date: NOW,
			specialties_id: SPECIALTY_ID,
		})

		expect(result.schedule).toEqual([])
	})

	it('marks a booked slot as busy using the clinic time', async () => {
		const { service } = appointmentsService([
			{ date: new Date('2026-12-09T11:30:00.000Z') },
		])

		const result = await service.availableDays({
			date: NOW,
			specialties_id: SPECIALTY_ID,
		})

		const slots = (result.schedule[0] as any)['09-12-2026'][DOCTOR_ID].flat()
		expect(slots).not.toContain('08:30')
		expect(slots).toContain('08:00')
	})

	it('accepts an appointment inside the schedule in the clinic time zone', async () => {
		const { service, created } = appointmentsService([], [
			{ ...wednesdaySchedule, endHour: new Date('1970-01-01T12:00:00.000Z') },
		])

		await service.store({
			patients_id: 'patient-1',
			specialties_id: SPECIALTY_ID,
			doctors_id: DOCTOR_ID,
			date: new Date('2026-12-09T14:00:00.000Z'),
		})

		expect(created).toHaveLength(1)
	})

	it('rejects an appointment that ends after the schedule', async () => {
		const { service } = appointmentsService([], [
			{ ...wednesdaySchedule, endHour: new Date('1970-01-01T12:00:00.000Z') },
		])

		await expect(
			service.store({
				patients_id: 'patient-1',
				specialties_id: SPECIALTY_ID,
				doctors_id: DOCTOR_ID,
				date: new Date('2026-12-09T14:45:00.000Z'),
			})
		).rejects.toThrow('O horário está fora da agenda do médico.')
	})
})
