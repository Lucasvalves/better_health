'use client'
import { CreateScheduleServiceContract } from './../../../data/schedule-service/create-times-service/create-schedule-service'
import { FormEvent, useState } from 'react'
import Cookies from 'js-cookie'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GetDoctorByCRMResponse } from '@/domain/models/doctor'
import { CreateScheduleBody } from '@/data/schedule-service/create-times-service/create-schedule-service'
import { AxiosError } from 'axios'
import { enqueueSnackbar } from 'notistack'
import { Schedule } from '@/domain/models/schedule'
import { ZodError } from 'zod'
import { scheduleSchema } from '@/domain/validations/schedule-validation'
import { GetDoctorByCRMServiceContract } from '@/data/doctor-service/get-doctor/get-doctor-by-crm/get-doctor-by-crm-service'

export interface ScheduleServiceRegistry {
  getDoctorByCRMService: GetDoctorByCRMServiceContract
  createScheduleService: CreateScheduleServiceContract
}

type ApiError = {
  message?: string
}

export const DAYS_OF_WEEK = [
  { label: 'Segunda', value: 1 },
  { label: 'Terça', value: 2 },
  { label: 'Quarta', value: 3 },
  { label: 'Quinta', value: 4 },
  { label: 'Sexta', value: 5 },
]

export const useScheduleModel = (props: ScheduleServiceRegistry) => {
  const { getDoctorByCRMService, createScheduleService } = props

  const [selectedDays, setSelectedDays] = useState<number[]>([])
  const [crm, setCRM] = useState('')
  const [crmFinal, setCRMFinal] = useState('')
  const [startHour, setStartHour] = useState('')
  const [endHour, setEndHour] = useState('')

  const token = Cookies.get('token')
  const queryClient = useQueryClient()

  const { data: doctor } = useQuery<GetDoctorByCRMResponse>({
    queryKey: ['doctor', crmFinal],
    queryFn: async () => {
      if (!token) throw new Error('Token not found')
      try {
        return await getDoctorByCRMService.exec({ crm: crmFinal, token })
      } catch (error: unknown) {
        enqueueSnackbar('Erro ao buscar Médico.', { variant: 'error' })
        queryClient.setQueryData(['doctor', crmFinal], null)
        throw error
      }
    },
    enabled: !!token && crmFinal.length >= 1,
    retry: false,
  })

  const { mutate: createSchedule } = useMutation<
    Schedule,
    AxiosError<ApiError>,
    { body: CreateScheduleBody; token?: string }
  >({
    mutationFn: ({ body, token }) =>
      createScheduleService.exec({ body, token }),
    onError: (err) => {
      enqueueSnackbar(err.response?.data?.message || 'Erro ao criar horário.', {
        variant: 'error',
      })
    },
  })

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  const handdlCreateSchedule = async (e: FormEvent) => {
    e.preventDefault()

    try {
      scheduleSchema.parse({
        crm: crmFinal,
        startHour,
        endHour,
        selectedDays,
      })
    } catch (error) {
      if (error instanceof ZodError) {
        enqueueSnackbar(error.issues[0].message, { variant: 'error' })
        return
      }
    }

    if (!doctor?.id || !doctor?.specialties_id) {
      enqueueSnackbar('Dados do médico não encontrados.', { variant: 'error' })
      return
    }

    const results = await Promise.allSettled(
      selectedDays.map(
        (day) =>
          new Promise<void>((resolve, reject) => {
            createSchedule(
              {
                body: {
                  startHour,
                  endHour,
                  days: day,
                  doctors_id: doctor.id!,
                  specialties_id: doctor.specialties_id,
                },
                token,
              },
              { onSuccess: () => resolve(), onError: (err) => reject(err) }
            )
          })
      )
    )

    const failed = results.filter((r) => r.status === 'rejected').length
    const succeeded = results.length - failed

    if (succeeded > 0 && failed === 0) {
      enqueueSnackbar(
        `${succeeded} horário${succeeded > 1 ? 's criados' : ' criado'} com sucesso!`,
        { variant: 'success' }
      )
      handleReset()
    } else if (succeeded > 0 && failed > 0) {
      enqueueSnackbar(
        `${succeeded} criado${succeeded > 1 ? 's' : ''}, ${failed} falhou${failed > 1 ? 'ram' : ''}.`,
        { variant: 'warning' }
      )
    }

    queryClient.removeQueries({ queryKey: ['doctor'] })
  }

  const handleReset = () => {
    setCRMFinal('')
    setCRM('')
    setStartHour('')
    setEndHour('')
    setSelectedDays([])
  }

  return {
    handleReset,
    selectedDays,
    toggleDay,
    handdlCreateSchedule,
    setCRM,
    setStartHour,
    setEndHour,
    doctor,
    crm,
    startHour,
    endHour,
    setCRMFinal,
  }
}
