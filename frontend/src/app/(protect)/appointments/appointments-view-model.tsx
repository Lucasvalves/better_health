'use client'
import { GetSpecialtiesService } from '@/data/specialty-service/get-specialties-service/get-specialties-service'
import { useAppointmentsModel } from './appointments-model'
import AppointmentsView from './appointments-view'
import { HttpClient } from '@/infrastructure/http/http-client'
import { GetPatientByCPFService } from '@/data/patient-service/get-patient/get-patient-by-cpf-service'
import { GetAvailableDaysService } from '@/data/appointments-service/get-available-days-service/get-available-days-service'
import { CreateAppointmentService } from '@/data/appointments-service/create-appointment/create-appointment-service'
import { GetDoctorsService } from '@/data/doctor-service/get-doctors/get-doctors-service'

export const AppointmentsViewModel = () => {
  const httpClient = HttpClient.create()
  const getPatientByCPFService = GetPatientByCPFService.create(httpClient)
  const getSpecialtiesService = GetSpecialtiesService.create(httpClient)
  const getAvailableDaysService = GetAvailableDaysService.create(httpClient)
  const createAppointmentService = CreateAppointmentService.create(httpClient)
  const getDoctorsService = GetDoctorsService.create(httpClient)

  const methods = useAppointmentsModel({
    getSpecialtiesService,
    getPatientByCPFService,
    getAvailableDaysService,
    createAppointmentService,
    getDoctorsService
  })

  return <AppointmentsView {...methods} />
}
