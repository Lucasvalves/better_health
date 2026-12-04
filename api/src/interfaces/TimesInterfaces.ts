export interface ICreate {
	dates: string[]
	startHour: string
	endHour: string
	specialties_id: string
	doctors_id: string
	validFrom?: string
	validUntil?: string
}

export interface ICreateDB {
	days: number
	validFrom: Date
	validUntil: Date | null
	startDate: Date
	endDate: Date
	startHour: Date
	endHour: Date
	specialties_id: string
	doctors_id: string
}
