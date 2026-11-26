export function startOfIsoWeek(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = (day + 6) % 7
  d.setDate(d.getDate() - diff)
  return d
}

export function endOfIsoWeek(date: Date): Date {
  const start = startOfIsoWeek(date)
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

const HHMM = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
export function formatTime(iso: string): string {
  return HHMM.format(new Date(iso))
}

const SHORT_DAY = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const SHORT_MONTH_DAY = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
export function formatShortDay(date: Date): string {
  return SHORT_DAY.format(date)
}
export function formatShortMonthDay(date: Date): string {
  return SHORT_MONTH_DAY.format(date)
}

export function durationMinutes(startIso: string, endIso: string): number {
  return Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000))
}

export function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function startOfMonthGrid(date: Date): Date {
  return startOfIsoWeek(startOfMonth(date))
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

export function startOfDay(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function dayWithMinutes(day: Date, minutes: number): Date {
  const d = new Date(day)
  d.setHours(0, 0, 0, 0)
  d.setMinutes(minutes)
  return d
}

export function snapTo30(minutes: number): number {
  return Math.round(minutes / 30) * 30
}

export function diffMinutes(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 60000)
}

export function minutesSinceStartOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}
