'use client'
import { ButtonGroup } from '@/presentation/components/ButtonGroup'
import AppInput from '@/presentation/components/Inputs/AppInput'
import styles from './page.module.scss'
import { DayPicker } from 'react-day-picker'
import { ptBR } from 'date-fns/locale'
import { isPast, isWeekend } from 'date-fns'
import { useAppointmentsModel } from './appointments-model'
import { CustomSelect } from '@/presentation/components/CustomSelect'

export default function AppointmentsView(
  methods: ReturnType<typeof useAppointmentsModel>
) {
  const {
    setSelectedDate,
    setSelectedTime,
    setSelectedDoctorId,
    handleReset,
    setCPF,
    setCPFFinal,
    setSpecialtyId,
    handleCreateAppointment,
    selectedDate,
    selectedTime,
    selectedDoctorId,
    specialties,
    specialtyId,
    patient,
    cpf,
    normalizedAvailableDays,
    doctorsOnSelectedDay,
    availableTimes,
    selectedDoctor,
    userName
  } = methods

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.title}>
          Bem Vindo, <span> {userName || 'Usuário'}!</span>
        </h1>
        <p className={styles.desc}>Inicie uma marcação!</p>
      </div>

      <form onSubmit={handleCreateAppointment}>
        <div className={styles.container}>
          <div className={styles.wrapperLeft}>
            <AppInput
              id="cpf"
              label="Insira CPF do paciente"
              placeholder="12345678910"
              type="text"
              onChange={(e) => setCPF(e.target.value)}
              value={cpf}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  setCPFFinal(cpf)
                }
              }}
            />
            <AppInput
              id="name"
              label="Nome do paciente"
              type="text"
              disabled
              value={patient?.name || ''}
            />
            <div className={styles.customSelect}>
              <CustomSelect
                value={specialtyId}
                options={specialties?.map((s) => ({
                  label: s.name,
                  value: s.id ?? ''
                }))}
                onChange={(value) => setSpecialtyId(value)}
                label="Especialidade"
              />
            </div>

            {selectedDate && doctorsOnSelectedDay.length > 0 && (
              <div className={styles.customSelect}>
                <CustomSelect
                  value={selectedDoctorId}
                  options={doctorsOnSelectedDay.map(({ id, name }) => ({
                    label: name,
                    value: id
                  }))}
                  onChange={(value) => setSelectedDoctorId(value)}
                  label="Médico"
                />
              </div>
            )}

            {selectedDoctor && (
              <AppInput
                id="doctorName"
                label="Nome do médico"
                type="text"
                disabled
                value={selectedDoctor.name}
              />
            )}
          </div>

          <div className={styles.wrapperRight}>
            <label htmlFor="specialties-select">Selecione a data</label>
            <div className={styles.pickerContainer}>
              <div className={styles.picker}>
                <DayPicker
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  locale={ptBR}
                  classNames={{
                    day: styles.day,
                    selected: styles.selected,
                    today: styles.today
                  }}
                  disabled={(date) =>
                    isPast(date) ||
                    isWeekend(date) ||
                    !normalizedAvailableDays.some(
                      (d) => d.toDateString() === date.toDateString()
                    )
                  }
                />
              </div>

              <div className={styles.containerTime}>
                <div className={styles.timeList}>
                  <p>Horários Disponíveis</p>

                  {!selectedDate && (
                    <p className={styles.emptyTimes}>
                      Selecione uma especialidade e uma data.
                    </p>
                  )}

                  {selectedDate && !selectedDoctorId && (
                    <p className={styles.emptyTimes}>
                      Selecione um médico para ver os horários.
                    </p>
                  )}

                  {selectedDate && selectedDoctorId && availableTimes.length === 0 && (
                    <p className={styles.emptyTimes}>
                      Nenhum horário disponível neste dia.
                    </p>
                  )}

                  <div className={styles.times}>
                    {availableTimes.map((time) => (
                      <button
                        type="button"
                        key={time}
                        className={
                          time === selectedTime
                            ? styles.selectedTime
                            : styles.time
                        }
                        aria-pressed={time === selectedTime}
                        onClick={() => setSelectedTime(time)}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={styles.wrapperCenter}>
          <ButtonGroup
            rightButtonClick={handleReset}
            rightButtonLabel="Cancelar"
            leftButtonLabel="Agendar"
          />
        </div>
      </form>
    </div>
  )
}
