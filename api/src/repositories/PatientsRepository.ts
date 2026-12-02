import { prisma } from '../database/prisma'
import { ICreate, IUpdate } from '../interfaces/PatientsInterface'

class PatientsRepository {
	async create({ name, cpf, user_id, phone, email }: ICreate) {
		const result = await prisma.patients.create({
			data: {
				name,
				cpf,
				user_id,
				phone,
				email,
			},
			include: {
				Users: true,
			},
		})
		return result
	}
	async findByCpf(cpf: string) {
		const patient = await prisma.patients.findFirst({
			where: { cpf },
		})

		return patient
	}
	async findAll() {
		const pacinets = await prisma.patients.findMany()
		return pacinets
	}
	async findPatient(id: string) {
		const pacinets = await prisma.patients.findFirst({
			where: { id },
		})
		return pacinets
	}
	async findByPhone(id: string, phone: string) {
		const patient = await prisma.patients.findFirst({
			where: { id, phone },
		})

		return patient
	}

	async updateAllData({ id, name, cpf, phone, email }: IUpdate) {
		const result = await prisma.patients.update({
			where: { id },
			data: {
				name,
				cpf,
				phone,
				email,
			},
		})
		return result
	}
	async updatePhone(id: string, phone: string) {
		const result = await prisma.patients.update({
			where: { id },
			data: {
				phone,
			},
		})
		return result
	}
	async updateCpfAndName(id: string, name: string, cpf: string) {
		const result = await prisma.patients.update({
			where: { id },
			data: {
				name,
				cpf,
			},
		})
		return result
	}
	async delete(id: string) {
		const result = await prisma.patients.delete({
			where: { id },
		})
		return result
	}
}

export { PatientsRepository }
