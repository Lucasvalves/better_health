'use client'
import { translateError } from '@/shared/utils/helpers/errorMessages'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormEvent, useEffect, useMemo, useState } from 'react'
import Cookies from 'js-cookie'
import { enqueueSnackbar } from 'notistack'
import { format } from 'date-fns'
import { AxiosError } from 'axios'

import { Specialty } from '@/domain/models/specialty'
import { Patient } from '@/domain/models/patient'
import { Appointment } from '@/domain/models/appointment'
import { getDoctorByIDServiceResponse } from '@/domain/models/doctor'

import { GetSpecialtiesServiceContract } from '@/data/specialty-service/get-specialties-service/get-specialties-service'
import { GetAvailableDaysServiceContract } from '@/data/appointments-service/get-available-days-service/get-available-days-service'
import { GetPatientByCPFServiceContract } from '@/data/patient-service/get-patient/get-patient-by-cpf-service'
import { CreateAppointmentServiceContract } from '@/data/appointments-service/create-appointment/create-appointment-service'
import { GetDoctorsServiceContract } from '@/data/doctor-service/get-doctors/get-doctors-service'

export type AppointmentsServiceRegistry = {
  getPatientByCPFService: GetPatientByCPFServiceContract
  getSpecialtiesService: GetSpecialtiesServiceContract
  getAvailableDaysService: GetAvailableDaysServiceContract
  createAppointmentService: CreateAppointmentServiceContract
  getDoctorsService: GetDoctorsServiceContract
}

type ApiError = {
  message?: string
}

export const useAppointmentsModel = (props: AppointmentsServiceRegistry) => {
  const {
    getPatientByCPFService,
    getSpecialtiesService,
    getAvailableDaysService,
    createAppointmentService,
    getDoctorsService
  } = props

  const token = Cookies.get('token')
  const queryClient = useQueryClient()

  const [userName, setUserName] = useState<string>('')
  useEffect(() => {
    const name = Cookies.get('userName')?.split(' ').slice(0, 2).join(' ')
    if (name) setUserName(name)
  }, [])

  const [selectedDate, setSelectedDate] = useState<Date | undefined>()
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('')
  const [cpf, setCPF] = useState('')
  const [cpfFinal, setCPFFinal] = useState('')
  const [specialtyId, setSpecialtyId] = useState<string>('')

  const handleSelectDate = (date: Date | undefined) => {
    setSelectedDate(date)
    setSelectedDoctorId('')
    setSelectedTime(null)
  }

  const handleSelectSpecialty = (value: string) => {
    setSpecialtyId(value)
    setSelectedDate(undefined)
    setSelectedDoctorId('')
    setSelectedTime(null)
  }

  const handleSelectDoctor = (id: string) => {
    setSelectedDoctorId(id)
    setSelectedTime(null)
  }

  const { data: patient } = useQuery<Patient>({
    queryKey: ['patient', cpfFinal],
    enabled: !!token && !!cpfFinal,
    retry: false,
    queryFn: async () => {
      try {
        return await getPatientByCPFService.exec({ cpf: cpfFinal, token: token! })
      } catch (error) {
        enqueueSnackbar('Erro ao buscar Paciente.', { variant: 'error' })
        queryClient.setQueryData(['patient', cpfFinal], null)
        throw error
      }
    }
  })

  const { data: specialties } = useQuery<Specialty[]>({
    queryKey: ['specialties'],
    enabled: !!token,
    queryFn: () => getSpecialtiesService.exec({ token: token! })
  })

  const { data: allDoctors } = useQuery<getDoctorByIDServiceResponse[]>({
    queryKey: ['doctors'],
    enabled: !!token,
    queryFn: () => getDoctorsService.exec(token!)
  })

  const { data: availableDays } = useQuery({
    queryKey: ['availableDays', specialtyId],
    enabled: !!token && !!specialtyId,
    queryFn: () =>
      getAvailableDaysService.exec({
        token: token!,
        body: { specialties_id: specialtyId, date: new Date() }
      })
  })

  useEffect(() => {
    if (specialtyId && availableDays && !availableDays.doctrs?.length) {
      enqueueSnackbar('Não existem dias disponíveis.', { variant: 'error' })
    }
  }, [specialtyId, availableDays])

  const normalizedAvailableDays = useMemo(() => {
    if (!availableDays?.schedule) return []
    return availableDays.schedule.map((item) => {
      const key = Object.keys(item)[0]
      const [day, month, year] = key.split('-').map(Number)
      return new Date(year, month - 1, day)
    })
  }, [availableDays])

  // Doctors with available slots on the selected date, with resolved names
  const doctorsOnSelectedDay = useMemo(() => {
    if (!availableDays || !selectedDate) return []
    const key = format(selectedDate, 'dd-MM-yyyy')
    const dayObj = availableDays.schedule.find(
      (obj) => Object.keys(obj)[0] === key
    )
    if (!dayObj) return []

    return Object.keys(dayObj[key]).map((id) => {
      const found = allDoctors?.find((d) => d.id === id)
      return { id, name: found?.name ?? id }
    })
  }, [availableDays, selectedDate, allDoctors])

  const availableTimes = useMemo(() => {
    if (!availableDays || !selectedDate || !selectedDoctorId) return []
    const key = format(selectedDate, 'dd-MM-yyyy')
    const dayObj = availableDays.schedule.find(
      (obj) => Object.keys(obj)[0] === key
    )
    if (!dayObj) return []
    const times = dayObj[key][selectedDoctorId]
    return times ? times.flat() : []
  }, [availableDays, selectedDate, selectedDoctorId])

  const selectedDoctor = useMemo(
    () => allDoctors?.find((d) => d.id === selectedDoctorId) ?? null,
    [allDoctors, selectedDoctorId]
  )

  const { mutate: CreateAppointment } = useMutation<
    Appointment,
    AxiosError<ApiError>,
    { body: Appointment; token?: string }
  >({
    mutationFn: ({ body, token }) =>
      createAppointmentService.exec({ body, token }),
    onSuccess: () => {
      enqueueSnackbar('Consulta criada com sucesso!', { variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
    },
    onError: (err) => {
      const msg = translateError(err.response?.data?.message, 'Erro ao criar consulta.')
      enqueueSnackbar(msg, { variant: 'error' })
    }
  })

  const handleCreateAppointment = (e: FormEvent) => {
    e.preventDefault()

    if (!patient?.id) {
      enqueueSnackbar('Dados do paciente não encontrados.', { variant: 'error' })
      return
    }
    if (!selectedDoctorId) {
      enqueueSnackbar('Selecione um médico.', { variant: 'warning' })
      return
    }
    if (!selectedDate || !selectedTime) {
      enqueueSnackbar('Selecione uma data e horário.', { variant: 'warning' })
      return
    }

    const [h, m] = selectedTime.split(':').map(Number)
    const finalDate = new Date(selectedDate)
    finalDate.setHours(h, m, 0, 0)

    CreateAppointment({
      body: {
        date: finalDate,
        doctors_id: selectedDoctorId,
        patients_id: patient.id,
        specialties_id: specialtyId
      },
      token
    })
  }

  const handleReset = () => {
    setSpecialtyId('')
    setCPF('')
    setCPFFinal('')
    setSelectedDate(undefined)
    setSelectedDoctorId('')
    setSelectedTime(null)
    queryClient.removeQueries({ queryKey: ['patient'], exact: false })
  }

  return {
    selectedDate,
    selectedTime,
    selectedDoctorId,
    specialtyId,
    cpf,
    cpfFinal,
    setSelectedDate: handleSelectDate,
    setSelectedTime,
    setSelectedDoctorId: handleSelectDoctor,
    setSpecialtyId: handleSelectSpecialty,
    setCPF,
    setCPFFinal,
    handleReset,
    patient,
    specialties,
    normalizedAvailableDays,
    doctorsOnSelectedDay,
    availableTimes,
    selectedDoctor,
    handleCreateAppointment,
    userName
  }
}
