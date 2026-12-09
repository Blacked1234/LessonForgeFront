import ui from '../ui/ui.module.css'
import styles from './LibraryPage.module.css'

const languages = ['Angielski', 'Niemiecki', 'Francuski', 'Hiszpański']
const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

/** Biblioteka przed uruchomieniem (backend: krok 8). */
export function LibraryPage() {
  return (
    <main className={styles.tresc}>
      <div>
        <h1>Biblioteka lekcji</h1>
        <p>Tu będą plany lekcji, które lektorzy opublikowali po swoich zajęciach. Wybierzesz lekcję, skopiujesz ją do siebie i dopasujesz do grupy. Użycie lekcji z biblioteki nie zużyje limitu.</p>
        <ul>
          <li>filtry: język, poziom, typ lekcji, temat i czas,</li>
          <li>oceny lektorów i liczba użyć,</li>
          <li>publikowanie własnych lekcji jednym przyciskiem.</li>
        </ul>
        <p className={ui.male}>Bibliotekę uruchomimy po testach pierwszej wersji. Twoje lekcje możesz już przygotowywać; opublikujesz je, gdy biblioteka ruszy.</p>
      </div>
      <div>
        <table className={styles.siatka} aria-label="Liczba lekcji w bibliotece według języka i poziomu (jeszcze pusta)">
          <thead><tr><th scope="col">Język</th>{levels.map((l) => <th key={l} scope="col">{l}</th>)}</tr></thead>
          <tbody>
            {languages.map((lang) => (
              <tr key={lang}><th scope="row">{lang}</th>{levels.map((l) => <td key={l}><span aria-label="brak lekcji" /></td>)}</tr>
            ))}
          </tbody>
        </table>
        <p className={ui.male}>Ta siatka pokaże liczbę lekcji w każdym języku i na każdym poziomie.</p>
      </div>
    </main>
  )
}
