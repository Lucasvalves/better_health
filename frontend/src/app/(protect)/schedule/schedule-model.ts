'use client'
import { translateError } from '@/shared/utils/helpers/errorMessages'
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

export const useScheduleModel = (props: ScheduleServiceRegistry) => {
  const { getDoctorByCRMService, createScheduleService } = props

  const [selectedDates, setSelectedDates] = useState<Date[]>([])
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
      enqueueSnackbar(translateError(err.response?.data?.message, 'Erro ao criar horário.'), {
        variant: 'error',
      })
    },
  })

  const handdlCreateSchedule = async (e: FormEvent) => {
    e.preventDefault()

    try {
      scheduleSchema.parse({
        crm: crmFinal,
        startHour,
        endHour,
        selectedDates,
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

    const dates = selectedDates.map((d) => d.toISOString())

    return new Promise<void>((resolve) => {
      createSchedule(
        {
          body: {
            dates,
            startHour,
            endHour,
            doctors_id: doctor.id!,
            specialties_id: doctor.specialties_id,
          },
          token,
        },
        {
          onSuccess: () => {
            enqueueSnackbar(
              `${dates.length} horário${dates.length > 1 ? 's criados' : ' criado'} com sucesso!`,
              { variant: 'success' }
            )
            handleReset()
            queryClient.removeQueries({ queryKey: ['doctor'] })
            resolve()
          },
          onError: () => resolve(),
        }
      )
    })
  }

  const handleReset = () => {
    setCRMFinal('')
    setCRM('')
    setStartHour('')
    setEndHour('')
    setSelectedDates([])
  }

  return {
    handleReset,
    selectedDates,
    setSelectedDates,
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
