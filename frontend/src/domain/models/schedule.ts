export type Schedule = {
  dates: string[]
  startHour: string
  endHour: string
  specialties_id: string
  doctors_id: string
}

export type CreateSchedule = {
  body: Schedule
  token?: string
}
