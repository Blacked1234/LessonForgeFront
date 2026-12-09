/** Litera bez znaków diakrytycznych i wielkich liter (ł → l, ó → o, ß zostaje). */
export function foldChar(ch: string): string {
  if (ch === 'ł' || ch === 'Ł') return 'l'
  return ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function fold(text: string): string {
  return Array.from(text, foldChar).join('')
}
