import { compare, hash } from 'bcrypt'
import { ICreate, IUpdate } from '../interfaces/UserInterface'
import { UsersRepository } from '../repositories/UsersRepository'
import { sign } from 'jsonwebtoken'
import { Upload } from '@aws-sdk/lib-storage'
import { s3 } from '../config/aws'
import { v4 as uuid } from 'uuid'

class UsersServices {
	private usersRepository: UsersRepository
	constructor() {
		this.usersRepository = new UsersRepository()
	}
	async create({ name, email, password }: ICreate) {
		const hashPassword = await hash(password, 10)

		const create = await this.usersRepository.create({
			name,
			email,
			password: hashPassword,
		})
		return create
	}
	async auth(email: string, password: string) {
		const findUser = await this.usersRepository.findUserByEmail(email)
		if (!findUser) {
			throw new Error('Usuário ou senha inválidos.')
		}

		const passwordMatch = await compare(password, findUser.password)

		if (!passwordMatch) {
			throw new Error('Usuário ou senha inválidos.')
		}
		let scretKey: string | undefined = process.env.ACCESS_KEY_TOKEN

		if (!scretKey) {
			throw new Error('Chave de token não configurada.')
		}
		const token = sign({ email }, scretKey, {
			subject: findUser.id,
			expiresIn: '365d',
			//expiresIn: 60 * 15,
		})

		return {
			token,
			user: {
				name: findUser.name,
				email: findUser.email,
			},
		}
	}
	async update({ oldPassword, newPassword, avatar_url, user_id }: IUpdate) {
		let password
		if (oldPassword && newPassword) {
			const findUserById = await this.usersRepository.findUserById(user_id)
			console.log('🚀 ~ UsersServices ~ update ~ findUserById:', findUserById)
			if (!findUserById) {
				throw new Error('Usuário não encontrado.')
			}
			if (oldPassword === newPassword) {
				throw new Error('A nova senha deve ser diferente da atual.')
			}

			console.log('OldPassword:', oldPassword)
			console.log('DB Password:', findUserById.password)
			const passwordMatch = await compare(oldPassword, findUserById.password)
			console.log('🚀 ~ UsersServices ~ update ~ passwordMatch:', passwordMatch)

			if (!passwordMatch) {
				throw new Error('Senha incorreta.')
			}
			password = await hash(newPassword, 10)

			const result = await this.usersRepository.updatePassword(
				password,
				user_id
			)

			return result
		}
		if (avatar_url) {
			const uploadImage = avatar_url?.buffer
			const uploadS3 = await new Upload({
				client: s3,
				params: {
					Bucket: 'better-health',
					Key: `${uuid()}-${avatar_url?.originalname}`,
					Body: uploadImage,
				},
			}).done()

			if (!uploadS3.Location) {
				throw new Error('Não foi possível enviar a imagem.')
			}

			const result = await this.usersRepository.update(
				uploadS3.Location,
				user_id
			)
			return result
		}
	}
	async findUserById(id: string) {
		const result = await this.usersRepository.findUserById(id)

		if (!result) throw new Error('Usuário não encontrado.')

		return result
	}
}
export { UsersServices }
