# LessonForge: frontend

Aplikacja dla lektorów (React 19, TypeScript, Vite): strona główna, logowanie, pulpit, kreator lekcji, edytor z poprawkami AI i drukiem,
kursy z oceną po zajęciach, lista lekcji z wyszukiwarką, konto i polityka prywatności.

Backend (Kotlin, Spring Boot): repozytorium [LessonForgeBE](https://github.com/Blacked1234/LessonForgeBE). Sklonuj oba obok siebie:

```
projekty/
├─ LessonForgeBE/
└─ LessonForgeFront/
```

## Uruchomienie

Najpierw backend (w LessonForgeBE: `docker compose up -d postgres s3` i `./gradlew bootRun`; bez klucza Anthropic:
`SPRING_PROFILES_ACTIVE=e2e ./gradlew bootRun`). Potem tutaj:

```bash
npm install
npm run dev
```

Aplikacja: `http://localhost:5173`. Vite przekazuje `/api` do backendu na porcie 8080 (ta sama domena, sesja w ciasteczku, CSRF).

Po zmianie API: `npm run api:types` odświeża typy TypeScript (`src/api/schema.d.ts`) z działającego backendu.

## Testy

```bash
npm test          # Vitest + Testing Library
npm run build     # sprawdzenie typów i build produkcyjny
npm run e2e       # Playwright: backend w profilu e2e i działający npm run dev
```

`E2E_URL=http://localhost:8080 npm run e2e` sprawdza gotowy JAR, `E2E_INVITE=kod` podaje kod zaproszenia.
Przeglądarkę pobiera `npx playwright install chromium` albo wskazuje zmienna `PLAYWRIGHT_CHROMIUM`.

## Wydanie

`npm run build` tworzy `dist/`, który backend pakuje do jednego JAR-a (`./gradlew bootJar` w LessonForgeBE).
Wygląd: makiety w `makiety/` (marka „Zeszyt z zakładkami”), specyfikacja w LessonForgeBE `docs/superpowers/`.
