const dayMonth = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long' })

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Data względna po polsku: „przed chwilą”, „15 min temu”, „dziś”, „wczoraj”, „3 dni temu”, „2 tyg. temu”, „12 listopada”. */
export function relativeDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const minutes = (now.getTime() - date.getTime()) / 60_000
  if (minutes < 1) return 'przed chwilą'
  if (minutes < 60) return `${Math.floor(minutes)} min temu`
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (days === 0) return 'dziś'
  if (days === 1) return 'wczoraj'
  if (days < 7) return `${days} dni temu`
  if (days < 21) return `${Math.floor(days / 7)} tyg. temu`
  return dayMonth.format(date)
}

export function fullDate(iso: string): string {
  return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso))
}
