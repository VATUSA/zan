import { API_URL } from '../config'

// fetch() only rejects on a network failure - a 401 or 500 still "succeeds" as far as fetch
// is concerned, so without checking response.ok an error body like { error: "..." } ends up
// wherever the caller expected real data (often an array), and the next render throws or
// silently shows nothing. Every GET in this app should go through this instead of a bare
// fetch().then(res => res.json()).
export async function apiGet(path) {
  const response = await fetch(`${API_URL}${path}`, { credentials: 'include' })
  if (!response.ok) {
    throw new Error(`GET ${path} failed (${response.status})`)
  }
  return response.json()
}

// Sends a JSON body. Throws with the API's own error message, so it can be shown as is.
export async function apiSend(method, path, body) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

export const apiPut = (path, body) => apiSend('PUT', path, body)
