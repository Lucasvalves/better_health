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

	async findByDoctorAndDay(doctors_id: string, day: number) {
		const now = new Date()
		const result = await prisma.times.findMany({
			where: {
				doctors_id,
				days: day,
				startDate: { lte: now },
				endDate: { gte: now },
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
