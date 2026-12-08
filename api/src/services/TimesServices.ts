import { ICreate } from '../interfaces/TimesInterfaces'
import { DoctorsRepository } from '../repositories/DoctorsRepository'
import { TimesRepository } from '../repositories/TimesRepository'
import { convertHourToDateTime } from '../utils/util'
import { startOfDay, endOfDay, getDay, parseISO } from 'date-fns'

class TimesServices {
	private timesRepository: TimesRepository
	private doctorsRepository: DoctorsRepository

	constructor() {
		this.timesRepository = new TimesRepository()
		this.doctorsRepository = new DoctorsRepository()
	}

	async store({
		dates,
		startHour,
		endHour,
		doctors_id,
		specialties_id,
		validFrom,
		validUntil,
	}: ICreate) {
		const findDoctorSpecialties = await this.doctorsRepository.findDoctorId(
			doctors_id
		)

		if (findDoctorSpecialties?.specialties_id !== specialties_id) {
			throw new Error('This doctor does not provide the specified specialty')
		}

		const formattedStart = convertHourToDateTime(startHour)
		const formattedEnd = convertHourToDateTime(endHour)

		// validFrom defaults to today, validUntil is optional
		const resolvedValidFrom = validFrom ? parseISO(validFrom) : new Date()
		const resolvedValidUntil = validUntil ? parseISO(validUntil) : null

		const results = []

		for (const dateStr of dates) {
			const date = new Date(dateStr)
			const days = getDay(date)
			const startDate = startOfDay(date)
			const endDate = endOfDay(date)

			const existingTimes = await this.timesRepository.findByDoctorAndDay(
				doctors_id,
				days,
				startDate
			)

			const conflict = existingTimes.some((t) => {
				const eStart = new Date(t.startDate)
				const eEnd = new Date(t.endDate)
				const sStart = new Date(t.startHour)
				const sEnd = new Date(t.endHour)

				const dateOverlap = startDate <= eEnd && endDate >= eStart
				const hourOverlap = formattedStart < sEnd && sStart < formattedEnd

				return dateOverlap && hourOverlap
			})

			if (conflict) {
				throw new Error(
					`This doctor already has a schedule on ${dateStr} at this time`
				)
			}

			const result = await this.timesRepository.create({
				days,
				validFrom: resolvedValidFrom,
				validUntil: resolvedValidUntil,
				startDate,
				endDate,
				startHour: formattedStart,
				endHour: formattedEnd,
				specialties_id,
				doctors_id,
			})

			results.push(result)
		}

		return results
	}

	async find() {
		return this.timesRepository.allTimes()
	}

	async findBySpecialties(specialties_id: string) {
		const result = await this.timesRepository.findBySpecialties(specialties_id)
		if (result.length === 0) {
			throw new Error("specialties_id doesn't exists")
		}
		return result
	}

	async delete(id: string) {
		const result = await this.timesRepository.delete(id)
		if (!result) {
			throw new Error("Time doesn't exists")
		}
		return result
	}
}

export { TimesServices }
