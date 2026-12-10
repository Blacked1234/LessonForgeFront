/** Bezpieczny powrót po zalogowaniu: tylko ścieżki tej aplikacji („//host” i „/\\host” przeglądarka czyta jako obcy adres). */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/pulpit'
}
