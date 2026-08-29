export type Theme = 'dark' | 'light'

const KEY = 'mirian:theme'

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // modo privado: tema só da sessão
  }
}

export function initTheme(): Theme {
  let stored: string | null = null
  try {
    stored = localStorage.getItem(KEY)
  } catch {
    stored = null
  }
  let theme: Theme
  if (stored === 'light' || stored === 'dark') {
    theme = stored
  } else if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    theme = 'light'
  } else {
    theme = 'dark'
  }
  setTheme(theme)
  return theme
}

export function toggleTheme(): Theme {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  setTheme(next)
  return next
}