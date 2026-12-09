import { foldChar } from '../common/normalize'

export type Segment = { text: string; match: boolean }

/**
 * Dzieli tekst na fragmenty pasujące i niepasujące do słów zapytania, bez rozróżniania wielkości liter
 * i polskich znaków. Fragmenty zawsze pochodzą z oryginalnego tekstu (z ogonkami).
 */
export function highlight(text: string, query: string): Segment[] {
  const chars = Array.from(text)
  // folded[i] to złożona wersja znaku i; pozycje w złożonym tekście mapujemy z powrotem na znaki
  const folded: string[] = chars.map(foldChar)
  const owner: number[] = []
  folded.forEach((f, i) => { for (let k = 0; k < f.length; k++) owner.push(i) })
  const haystack = folded.join('')
  const marked = new Array<boolean>(chars.length).fill(false)

  for (const word of query.split(/\s+/).map((w) => Array.from(w, foldChar).join('')).filter(Boolean)) {
    let from = 0
    for (let at = haystack.indexOf(word, from); at !== -1; at = haystack.indexOf(word, from)) {
      for (let p = at; p < at + word.length; p++) marked[owner[p]] = true
      from = at + word.length
    }
  }

  const segments: Segment[] = []
  chars.forEach((ch, i) => {
    const last = segments[segments.length - 1]
    if (last && last.match === marked[i]) last.text += ch
    else segments.push({ text: ch, match: marked[i] })
  })
  return segments.length ? segments : [{ text, match: false }]
}
