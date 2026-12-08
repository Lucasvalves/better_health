import { ICreate, IUpdate } from '../interfaces/PatientsInterface'
import { PatientsRepository } from '../repositories/PatientsRepository'

class PatientsServices {
	private patientsRepository: PatientsRepository

	constructor() {
		this.patientsRepository = new PatientsRepository()
	}
	async create({ name, cpf, user_id, phone, email }: ICreate) {
		const findByPatient = await this.patientsRepository.findByCpf(cpf)

		if (findByPatient) throw new Error('Este CPF já está cadastrado.')

		const create = await this.patientsRepository.create({
			name,
			cpf,
			user_id,
			phone,
			email,
		})

		return create
	}
	async index() {
		const result = await this.patientsRepository.findAll()

		return result
	}
	async findPatientsById(id: string) {
		const result = await this.patientsRepository.findPatient(id)

		if (!result) throw new Error('Paciente não encontrado.')

		return result
	}
	async findPatientsByCpf(cpf: string) {
		const result = await this.patientsRepository.findByCpf(cpf)

		if (!result) throw new Error('Paciente não encontrado.')

		return result
	}
	async update({ id, name, cpf, phone, email }: IUpdate) {
		const findPhone = await this.patientsRepository.findByPhone(id, phone)

		const findPatientsById = await this.patientsRepository.findPatient(id)

		if (findPatientsById?.cpf != cpf) {
			const findByPatient = await this.patientsRepository.findByCpf(cpf)
			const findPhone = await this.patientsRepository.findByPhone(id, phone)

			if (findByPatient) {
				throw new Error('Este CPF já está vinculado a outro paciente.')
			}
			if (findPhone) {
				const result = await this.patientsRepository.updateCpfAndName(
					id,
					name,
					cpf
				)
				return result
			}
			const result = await this.patientsRepository.updateAllData({
				id,
				name,
				cpf,
				phone,
				email,
			})

			return result
		}

		if (findPhone) throw new Error('O número de telefone é o mesmo já cadastrado.')

		const result = await this.patientsRepository.updatePhone(id, phone)

		return result
	}
	async delete(id: string) {
		const result = await this.patientsRepository.delete(id)

		if (!result) {
			throw new Error('Paciente não encontrado.')
		}

		return result
	}
}
export { PatientsServices }
