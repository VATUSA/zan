import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '../utils/api'

// The logged-in person's latest visiting application: undefined while loading, null if they've
// never applied. If it can't be fetched it counts as null, so the page still works without it.
export function useMyApplication(cid) {
  const [application, setApplication] = useState(undefined)

  const load = useCallback(
    () => apiGet('/api/apply/mine').then(setApplication).catch(() => setApplication(null)),
    []
  )

  useEffect(() => {
    load()
  }, [load, cid])

  return { application, reload: load }
}
