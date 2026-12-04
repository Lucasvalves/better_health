'use client'
import { ButtonGroup } from '@/presentation/components/ButtonGroup'
import AppInput from '@/presentation/components/Inputs/AppInput'
import styles from './page.module.scss'
import { useScheduleModel } from './schedule-model'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'
import { ptBR } from 'date-fns/locale'

export default function ScheduleView(
  methods: ReturnType<typeof useScheduleModel>
) {
  const {
    handleReset,
    selectedDates,
    setSelectedDates,
    setCRMFinal,
    setCRM,
    handdlCreateSchedule,
    setStartHour,
    setEndHour,
    doctor,
    crm,
    startHour,
    endHour,
  } = methods

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return (
    <div className={styles.page}>
      <div>
        <p className={styles.title}>Montar Agenda</p>
      </div>
      <form onSubmit={handdlCreateSchedule}>
        <div className={styles.container}>
          <div className={styles.wrapperLeft}>
            <AppInput
              id="crm"
              label="Insira CRM do médico"
              placeholder="25267"
              type="text"
              onChange={(e) => setCRM(e.target.value)}
              value={crm}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  setCRMFinal(crm)
                }
              }}
            />
            <AppInput
              id="nameDoctor"
              label="Nome do médico"
              type="text"
              disabled
              value={doctor?.name || ''}
            />
            <AppInput
              id="specialty"
              label="Especialidade do médico"
              type="text"
              disabled
              value={doctor?.Specialties?.name || ''}
            />
            <AppInput
              id="startHour"
              label="Hora de início da agenda"
              type="time"
              value={startHour}
              onChange={(e) => setStartHour(e.target.value)}
            />
            <AppInput
              id="endHour"
              label="Hora de fim da agenda"
              type="time"
              value={endHour}
              onChange={(e) => setEndHour(e.target.value)}
            />
          </div>
          <div className={styles.wrapperRight}>
            <label className={styles.daysLabel}>Dias de atendimento</label>
            <DayPicker
              mode="multiple"
              selected={selectedDates}
              onSelect={(dates) => setSelectedDates(dates ?? [])}
              locale={ptBR}
              disabled={[{ before: today }, { dayOfWeek: [0, 6] }]}
              className={styles.dayPicker}
            />
            {selectedDates.length > 0 && (
              <p className={styles.daysHint}>
                {selectedDates.length} dia{selectedDates.length > 1 ? 's' : ''} selecionado{selectedDates.length > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
        <div className={styles.wrapperCenter}>
          <ButtonGroup
            rightButtonClick={handleReset}
            rightButtonLabel="Cancelar"
            leftButtonLabel="Confirmar"
          />
        </div>
      </form>
    </div>
  )
}
