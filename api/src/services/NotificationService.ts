import AWS from 'aws-sdk'

const ses = new AWS.SES({
	accessKeyId: process.env.AWS_ACCESS_KEY_ID,
	secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	region: process.env.AWS_REGION,
})

interface ISendAppointmentEmail {
	patientName: string
	patientEmail: string
	doctorName: string
	specialty: string
	date: Date
}

class NotificationService {
	async sendAppointmentConfirmation({
		patientName,
		patientEmail,
		doctorName,
		specialty,
		date,
	}: ISendAppointmentEmail) {
		const formattedDate = new Intl.DateTimeFormat('pt-BR', {
			dateStyle: 'full',
			timeStyle: 'short',
			timeZone: 'America/Sao_Paulo',
		}).format(date)

		const params: AWS.SES.SendEmailRequest = {
			Source: process.env.SES_FROM_EMAIL!,
			Destination: {
				ToAddresses: [patientEmail],
			},
			Message: {
				Subject: {
					Data: 'Consulta confirmada — Better Health',
				},
				Body: {
					Text: {
						Data: `Olá, ${patientName}!\n\nSua consulta foi confirmada com sucesso.\n\nDetalhes:\n- Especialidade: ${specialty}\n- Médico: ${doctorName}\n- Data: ${formattedDate}\n\nEm caso de dúvidas ou necessidade de cancelamento, entre em contato conosco.\n\nAtenciosamente,\nBetter Health`,
					},
				},
			},
		}

		await ses.sendEmail(params).promise()
	}
}

export { NotificationService }
