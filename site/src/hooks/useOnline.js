import { useState, useEffect } from 'react'
import { apiGet } from '../utils/api'

const REFRESH = 60 * 1000

// Who is controlling at ZAN right now. `controllers` is null until the first answer arrives.
export function useOnline() {
  const [controllers, setControllers] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = () =>
      apiGet('/api/online')
        .then((data) => { if (!cancelled) { setControllers(data); setFailed(false) } })
        .catch(() => { if (!cancelled) setFailed(true) })

    load()
    // No point asking while nobody is looking at the tab
    const timer = setInterval(() => { if (!document.hidden) load() }, REFRESH)
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return { controllers, failed }
}
