export type Patient = {
  id?: string
  name: string
  cpf: string
  phone: string
  email: string
}

export type CreaetPatient = {
  body: Patient
  token?: string
}
