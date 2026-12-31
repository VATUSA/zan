import express from 'express'
import { findZanControllers } from '../utils/online.js'

const router = express.Router()

const FEED_URL = 'https://data.vatsim.net/v3/vatsim-data.json'
const CACHE_DURATION = 60 * 1000
// If VATSIM is unreachable, keep showing the last answer for this long, then admit we don't know
const MAX_STALE = 10 * 60 * 1000

let cache = null
let cacheTime = 0
let inFlight = null

async function refresh() {
  const response = await fetch(FEED_URL, { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error(`VATSIM data feed responded ${response.status}`)
  cache = findZanControllers(await response.json())
  cacheTime = Date.now()
}

// Public - who is controlling at ZAN right now. The feed is several megabytes, so everyone
// shares one copy a minute, and requests that arrive together wait on the same download.
router.get('/', async (req, res) => {
  if (!cache || Date.now() - cacheTime > CACHE_DURATION) {
    try {
      inFlight ??= refresh().finally(() => { inFlight = null })
      await inFlight
    } catch (err) {
      console.error('Online controllers error:', err.message)
      if (!cache || Date.now() - cacheTime > MAX_STALE) {
        return res.status(502).json({ error: 'Could not reach VATSIM' })
      }
    }
  }
  res.json(cache)
})

export default router
