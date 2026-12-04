import { Queue } from 'bullmq'

const password = process.env.REDIS_PASSWORD || undefined

const redisConnection = {
	host: process.env.REDIS_HOST || 'localhost',
	port: Number(process.env.REDIS_PORT) || 6380,
	password,
	tls: password ? {} : undefined,
}

const appointmentQueue = new Queue('appointments', {
	connection: redisConnection,
})

export { appointmentQueue, redisConnection }
