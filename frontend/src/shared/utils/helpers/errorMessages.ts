const backendErrorMap: Record<string, string> = {
  // Consultas
  'This doctor is not available on this day':
    'O médico não possui agenda neste dia.',
  'This time is outside the doctor schedule':
    'O horário está fora da agenda do médico.',
  'This doctor already has an appointment at this time':
    'O médico já possui uma consulta neste horário.',
  'Start date or end date not specified':
    'Data inicial ou final não informada.',
  'Appointment t doens\'t exists':
    'Consulta não encontrada.',

  // Médicos
  "This specialty doesn't exists":
    'Especialidade não encontrada.',
  'This CRM already exists':
    'Este CRM já está cadastrado.',
  "Doctor t doens't exists":
    'Médico não encontrado.',
  "Doctor doens't exists":
    'Médico não encontrado.',
  'This doctor does not provide the specified specialty':
    'Este médico não atende esta especialidade.',

  // Pacientes
  'This CPF already exists':
    'Este CPF já está cadastrado.',
  "Patient doens't exists":
    'Paciente não encontrado.',
  'This CPF was registered for another patient':
    'Este CPF já está vinculado a outro paciente.',
  'Phone number is the same':
    'O número de telefone é o mesmo já cadastrado.',

  // Especialidades
  'Specialty already exists':
    'Esta especialidade já está cadastrada.',
  'Specialty not found':
    'Especialidade não encontrada.',

  // Agenda
  "specialties_id doesn't exists":
    'Especialidade não encontrada.',
  "Time doesn't exists":
    'Agenda não encontrada.',

  // Usuários
  'User or password invalid':
    'Usuário ou senha inválidos.',
  'There is no token key':
    'Chave de token não configurada.',
  'User not found':
    'Usuário não encontrado.',
  'Both passwords are the same':
    'A nova senha deve ser diferente da atual.',
  'Password invalid.':
    'Senha incorreta.',
  "User doens't exists":
    'Usuário não encontrado.',

  // Genérico
  'Invalid specialty':
    'Especialidade inválida.',
  'Invalid patient':
    'Paciente inválido.',
}

export function translateError(message?: string, fallback?: string): string {
  if (!message) return fallback ?? 'Ocorreu um erro inesperado.'
  return backendErrorMap[message] ?? message
}
