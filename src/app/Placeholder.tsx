/** Tymczasowy ekran do czasu zadania, które go zbuduje. */
export function Placeholder({ title }: { title: string }) {
  return <main style={{ padding: '28px 40px' }}><h1>{title}</h1></main>
}
