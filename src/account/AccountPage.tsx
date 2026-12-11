import { useMe } from '../auth/useMe'
import { planName } from '../common/labels'
import { plural } from '../common/plural'
import { fullDate } from '../common/relativeDate'
import { useUsage } from '../quota/useUsage'
import ui from '../ui/ui.module.css'
import { ChangePassword, DeleteAccount } from './AccountActions'
import styles from './AccountPage.module.css'

/** Konto i plan: dane, wykorzystanie limitu i limity planu. Zmiana planu po testach (płatności, krok 9). */
export function AccountPage() {
  const me = useMe().data
  const usage = useUsage().data
  if (!me || !usage) return <main className={styles.tresc} aria-busy="true" />
  const l = usage.limits
  return (
    <main className={styles.tresc}>
      <h1>Konto i plan</h1>
      <section className={styles.blok}>
        <h2>Konto</h2>
        <dl className={styles.dane}><dt>Imię</dt><dd>{me.name}</dd><dt>E-mail</dt><dd>{me.email}</dd></dl>
      </section>
      <section className={styles.blok}>
        <h2>Plan</h2>
        <dl className={styles.dane}>
          <dt>Plan</dt><dd>{planName[usage.plan]}</dd>
          <dt>Lekcje w ostatnich 7 dniach</dt><dd>{usage.lessons.used} z {usage.lessons.limit}</dd>
          {usage.lessons.nextSlotAt && (<><dt>Kolejna wolna lekcja</dt><dd>{fullDate(usage.lessons.nextSlotAt)}</dd></>)}
          <dt>Pliki na lekcję</dt><dd>{l.filesPerLesson}</dd>
          <dt>Strony materiałów na lekcję</dt><dd>{plural(l.pagesPerLesson, 'strona', 'strony', 'stron')}</dd>
          <dt>Maksymalny rozmiar pliku</dt><dd>{l.maxFileMb} MB</dd>
          <dt>Poprawki etapów na lekcję</dt><dd>{l.sectionRegensPerLesson}</dd>
          <dt>Kursy</dt><dd>{l.maxCourses == null ? 'bez limitu' : l.maxCourses}</dd>
          <dt>Biblioteka lekcji</dt><dd>{l.libraryAccess ? 'tak' : 'nie'}</dd>
        </dl>
        <div className={styles.akcje}>
          <button type="button" className={ui.cichy} disabled>Zmień plan</button>
          <span className={ui.male}>Zmiana planu będzie dostępna po testach.</span>
        </div>
      </section>
      <ChangePassword />
      <DeleteAccount />
    </main>
  )
}
