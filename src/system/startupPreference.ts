export const STARTUP_DISMISSED_KEY = 'minesafe.startup.dismissed.v1'
type StartupStorage = Pick<Storage,'getItem'|'setItem'>
// First launch only. If browser storage is unavailable, do not interrupt work.
export function shouldShowStartup(storage: StartupStorage): boolean {
  try { return storage.getItem(STARTUP_DISMISSED_KEY) !== '1' } catch { return false }
}
export function rememberStartupDismissal(storage: StartupStorage): boolean {
  try { storage.setItem(STARTUP_DISMISSED_KEY,'1'); return true } catch { return false }
}
export function initialStartupOpen(): boolean {
  try { return shouldShowStartup(window.localStorage) && shouldShowStartup(window.sessionStorage) } catch { return false }
}
export function persistStartupDismissal(): void {
  try { rememberStartupDismissal(window.localStorage) } catch { /* unavailable */ }
  try { rememberStartupDismissal(window.sessionStorage) } catch { /* unavailable */ }
}
