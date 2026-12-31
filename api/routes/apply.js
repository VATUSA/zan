import express from 'express'
import {
  submitApplication,
  getApplication,
  getPendingApplications,
  getArchivedApplications,
  getLatestApplicationFor,
  decideApplication,
  reopenApplication,
  hasPendingApplication,
} from '../db.js'
import { requireRole } from '../middleware/auth.js'
import { JUNIOR_STAFF } from '../utils/roles.js'
import { parseCid } from '../utils/validate.js'
import { evaluateEligibility, failedChecks } from '../utils/eligibility.js'

const router = express.Router()

// Shared with both routes below that need a member's real VATUSA record. Returns null on
// any failure so callers can respond however fits their own endpoint.
async function fetchVatusaUser(cid) {
  const response = await fetch(
    `https://api.vatusa.net/v2/user/${cid}?apikey=${process.env.VATUSA_API_KEY}`
  )
  const data = await response.json()
  if (!response.ok || !data.data) {
    return null
  }
  return data.data
}

// Must be logged in, and can only check your own eligibility - this endpoint returns a
// VATUSA member's name, email, facility, and rating, none of which should be exposed to
// an anonymous caller or to someone looking up a CID that isn't their own.
router.get('/eligibility/:cid', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Must be logged in' })
  }

  const cid = parseCid(req.params.cid)
  if (!cid) {
    return res.status(400).json({ error: 'Invalid CID' })
  }
  if (cid !== req.user.cid) {
    return res.status(403).json({ error: 'Not authorized' })
  }

  try {
    const user = await fetchVatusaUser(cid)
    if (!user) {
      return res.status(400).json({ error: 'Could not look up user' })
    }

    res.json({
      cid: user.cid,
      fname: user.fname,
      lname: user.lname,
      email: user.email,
      facility: user.facility,
      rating: user.rating_short,
      checklist: evaluateEligibility(user, { hasPending: hasPendingApplication(cid) }),
    })
  } catch (err) {
    console.error('Eligibility check error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

const MAX_REASON_LENGTH = 2000

// Must be logged in to submit a real application. Identity fields (name, email, facility,
// rating) are looked up from VATUSA using the logged-in session's own CID rather than trusted
// from the request body - otherwise anyone could submit an application under a fabricated
// name or claim a rating they don't hold. Only `reason` is genuinely free text from the
// applicant, so it's the only field still taken from the body.
//
// The same eligibility rules the applicant saw on the apply page are enforced here, because
// the page only disables its button - nothing stops a direct request to this endpoint.
router.post('/submit', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Must be logged in to apply' })
  }

  let { reason } = req.body
  if (typeof reason === 'string') {
    reason = reason.trim().slice(0, MAX_REASON_LENGTH)
  }

  try {
    const user = await fetchVatusaUser(req.user.cid)
    if (!user) {
      return res.status(400).json({ error: 'Could not verify your VATUSA membership' })
    }

    // Everything from here to the insert is synchronous, so two requests from the same person
    // can't both pass the pending check before either has saved.
    const failed = failedChecks(
      evaluateEligibility(user, { hasPending: hasPendingApplication(req.user.cid) })
    )
    if (failed.length > 0) {
      return res.status(403).json({
        error: 'You do not currently meet the requirements to apply',
        failed: failed.map((item) => item.label),
      })
    }

    submitApplication({
      cid: req.user.cid,
      fname: user.fname,
      lname: user.lname,
      email: user.email,
      facility: user.facility,
      rating: user.rating_short,
      reason,
    })
    res.json({ success: true })
  } catch (err) {
    console.error('Application submit error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Your own latest application, or null if you've never applied
router.get('/mine', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Must be logged in' })
  }
  res.json(getLatestApplicationFor(req.user.cid))
})

// Junior and senior staff can read applications, training staff can't. Only TA and above can
// decide them (see below).
router.get('/pending', requireRole(JUNIOR_STAFF), (req, res) => {
  res.json(getPendingApplications())
})

// Every application that's already been accepted or declined
router.get('/archive', requireRole(JUNIOR_STAFF), (req, res) => {
  res.json(getArchivedApplications())
})

const APPLICATION_STATUSES = ['pending', 'approved', 'denied']
const MAX_NOTE_LENGTH = 1000

// TA and above. 'approved' or 'denied' decides a pending application and archives it, recording
// who did it and an optional note. 'pending' takes one back out of the archive.
router.put('/:id/status', requireRole('TA'), (req, res) => {
  const { status, note } = req.body ?? {}
  if (!APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' })
  }
  if (note !== undefined && note !== null && typeof note !== 'string') {
    return res.status(400).json({ error: 'Invalid note' })
  }
  if (!/^[0-9]+$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application id' })
  }

  const id = Number(req.params.id)
  const application = getApplication(id)
  if (!application) {
    return res.status(404).json({ error: 'Application not found' })
  }

  if (status === 'pending') {
    // One open application per person, the same rule the apply page enforces.
    if (application.status !== 'pending' && hasPendingApplication(application.cid)) {
      return res.status(409).json({ error: 'This member already has another application waiting' })
    }
    if (!reopenApplication(id)) {
      return res.status(409).json({ error: 'This application is already open' })
    }
    return res.json(getApplication(id))
  }

  const decided = decideApplication(id, {
    status,
    decidedBy: req.user.cid,
    decidedByName: req.user.name,
    note: note?.trim().slice(0, MAX_NOTE_LENGTH),
  })
  if (!decided) {
    const by = application.decided_by_name ? ` by ${application.decided_by_name}` : ''
    return res.status(409).json({ error: `This application was already decided${by}` })
  }
  res.json(getApplication(id))
})

export default router
