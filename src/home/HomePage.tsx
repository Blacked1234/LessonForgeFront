import { Link } from 'react-router'
import { Logo } from '../ui/Logo'

/** Strona główna; pełna treść z makiety strona-glowna w zadaniu 13. */
export function HomePage() {
  return (
    <main style={{ padding: '28px 40px' }}>
      <Logo />
      <p><Link to="/rejestracja">Przygotuj pierwszą lekcję za darmo</Link> · <Link to="/zaloguj">Zaloguj się</Link></p>
    </main>
  )
}
