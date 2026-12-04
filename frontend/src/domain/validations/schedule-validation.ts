import { z } from 'zod'

export const scheduleSchema = z.object({
  crm: z
    .string()
    .min(1, 'CRM é obrigatório')
    .regex(/^\d+$/, 'CRM deve conter apenas números'),

  startHour: z.string().min(1, 'Hora de início é obrigatória'),

  endHour: z.string().min(1, 'Hora de fim é obrigatória'),

  selectedDates: z
    .array(z.date())
    .min(1, 'Selecione pelo menos um dia no calendário'),
})
