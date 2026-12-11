import { useState } from 'react'
import { Link } from 'react-router'
import { useMe } from '../auth/useMe'
import { Logo } from '../ui/Logo'
import s from './HomePage.module.css'

/** Strona główna (z makiety strona-glowna/): co to jest, przykład lekcji, plany i pytania lektorów. */
export function HomePage() {
  const me = useMe().data
  const [student, setStudent] = useState(false)
  return (
    <div className={s.strona}>
    <a className={s.pomin} href="#tresc">Przejdź do treści</a>

      <header className={s.naglowek}>
            <div className={`${s.kontener} ${s.naglowekWnetrze}`}>
              <Link className={s.logo} to="/"><Logo /></Link>
              <nav aria-label="Główna">
                <ul className={s.menu}>
                  <li><a href="#jak-to-dziala">Jak to działa</a></li>
                  <li><a href="#biblioteka">Biblioteka</a></li>
                  <li><a href="#cennik">Plany</a></li>
                  <li>{me ? <Link className={s.menuZaloguj} to="/pulpit">Przejdź do pulpitu</Link> : <Link className={s.menuZaloguj} to="/zaloguj">Zaloguj się</Link>}</li>
                </ul>
              </nav>
            </div>
          </header>

      <main id="tresc">
        {/* HERO */}
        <section className={`${s.hero} ${s.kontener}`}>
          <div className={s.heroTekst}>
            <h1>Wrzuć kserówki. Odbierz gotową lekcję.</h1>
            <p className={s.wstep}>Zrób zdjęcie strony z podręcznika albo dodaj PDF i swoje notatki. Dostajesz plan lekcji w modelu PPP: rozgrzewkę, powtórkę, prezentację, ćwiczenia, produkcję i pracę domową. Z czasem na każdy etap i kluczem odpowiedzi.</p>
            <div className={s.heroAkcje}>
              <Link className={s.przycisk} to="/rejestracja">Przygotuj pierwszą lekcję za darmo</Link>
              <a className={s.linkMocny} href="#przyklad">Zobacz przykładową lekcję</a>
            </div>
            <p className={s.heroJezyki}>Angielski, niemiecki, francuski i hiszpański. Poziomy od A1 do C2.</p>
          </div>

          <div className={s.biurko}>
            <p className="sr-only">Ilustracja: zdjęcie strony podręcznika z zakreślonymi wyrażeniami, a obok gotowy plan lekcji z zakładkami Prezentacja, Praktyka i Produkcja.</p>
            <figure className={s.ksero} aria-hidden="true">
              <p className={s.kseroRozdzial}>Unit 5</p>
              <p className={s.kseroTytul}>Travel stories</p>
              <p className={s.kseroPolecenie}>1  Listen and read. Where has Tom been?</p>
              <div className={s.kseroDialog}>
                <p><b>Ana</b> <mark>Have you ever been</mark> to Lisbon?</p>
                <p><b>Tom</b> Yes, I have. I <mark>went</mark> there in 2019.</p>
                <p><b>Ana</b> What was it like?</p>
                <p><b>Tom</b> Amazing. I’ve never eaten so much fish!</p>
              </div>
              <p className={s.kseroPolecenie}>2  Complete the table with the past participles.</p>
              <div className={s.kseroTabela}>
                <span>go</span><span>went</span><span><mark>been / gone</mark></span>
                <span>eat</span><span>ate</span><span>eaten</span>
                <span>see</span><span>saw</span><span>seen</span>
              </div>
              <p className={s.kseroStopka}>42</p>
            </figure>

            <div className={s.plan} aria-hidden="true">
              <p className={s.planEtykieta}>Plan lekcji</p>
              <p className={s.planTytul}>Have you ever…? Podróże w Present Perfect</p>
              <p className={s.planMeta}>Angielski B1, 60 minut, grupa dorosłych</p>
              <ol className={s.planEtapy}>
                <li><span>Rozgrzewka</span><span className={s.min}>5</span></li>
                <li><span>Powtórka z poprzedniej lekcji</span><span className={s.min}>5</span></li>
                <li><span>Prezentacja: dialog i oś czasu</span><span className={s.min}>15</span>
                  <span className={`${s.zakladka} ${s.zakladkaP1}`}>Prezentacja</span></li>
                <li><span>Ćwiczenia kontrolowane</span><span className={s.min}>10</span>
                  <span className={`${s.zakladka} ${s.zakladkaP2}`}>Praktyka</span></li>
                <li><span>Ankieta „Have you ever…?”</span><span className={s.min}>20</span>
                  <span className={`${s.zakladka} ${s.zakladkaP3}`}>Produkcja</span></li>
                <li><span>Podsumowanie i praca domowa</span><span className={s.min}>5</span></li>
              </ol>
            </div>
          </div>
        </section>

        {/* JAK TO DZIAŁA */}
        <section className={`${s.sekcja} ${s.kontener}`} id="jak-to-dziala" aria-labelledby="jak-h">
          <h2 id="jak-h">Od materiałów do wydruku w trzech krokach</h2>
          <ol className={s.kroki}>
            <li>
              <span className={s.krokNr} aria-hidden="true">1</span>
              <h3>Wgraj materiały</h3>
              <p>Zdjęcia z telefonu, skany kserówek, PDF-y i odręczne notatki. W planie Pro do 9 plików i 30 stron na lekcję. Z długiego PDF-u wybierasz tylko potrzebne strony.</p>
            </li>
            <li>
              <span className={s.krokNr} aria-hidden="true">2</span>
              <h3>Opisz zajęcia</h3>
              <p>Język, poziom, czas, typ lekcji, grupa i jej cel, np. egzamin B2 First albo praca w hotelu. Temat i słownictwo podpowiemy na podstawie materiałów. Wybierasz też, czy skrypt ma być po polsku, czy w języku nauczanym.</p>
            </li>
            <li>
              <span className={s.krokNr} aria-hidden="true">3</span>
              <h3>Popraw i wydrukuj</h3>
              <p>Każdy etap zmienisz ręcznie albo wygenerujesz od nowa z własną uwagą. Pobierasz skrypt dla siebie i kartę pracy dla uczniów.</p>
            </li>
          </ol>
        </section>

        {/* PRZYKŁAD */}
        <section className={`${s.sekcja} ${s.kontener}`} id="przyklad" aria-labelledby="przyklad-h">
          <div className={s.przykladUklad}>
            <div className={s.przykladOpis}>
              <h2 id="przyklad-h">Tak wygląda gotowa lekcja</h2>
              <p>Angielski B1, 60 minut, grupa dorosłych. Przygotowana z jednej kserówki i notatek z poprzednich zajęć tej samej grupy, dlatego powtórka dotyczy tego, co uczniowie naprawdę przerabiali.</p>
              <div className={s.przelacznik} role="group" aria-label="Wersja lekcji">
                <button type="button" aria-pressed={!student} onClick={() => setStudent(false)}>Skrypt lektora</button>
                <button type="button" aria-pressed={student} onClick={() => setStudent(true)}>Karta ucznia</button>
              </div>
            </div>

            <div className={s.arkusz}>
              {!student && <div>
                <dl className={s.etapy}>
                  <div className={s.etap}>
                    <dt><span className={s.min}>5 min</span> Powtórka</dt>
                    <dd>Sprawdź pracę domową. Potem słowa, które bank powtórek kursu wyznaczył na dziś: z lekcji 5 (<i>hostel, luggage</i>), z lekcji 4 oznaczone jako trudne (<i>delay</i>) i z lekcji 3 (<i>forecast</i>). Uczniowie w parach opisują je bez nazywania.</dd>
                  </div>
                  <div className={s.etap}>
                    <dt><span className={s.min}>15 min</span> Prezentacja</dt>
                    <dd>Odtwórz dialog Any i Toma. Zapytaj: <i>Do we know when Tom was in Lisbon?</i> Narysuj oś czasu: doświadczenie bez daty to <i>have been</i>, konkretny rok to <i>went</i>. Zapisz wzór <i>have/has + past participle</i> i przećwicz słabą formę <i>/həv/</i>.</dd>
                  </div>
                  <div className={s.etap}>
                    <dt><span className={s.min}>20 min</span> Produkcja</dt>
                    <dd>Ankieta „Have you ever…?”: uczniowie chodzą po sali, zadają 6 pytań i dopytują w Past Simple (<i>When was it? What happened?</i>). Na koniec każdy opowiada jedną historię usłyszaną od kogoś innego.</dd>
                  </div>
                  <div className={s.etap}>
                    <dt><span className={s.min}>5–10 min</span> Rezerwa</dt>
                    <dd>Gdy zostanie czas: <i>Two truths and a lie</i>. Każdy pisze 3 zdania o podróżach w Present Perfect, grupa dopytuje w Past Simple i zgaduje, które jest zmyślone.</dd>
                  </div>
                </dl>
                <p className={s.arkuszPrzypis}>Pełny plan ma 6 etapów i zadanie rezerwowe, cele zapisane według SMART, notatki o typowych błędach Polaków i pracę domową.</p>
              </div>}

              {student && <div>
                <p className={s.cwiczenieTytul}>1  Choose the correct form.</p>
                <ol className={s.cwiczenie}>
                  <li>I <u>have visited / visited</u> Rome last summer.</li>
                  <li><u>Have you ever eaten / Did you ever eat</u> sushi?</li>
                  <li>She <u>has never been / never went</u> to Asia.</li>
                </ol>
                <p className={s.cwiczenieTytul}>2  Complete with the verb in brackets.</p>
                <ol className={s.cwiczenie}>
                  <li>I ________ (lose) my passport twice in my life.</li>
                  <li>When ______ you ______ (arrive) in Madrid?</li>
                  <li>My parents ________ (never / fly) on a plane.</li>
                </ol>
                <p className={s.arkuszPrzypis}>Karta ucznia nie zawiera odpowiedzi. Klucz drukujesz osobno.</p>
              </div>}
            </div>
          </div>
        </section>

        {/* BIBLIOTEKA */}
        <section className={`${s.sekcja} ${s.sekcjaKratka}`} id="biblioteka" aria-labelledby="biblioteka-h">
          <div className={s.kontener}>
            <h2 id="biblioteka-h">Wkrótce: biblioteka lekcji od innych lektorów</h2>
            <p className={s.sekcjaWstep}>Gotowe plany, które lektorzy opublikowali po swoich zajęciach. Filtrujesz po języku, poziomie i typie lekcji, a wybraną lekcję kopiujesz do siebie i dopasowujesz do grupy. Dostępna w planach Standard i Pro.</p>
            <div className={s.tabelaPrzewijana}>
              <table className={s.siatka}>
                <caption>Liczba lekcji w bibliotece według języka i poziomu (liczby przykładowe)</caption>
                <thead>
                  <tr><th scope="col">Język</th><th scope="col">A1</th><th scope="col">A2</th><th scope="col">B1</th><th scope="col">B2</th><th scope="col">C1</th><th scope="col">C2</th></tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Angielski</th><td data-n="4">142</td><td data-n="4">168</td><td data-n="4">211</td><td data-n="3">134</td><td data-n="2">58</td><td data-n="1">17</td></tr>
                  <tr><th scope="row">Niemiecki</th><td data-n="3">96</td><td data-n="3">88</td><td data-n="2">61</td><td data-n="2">34</td><td data-n="1">12</td><td data-n="1">4</td></tr>
                  <tr><th scope="row">Francuski</th><td data-n="2">47</td><td data-n="2">39</td><td data-n="2">31</td><td data-n="1">18</td><td data-n="1">7</td><td data-n="1">2</td></tr>
                  <tr><th scope="row">Hiszpański</th><td data-n="2">63</td><td data-n="2">52</td><td data-n="2">40</td><td data-n="1">22</td><td data-n="1">9</td><td data-n="1">3</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* MATERIAŁY I PRAWA */}
        <section className={`${s.sekcja} ${s.kontener}`} id="materialy" aria-labelledby="materialy-h">
          <h2 id="materialy-h">Twoje kserówki zostają u Ciebie</h2>
          <p className={s.sekcjaWstep}>Skany podręczników służą tylko do przygotowania Twojej lekcji. Do biblioteki trafia plan zajęć, nigdy strona z książki wydawnictwa.</p>
          <div className={s.dwieListy}>
            <div>
              <h3>Widzisz tylko Ty</h3>
              <ul>
                <li>zdjęcia i skany stron z podręczników,</li>
                <li>PDF-y wydawnictw i kserówki,</li>
                <li>odręczne notatki.</li>
              </ul>
              <p>Pliki źródłowe usuwamy automatycznie po 30 dniach. Gotowe lekcje zostają, dopóki ich nie usuniesz.</p>
            </div>
            <div>
              <h3>Możesz opublikować</h3>
              <ul>
                <li>plan lekcji po Twojej redakcji,</li>
                <li>ćwiczenia, które napisano od zera,</li>
                <li>odnośnik do źródła, np. „podręcznik, rozdział 5, s. 42”.</li>
              </ul>
              <p>Publikacja zawsze wymaga Twojej decyzji i potwierdzenia, że masz prawa do udostępnianych treści.</p>
            </div>
          </div>
        </section>

        {/* PLANY */}
        <section className={`${s.sekcja} ${s.kontener}`} id="cennik" aria-labelledby="cennik-h">
          <h2 id="cennik-h">Plany</h2>
          <p className={s.sekcjaWstep}>Limity liczą się w oknie ostatnich 7 dni. Poprawianie pojedynczych etapów nie zużywa limitu lekcji.</p>
          <div className={s.tabelaPrzewijana}>
            <table className={s.plany}>
              <thead>
                <tr>
                  <td></td>
                  <th scope="col">Free</th>
                  <th scope="col" className={s.planyWyroznik}>Standard</th>
                  <th scope="col">Pro</th>
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Lekcje z Twoich materiałów w ciągu 7 dni</th><td>1</td><td className={s.planyWyroznik}>8</td><td>16</td></tr>
                <tr><th scope="row">Plików na jedną lekcję</th><td>3</td><td className={s.planyWyroznik}>6</td><td>9</td></tr>
                <tr><th scope="row">Stron materiałów na jedną lekcję</th><td>5</td><td className={s.planyWyroznik}>15</td><td>30</td></tr>
                <tr><th scope="row">Poprawki pojedynczych etapów na lekcję</th><td>3</td><td className={s.planyWyroznik}>10</td><td>20</td></tr>
                <tr><th scope="row">Biblioteka lekcji</th><td><span className={s.brak}>nie</span></td><td className={s.planyWyroznik}>tak</td><td>tak</td></tr>
                <tr><th scope="row">Kursy z bankiem powtórek</th><td>1 kurs</td><td className={s.planyWyroznik}>bez limitu</td><td>bez limitu</td></tr>
                <tr><th scope="row">Skrypt lektora i karta ucznia w PDF</th><td>tak</td><td className={s.planyWyroznik}>tak</td><td>tak</td></tr>
                <tr><th scope="row">Slajdy do zajęć z planu lekcji</th><td><span className={s.brak}>nie</span></td><td className={s.planyWyroznik}><span className={s.brak}>nie</span></td><td>od wersji 1.1</td></tr>
                <tr><th scope="row">Cena miesięcznie</th><td>0 zł</td><td className={s.planyWyroznik}>wkrótce</td><td>wkrótce</td></tr>
              </tbody>
              <tfoot>
                <tr>
                  <td></td>
                  <td><Link className={`${s.przycisk} ${s.przyciskCichy}`} to="/rejestracja">Zacznij za darmo</Link></td>
                  <td className={s.planyWyroznik}><span className={s.brak}>po testach</span></td>
                  <td><span className={s.brak}>po testach</span></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section className={`${s.sekcja} ${s.kontener}`} id="faq" aria-labelledby="faq-h">
          <h2 id="faq-h">Pytania lektorów</h2>
          <div className={s.faq}>
            <details>
              <summary>Czy lekcja z AI będzie bezbłędna?</summary>
              <p>Nie zawsze. Traktuj ją jak szkic od asystenta: przejrzyj przykłady i klucz odpowiedzi przed zajęciami. Każdy etap poprawisz ręcznie albo wygenerujesz od nowa.</p>
            </details>
            <details>
              <summary>Co, jeśli zdjęcie jest nieostre albo krzywe?</summary>
              <p>Przed wysłaniem zobaczysz podgląd. Jeśli fragmentu nie da się odczytać, lekcja dostanie ostrzeżenie z numerem pliku, żeby można było dodać lepsze zdjęcie.</p>
            </details>
            <details>
              <summary>Czy to działa przy zajęciach 1:1 online i z dziećmi?</summary>
              <p>Tak. W opisie zajęć wybierasz formę (1:1, grupa, online) i wiek uczniów. Od tego zależą proporcje etapów i rodzaj ćwiczeń.</p>
            </details>
            <details>
              <summary>Co, jeśli lekcja pójdzie szybciej niż w planie?</summary>
              <p>Każda lekcja ma zadanie rezerwowe na 5–10 minut, z tym samym celem co lekcja. A gdy zabraknie czasu, skrypt podpowiada, co skrócić albo przenieść na kolejne zajęcia.</p>
            </details>
            <details>
              <summary>Czy niewykorzystane lekcje przechodzą na kolejny tydzień?</summary>
              <p>Nie. Limit liczy się w oknie ostatnich 7 dni: lekcja przygotowana w poniedziałek zwalnia miejsce w kolejny poniedziałek.</p>
            </details>
            <details>
              <summary>Muszę mieć podręcznik?</summary>
              <p>Nie. Wystarczą własne notatki albo sam temat. Z materiałami lekcja jest jednak bliższa temu, co robisz z grupą.</p>
            </details>
          </div>
        </section>
      </main>

      <footer className={s.stopka}>
            <div className={`${s.kontener} ${s.stopkaWnetrze}`}>
              <p><Logo /></p>
              <p>Wersja do testów z lektorami. <Link to="/prywatnosc">Polityka prywatności</Link></p>
            </div>
          </footer>
    </div>
  )
}
