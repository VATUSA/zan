import express from 'express'
import {
  submitFeedback, getAllFeedback, getFeedback, getPublishedFeedbackFor, getAcceptedFeedbackFor,
  getFeedbackByPilot, setFeedbackStatus, FEEDBACK_STATUSES,
} from '../db.js'
import { requireRole } from '../middleware/auth.js'
import { ANY_STAFF } from '../utils/roles.js'
import { parseCid } from '../utils/validate.js'

const router = express.Router()

const FEEDBACK_RATINGS = ['Excellent', 'Good', 'Fair', 'Poor']
// `position` is the ATC position being rated (e.g. "ANC_APP"), typed freely - not an enum.
// Just cap its shape/length rather than allowlisting exact values.
const CALLSIGN_PATTERN = /^[A-Z0-9_-]{1,16}$/
const MAX_COMMENTS_LENGTH = 2000

// Must be logged in to submit
router.post('/', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Must be logged in to submit feedback' })
  }

  const { controllerCid, position, rating, comments } = req.body
  if (!FEEDBACK_RATINGS.includes(rating)) {
    return res.status(400).json({ error: 'Invalid rating' })
  }
  if (position && !CALLSIGN_PATTERN.test(position)) {
    return res.status(400).json({ error: 'Invalid position/callsign' })
  }
  if (typeof comments === 'string' && comments.length > MAX_COMMENTS_LENGTH) {
    return res.status(400).json({ error: 'Comments are too long' })
  }

  submitFeedback({
    controllerCid: controllerCid || null,
    position,
    rating,
    comments,
    pilotCid: req.user.cid,
    pilotName: req.user.name,
    // pilotCallsign is a distinct column for the pilot's own aircraft callsign - `position`
    // is the ATC position being rated, a different thing entirely. There's no form field
    // that actually collects the pilot's callsign, so there's nothing correct to put here.
    pilotCallsign: null,
  })
  res.json({ success: true })
})

// Staff are controllers too. Until feedback about someone is published they shouldn't find it
// by opening the dashboard, or "accept without publishing" wouldn't mean much.
const hiddenFrom = (user) => (f) => f.controller_cid === user.cid && f.status !== 'published'

// The feedback form tells pilots the controller won't see their name, so take it off feedback
// about the person asking. It stays on everyone else's, for staff to follow up.
const withoutPilotFor = (user) => (f) =>
  f.controller_cid === user.cid ? { ...f, pilot_cid: null, pilot_name: null } : f

// Any staff member - all feedback, apart from unpublished feedback about yourself
router.get('/', requireRole(ANY_STAFF), (req, res) => {
  const hidden = hiddenFrom(req.user)
  res.json(getAllFeedback().filter((f) => !hidden(f)).map(withoutPilotFor(req.user)))
})

// TA and above - accepted feedback about one controller (for their roster page)
router.get('/controller/:cid', requireRole('TA'), (req, res) => {
  const cid = parseCid(req.params.cid)
  if (!cid) {
    return res.status(400).json({ error: 'Invalid CID' })
  }
  const hidden = hiddenFrom(req.user)
  res.json(getAcceptedFeedbackFor(cid).filter((f) => !hidden(f)).map(withoutPilotFor(req.user)))
})

// A pilot's own submitted feedback (for "My Feedback" tab) - only your own
router.get('/mine', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Must be logged in' })
  }
  res.json(getFeedbackByPilot(req.user.cid))
})

// Published feedback about you (for your own profile)
router.get('/about-me', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Must be logged in' })
  }
  res.json(getPublishedFeedbackFor(req.user.cid))
})

// TA and above - accept and publish, accept without publishing, decline, or put back to new.
// `from` is the status the person was looking at when they chose.
router.put('/:id/status', requireRole('TA'), (req, res) => {
  const { status, from } = req.body ?? {}
  if (!FEEDBACK_STATUSES.includes(status) || !FEEDBACK_STATUSES.includes(from)) {
    return res.status(400).json({ error: 'Invalid status' })
  }
  if (!/^[0-9]+$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Invalid feedback id' })
  }

  const id = Number(req.params.id)
  const feedback = getFeedback(id)
  if (!feedback) {
    return res.status(404).json({ error: 'Feedback not found' })
  }
  if (feedback.controller_cid === req.user.cid) {
    return res.status(403).json({ error: "You can't decide on feedback about yourself" })
  }
  if (status === 'published' && !feedback.controller_cid) {
    return res.status(400).json({ error: "General feedback isn't about a controller, so it can't be published to one" })
  }

  if (!setFeedbackStatus(id, { from, status, decidedBy: req.user.cid, decidedByName: req.user.name })) {
    const by = feedback.decided_by_name ? ` by ${feedback.decided_by_name}` : ''
    return res.status(409).json({ error: `This feedback was already updated${by}` })
  }
  res.json(getFeedback(id))
})

// The "Mark reviewed" button on versions of the site from before feedback had outcomes. Reviewed
// meant the controller could see it. Safe to delete once no old copy of the site is running.
router.put('/:id/reviewed', requireRole('TA'), (req, res) => {
  const feedback = /^[0-9]+$/.test(req.params.id) ? getFeedback(Number(req.params.id)) : null
  if (!feedback) {
    return res.status(404).json({ error: 'Feedback not found' })
  }
  if (feedback.controller_cid === req.user.cid) {
    return res.status(403).json({ error: "You can't decide on feedback about yourself" })
  }
  setFeedbackStatus(feedback.id, {
    from: 'new',
    status: feedback.controller_cid ? 'published' : 'private',
    decidedBy: req.user.cid,
    decidedByName: req.user.name,
  })
  res.json({ success: true })
})

export default router
