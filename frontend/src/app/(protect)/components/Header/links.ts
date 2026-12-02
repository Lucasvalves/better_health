import { enumsRoutes } from '@/shared/enums/enumsRoutes'

export const mainLinks = [
  { href: enumsRoutes.HOME, label: 'Assistente' },
  { href: enumsRoutes.APPOINTMENTS, label: 'Realizar Agendamento' },
  { href: enumsRoutes.SEARCH_APPOINTMENTS, label: 'Buscar Agendamentos' },
  { href: enumsRoutes.SCHEDULE, label: 'Montar Agenda' }
]

export const profileLinks = [
  { href: enumsRoutes.REGISTER_DOCTOR, label: 'Cadastrar Médico' },
  { href: enumsRoutes.REGISTER_PATIENT, label: 'Cadastrar Paciente' },
  { href: enumsRoutes.REGISTER_SPECIALTY, label: 'Cadastrar Especialidade' },
  { href: enumsRoutes.PROFILE, label: 'Editar Perfil' }
]
