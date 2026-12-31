import { useState, useEffect, useCallback } from 'react'
import { apiGet } from '../utils/api'

// An API from before the roster listed every role only sends `role`, the highest one. Filling in
// `roles` here means an out-of-date API costs some detail instead of crashing the page.
const withRoles = (m) => ({ ...m, roles: m.roles ?? (m.role ? [m.role] : []) })

export function useRoster() {
  const [roster, setRoster] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // `loading` is only true for the first load. Refetching after an edit keeps the old list on
  // screen until the new one arrives, so the page doesn't blank out on every change.
  const fetchRoster = useCallback(
    () =>
      apiGet('/api/roster')
        .then((data) => {
          setRoster(data.map(withRoles))
          setError(null)
        })
        .catch(() => setError("The roster didn't load. Refresh the page to try again."))
        .finally(() => setLoading(false)),
    []
  )

  useEffect(() => {
    fetchRoster()
  }, [fetchRoster])

  return { roster, loading, error, refetch: fetchRoster }
}
