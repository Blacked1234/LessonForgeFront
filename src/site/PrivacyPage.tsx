import { Link } from 'react-router'
import { Logo } from '../ui/Logo'
import s from './PrivacyPage.module.css'
import { useSite } from './useSite'

/** /prywatnosc — jakie dane zbieramy, po co, jak długo i komu je przekazujemy. */
export function PrivacyPage() {
  const site = useSite()
  const contact = site?.contactEmail ? <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> : 'adres podany przez osobę, która Cię zaprosiła'
  return (
    <main className={s.tresc}>
      <Link to="/" className={s.logo}><Logo /></Link>
      <h1>Polityka prywatności</h1>
      <p>LessonForge jest w fazie testów z lektorami. Zbieramy tylko to, co potrzebne do przygotowywania lekcji. Nie ma reklam, statystyk odwiedzin ani ciasteczek śledzących.</p>

      <h2>Kto odpowiada za Twoje dane</h2>
      <p>Administratorem danych jest {site?.operatorName ?? 'osoba prowadząca testy LessonForge'}. Kontakt: {contact}.</p>

      <h2>Jakie dane przechowujemy i jak długo</h2>
      <ul>
        <li><b>Konto:</b> imię, adres e-mail i zaszyfrowane hasło. Do usunięcia konta.</li>
        <li><b>Kursy, lekcje i bank powtórek.</b> Do usunięcia ich albo konta.</li>
        <li><b>Wgrane materiały</b> (zdjęcia, skany, PDF-y). Usuwamy je automatycznie po 30 dniach.</li>
        <li><b>Historia przygotowanych lekcji:</b> daty i koszty, potrzebne do limitów planu.</li>
        <li><b>Dziennik techniczny serwera:</b> adres IP i czas zapytań, do ochrony przed włamaniami. Krótko, do rotacji plików dziennika.</li>
      </ul>
      <p>Kopie zapasowe bazy trzymamy do 14 dni, więc usunięte dane znikają z nich najpóźniej po tym czasie.</p>

      <h2>Dane uczniów</h2>
      <p>Nie prosimy o dane uczniów. Nie wpisuj imion ani nazwisk uczniów w kursach i lekcjach, a na zdjęciach notatek i prac zakryj je przed wgraniem.</p>

      <h2>Komu przekazujemy dane</h2>
      <ul>
        <li><b>Anthropic (USA)</b>, dostawca modelu Claude: materiały wybrane do lekcji i opis zajęć, żeby przygotować lekcję. Nie przekazujemy Twojego imienia, adresu e-mail ani hasła.</li>
        <li><b>Dostawca serwera</b>, na którym działa aplikacja i baza danych (centrum danych w Unii Europejskiej).</li>
      </ul>
      <p>Nie sprzedajemy danych i nie udostępniamy ich nikomu innemu, chyba że wymaga tego prawo.</p>

      <h2>Podstawa prawna</h2>
      <p>Przetwarzamy dane, żeby świadczyć usługę, do której założyłeś lub założyłaś konto (art. 6 ust. 1 lit. b RODO), oraz żeby chronić aplikację przed nadużyciami (art. 6 ust. 1 lit. f RODO).</p>

      <h2>Ciasteczka</h2>
      <p>Używamy dwóch, obu niezbędnych: LF_SESSION (zalogowanie) i XSRF-TOKEN (ochrona formularzy).</p>

      <h2>Twoje prawa</h2>
      <p>Możesz zobaczyć swoje dane, poprawić je, usunąć, otrzymać ich kopię, ograniczyć ich przetwarzanie i wnieść sprzeciw. Konto ze wszystkimi danymi usuniesz samodzielnie w zakładce „Konto i plan”, w pozostałych sprawach napisz: {contact}. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
    </main>
  )
}
