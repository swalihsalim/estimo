import { useEffect, useState } from 'react'
import { toDateKey } from './lib/dates'
import type { DateKey, Theme } from './lib/types'

/** Today's local date, kept right when the app stays open past midnight. */
export function useToday(): DateKey {
  const [today, setToday] = useState(() => toDateKey(new Date()))
  useEffect(() => {
    const check = () => setToday(toDateKey(new Date()))
    const timer = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [])
  return today
}

export function useTheme(theme: Theme): void {
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && system.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1621' : '#f3f5f9')
    }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [theme])
}

/** The current screen, kept in the URL hash so the phone's back button works. */
export function useScreen<T extends string>(screens: readonly T[]): T {
  const read = () => screens.find((s) => s === location.hash.slice(1)) ?? screens[0]
  const [screen, setScreen] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setScreen(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  })
  return screen
}
