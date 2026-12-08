import { prisma } from '../database/prisma'
import { ICreateDB } from '../interfaces/TimesInterfaces'

class TimesRepository {
	async create({
		days,
		validFrom,
		validUntil,
		startDate,
		endDate,
		startHour,
		endHour,
		specialties_id,
		doctors_id,
	}: ICreateDB) {
		const result = await prisma.times.create({
			data: {
				days,
				validFrom,
				validUntil,
				startDate,
				endDate,
				startHour,
				endHour,
				specialties_id,
				doctors_id,
			},
			include: {
				Doctors: true,
				Specialties: true,
			},
		})
		return result
	}

	async allTimes() {
		const result = await prisma.times.findMany({
			include: {
				Doctors: true,
				Specialties: true,
			},
		})
		return result
	}

	async findBySpecialties(specialties_id: string) {
		const result = await prisma.times.findMany({
			where: { specialties_id },
		})
		return result
	}

	async delete(id: string) {
		const result = await prisma.times.delete({
			where: { id },
		})
		return result
	}

	// date: the appointment date being booked (or the day being checked)
	async findByDoctorAndDay(doctors_id: string, day: number, date: Date) {
		const now = new Date()
		const result = await prisma.times.findMany({
			where: {
				doctors_id,
				days: day,
				// The Times record must cover this specific date
				startDate: { lte: date },
				endDate: { gte: date },
				// The schedule must still be in its validity window
				validFrom: { lte: now },
				OR: [
					{ validUntil: null },
					{ validUntil: { gte: now } },
				],
			},
		})
		return result
	}
}

export { TimesRepository }
