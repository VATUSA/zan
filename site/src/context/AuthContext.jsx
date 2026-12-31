import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { API_URL, VATSIM_AUTH_URL, VATSIM_CLIENT_ID, VATSIM_REDIRECT_URI, missingAuthConfig } from '../config'

const AuthContext = createContext(null)
const OAUTH_STATE_KEY = 'vatsim_oauth_state'
const RETURN_TO_KEY = 'vatsim_return_to'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  // React StrictMode runs effects twice in development. window.history.replaceState below
  // already strips ?code from the URL before the second invocation would run, so this isn't
  // guarding against a duplicate token exchange - it's guarding the state check itself,
  // since sessionStorage.removeItem happens on the first pass and would make a second pass
  // (if one ever ran, e.g. from a fast remount) fail verification for no real reason.
  const startedRef = useRef(false)

  // Declared before the effect below that calls them, so referencing them there doesn't
  // depend on function hoisting order at all (it worked either way - effects only run after
  // render, once these consts are assigned - but this keeps the linter's static analysis and
  // the actual runtime order in agreement).
  const checkExistingSession = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        credentials: 'include',
      })
      if (response.ok) {
        const data = await response.json()
        setUser(data)
      }
    } catch {
      // no valid session, stay logged out
    } finally {
      setLoading(false)
    }
  }

  const exchangeCodeForUser = async (code) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_URL}/api/auth/callback`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Something went wrong')
      } else {
        // VATSIM always sends people back to the home page, so take them on to wherever they
        // pressed Login. The session cookie is set by now, so a normal page load picks it up.
        // Building it from our own origin means it can never lead to another site.
        const returnTo = sessionStorage.getItem(RETURN_TO_KEY)
        sessionStorage.removeItem(RETURN_TO_KEY)
        if (returnTo && returnTo !== window.location.pathname) {
          window.location.replace(window.location.origin + returnTo)
          return
        }
        setUser(data)
      }
    } catch {
      setError('Could not reach backend server')
    }
    setLoading(false)
  }

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')

    if (code) {
      const returnedState = params.get('state')
      const savedState = sessionStorage.getItem(OAUTH_STATE_KEY)
      sessionStorage.removeItem(OAUTH_STATE_KEY)
      window.history.replaceState({}, '', window.location.pathname)

      if (!savedState || returnedState !== savedState) {
        // One-time check of the URL/sessionStorage on mount - no external event to move this into.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setError('That login could not be verified. Please try logging in again.')
        setLoading(false)
        return
      }
      exchangeCodeForUser(code)
    } else {
      checkExistingSession()
    }
  }, [])

  const loginWithVatsim = () => {
    if (missingAuthConfig.length > 0) {
      setError(`Login is not configured (missing ${missingAuthConfig.join(', ')})`)
      return
    }
    // A random, single-use value that VATSIM echoes back on redirect. Without it, an
    // attacker could send a victim to /?code=<attacker's own code>&state=..., and if the
    // victim is logged into the attacker's account when the exchange completes, the victim
    // ends up acting as the attacker (a login CSRF). Checking this value on return is what
    // ties the callback to the login this browser actually started.
    const state = crypto.randomUUID()
    sessionStorage.setItem(OAUTH_STATE_KEY, state)
    sessionStorage.setItem(RETURN_TO_KEY, window.location.pathname + window.location.search)

    const params = new URLSearchParams({
      client_id: VATSIM_CLIENT_ID,
      redirect_uri: VATSIM_REDIRECT_URI,
      response_type: 'code',
      scope: 'full_name email vatsim_details',
      prompt: 'login',
      state,
    })
    window.location.href = `${VATSIM_AUTH_URL}?${params.toString()}`
  }

  const loginAsDev = async (cid) => {
    // The button that calls this is already hidden outside dev builds (Navbar.jsx), but
    // that's UI-only - this stops the function itself from doing anything if it's ever
    // reached another way (e.g. from the browser console) in a production build. The API's
    // own dev-login route is separately gated the same way, so this can't grant a real
    // session either way - it's a second layer, not the only one.
    if (!import.meta.env.DEV) return
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_URL}/api/auth/dev-login/${cid}`, {
        credentials: 'include',
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Dev login failed')
      } else {
        setUser(data)
      }
    } catch {
      setError('Could not reach backend server')
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, loginWithVatsim, loginAsDev, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// Splitting this into its own file means updating every one of the ~15 files that import
// useAuth from here, for a pure Vite-dev-server hot-reload nicety with no functional effect.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}