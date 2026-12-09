export type PageRange = { from?: number; to?: number }

/**
 * Klikanie miniatur: pierwsze kliknięcie wybiera stronę, kolejne poza zakresem go rozszerzają,
 * kliknięcie w środku dłuższego zakresu zaczyna od tej strony, a kliknięcie jedynej wybranej strony czyści wybór.
 */
export function clickPage(range: PageRange, page: number): PageRange {
  const { from, to } = range
  if (from === undefined || to === undefined) return { from: page, to: page }
  if (from === to && page === from) return {}
  if (page < from) return { from: page, to }
  if (page > to) return { from, to: page }
  return from === to ? { from, to } : { from: page, to: page }
}

/** Liczba stron, które pójdą do lekcji: zakres albo cały plik. */
export function rangeSize(range: PageRange, pageCount: number): number {
  return range.from !== undefined && range.to !== undefined ? range.to - range.from + 1 : pageCount
}
