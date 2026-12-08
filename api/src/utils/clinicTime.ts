export const CLINIC_TIME_ZONE =
	process.env.CLINIC_TIME_ZONE || 'America/Sao_Paulo'

const WEEKDAYS: Record<string, number> = {
	Sun: 0,
	Mon: 1,
	Tue: 2,
	Wed: 3,
	Thu: 4,
	Fri: 5,
	Sat: 6,
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

type ClinicParts = {
	year: number
	month: number
	day: number
	hour: number
	minute: number
	second: number
	weekday: number
}

const formatter = new Intl.DateTimeFormat('en-US', {
	timeZone: CLINIC_TIME_ZONE,
	hourCycle: 'h23',
	weekday: 'short',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	second: '2-digit',
})

const pad = (value: number) => String(value).padStart(2, '0')

function toDate(value: Date | string): Date {
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) {
		throw new Error('Data inválida.')
	}
	return date
}

function getClinicParts(date: Date): ClinicParts {
	const parts = Object.fromEntries(
		formatter.formatToParts(date).map((part) => [part.type, part.value])
	)
	return {
		year: Number(parts.year),
		month: Number(parts.month),
		day: Number(parts.day),
		hour: Number(parts.hour),
		minute: Number(parts.minute),
		second: Number(parts.second),
		weekday: WEEKDAYS[parts.weekday],
	}
}

function offsetMs(date: Date): number {
	const parts = getClinicParts(date)
	const asUtc = Date.UTC(
		parts.year,
		parts.month - 1,
		parts.day,
		parts.hour,
		parts.minute,
		parts.second
	)
	return asUtc - Math.floor(date.getTime() / 1000) * 1000
}

function splitKey(dateKey: string): [number, number, number] {
	if (!DATE_KEY_PATTERN.test(dateKey)) {
		throw new Error('Data inválida.')
	}
	const [year, month, day] = dateKey.split('-').map(Number)
	return [year, month, day]
}

export function clinicDateKey(value: Date | string): string {
	if (typeof value === 'string' && DATE_KEY_PATTERN.test(value)) {
		return value
	}
	const parts = getClinicParts(toDate(value))
	return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
}

export function clinicWeekday(value: Date | string): number {
	return getClinicParts(toDate(value)).weekday
}

export function clinicTime(value: Date | string): string {
	const parts = getClinicParts(toDate(value))
	return `${pad(parts.hour)}:${pad(parts.minute)}`
}

export function clinicDateTimeToUtc(dateKey: string, time: string): Date {
	const [year, month, day] = splitKey(dateKey)
	const [hour, minute] = time.split(':').map(Number)
	const guess = Date.UTC(year, month - 1, day, hour, minute)
	const first = guess - offsetMs(new Date(guess))
	return new Date(guess - offsetMs(new Date(first)))
}

export function addDaysToKey(dateKey: string, days: number): string {
	const [year, month, day] = splitKey(dateKey)
	return new Date(Date.UTC(year, month - 1, day + days))
		.toISOString()
		.slice(0, 10)
}

export function weekdayOfKey(dateKey: string): number {
	const [year, month, day] = splitKey(dateKey)
	return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function formatKeyBR(dateKey: string): string {
	const [year, month, day] = splitKey(dateKey)
	return `${pad(day)}-${pad(month)}-${year}`
}

export function clinicDayRange(value: Date | string): { start: Date; end: Date } {
	const dateKey = clinicDateKey(value)
	return {
		start: clinicDateTimeToUtc(dateKey, '00:00'),
		end: clinicDateTimeToUtc(addDaysToKey(dateKey, 1), '00:00'),
	}
}

export function wallClockTime(hourDate: Date | string): string {
	return toDate(hourDate).toISOString().slice(11, 16)
}
