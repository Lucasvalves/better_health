import { Worker } from 'bullmq'
import { redisConnection, appointmentQueue } from './appointmentQueue'
import { NotificationService } from '../services/NotificationService'

const notificationService = new NotificationService()

const appointmentWorker = new Worker(
	'appointments',
	async (job) => {
		const { patientName, patientEmail, doctorName, specialty, date } = job.data

		await notificationService.sendAppointmentConfirmation({
			patientName,
			patientEmail,
			doctorName,
			specialty,
			date: new Date(date),
		})
	},
	{ connection: redisConnection }
)

appointmentWorker.on('completed', (job) => {
	console.log(`Notification sent for appointment job ${job.id}`)
})

appointmentWorker.on('failed', (job, error) => {
	console.error(`Notification failed for job ${job?.id}:`, error.message)
})

export { appointmentWorker }
