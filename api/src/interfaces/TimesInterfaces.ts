export interface ICreate {
	dates: string[]
	startHour: string
	endHour: string
	specialties_id: string
	doctors_id: string
}

export interface ICreateDB {
	days: number
	startDate: Date
	endDate: Date
	startHour: Date
	endHour: Date
	specialties_id: string
	doctors_id: string
}
