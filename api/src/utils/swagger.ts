import swaggerJSDoc from 'swagger-jsdoc'
import path from 'path'
const options: swaggerJSDoc.Options = {
	definition: {
		info: {
			title: 'Better Health Documentation',
			version: '1.0.0',
			contact: {
				name: 'Lucas Veloso',
				email: 'lucasvelosoalves@outlook.com',
				url: 'https://lucasvelosodev.com.br/',
			},
		},
	},
	apis: [path.join(__dirname, '../routes/*.{ts,js}')],
}

export const SwaggerSpec = swaggerJSDoc(options)
