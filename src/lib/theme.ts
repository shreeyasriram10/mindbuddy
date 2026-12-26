export type Theme = 'light' | 'dark'
export const theme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
/** Uses the same `mb_theme` key as v1. */
export function setTheme(t: Theme) { document.documentElement.dataset.theme = t; try { localStorage.setItem('mb_theme', t) } catch { /* still applies to this visit */ } }
