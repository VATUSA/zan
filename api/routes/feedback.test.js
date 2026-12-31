import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import express from 'express'

process.chdir(mkdtempSync(join(tmpdir(), 'zan-test-')))

// A database from when feedback was only ever "new" or "reviewed"
const old = new Database('zan.db')
old.exec(`
  CREATE TABLE feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT, controller_cid INTEGER, position TEXT, rating TEXT NOT NULL,
    comments TEXT, pilot_cid INTEGER NOT NULL, pilot_name TEXT NOT NULL, pilot_callsign TEXT,
    status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  INSERT INTO feedback (id, controller_cid, rating, comments, pilot_cid, pilot_name, status) VALUES
    (1, 1000010, 'Good', 'old and reviewed', 500, 'Pilot', 'reviewed'),
    (2, NULL, 'Fair', 'old general', 500, 'Pilot', 'reviewed'),
    (3, 1000010, 'Excellent', 'three', 500, 'Pilot', 'new'),
    (4, 1000010, 'Poor', 'four', 500, 'Pilot', 'new'),
    (5, 1000010, 'Poor', 'five', 500, 'Pilot', 'new'),
    (6, NULL, 'Good', 'general', 500, 'Pilot', 'new'),
    (7, 1000099, 'Poor', 'about the TA', 500, 'Pilot', 'new');
`)
old.close()

const { default: feedbackRoutes } = await import('./feedback.js')

const TA = { cid: 1000099, name: 'Test TA', zanRole: 'TA' }
const CONTROLLER = { cid: 1000010, name: 'Controller', zanRole: null }
let user = TA
const app = express()
app.use(express.json())
app.use((req, res, next) => { req.user = user; next() })
app.use('/api/feedback', feedbackRoutes)
const server = app.listen(0)
after(() => server.close())

const call = async (as, method, path, body) => {
  user = as
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/feedback${path}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json() }
}
const seenByController = async () => (await call(CONTROLLER, 'GET', '/about-me')).body.map((f) => f.id).sort()

test('feedback reviewed before the change is still visible to the controller', async () => {
  assert.deepEqual(await seenByController(), [1])
  const all = (await call(TA, 'GET', '/')).body
  assert.equal(all.find((f) => f.id === 2).status, 'private')
})

test('only publishing shows feedback to the controller', async () => {
  assert.equal((await call(TA, 'PUT', '/3/status', { from: 'new', status: 'published' })).status, 200)
  assert.equal((await call(TA, 'PUT', '/4/status', { from: 'new', status: 'private' })).status, 200)
  assert.equal((await call(TA, 'PUT', '/5/status', { from: 'new', status: 'declined' })).status, 200)
  assert.deepEqual(await seenByController(), [1, 3])
})

test('it records who decided', async () => {
  const f = (await call(TA, 'GET', '/')).body.find((x) => x.id === 4)
  assert.equal(f.decided_by_name, 'Test TA')
  assert.ok(f.decided_at)
})

test('the controller never sees who wrote it, and the pilot never sees the outcome', async () => {
  const [about] = (await call(CONTROLLER, 'GET', '/about-me')).body
  assert.deepEqual(Object.keys(about).sort(), ['comments', 'created_at', 'id', 'position', 'rating'])
  const [mine] = (await call({ cid: 500, name: 'Pilot' }, 'GET', '/mine')).body
  assert.equal('status' in mine, false)
  assert.equal('decided_by_name' in mine, false)
})

test('a decision can be changed later', async () => {
  await call(TA, 'PUT', '/4/status', { from: 'private', status: 'published' })
  assert.deepEqual(await seenByController(), [1, 3, 4])
  await call(TA, 'PUT', '/4/status', { from: 'published', status: 'private' })
  assert.deepEqual(await seenByController(), [1, 3])
})

test('a decision made from an out-of-date page is refused', async () => {
  const res = await call(TA, 'PUT', '/5/status', { from: 'new', status: 'published' })
  assert.equal(res.status, 409)
  assert.match(res.body.error, /Test TA/)
  assert.deepEqual(await seenByController(), [1, 3])
})

test('general feedback can be accepted but not published', async () => {
  assert.equal((await call(TA, 'PUT', '/6/status', { from: 'new', status: 'published' })).status, 400)
  assert.equal((await call(TA, 'PUT', '/6/status', { from: 'new', status: 'private' })).status, 200)
})

test('staff cannot find or decide unpublished feedback about themselves', async () => {
  assert.equal((await call(TA, 'GET', '/')).body.some((f) => f.id === 7), false)
  assert.equal((await call(TA, 'GET', '/controller/1000099')).body.length, 0)
  assert.deepEqual((await call(TA, 'GET', '/controller/1000010')).body.map((f) => f.status).sort(), ['private', 'published', 'published'])
  assert.equal((await call(TA, 'PUT', '/7/status', { from: 'new', status: 'declined' })).status, 403)

  const mentor = { cid: 1000010, name: 'Mentor', zanRole: 'MTR' }
  assert.deepEqual((await call(mentor, 'GET', '/')).body.filter((f) => f.controller_cid === 1000010).map((f) => f.id).sort(), [1, 3])
  const atm = { cid: 1, name: 'ATM', zanRole: 'ATM' }
  assert.equal((await call(atm, 'GET', '/')).body.some((f) => f.id === 7), true)
})

test('staff cannot see who wrote published feedback about themselves', async () => {
  const mentor = { cid: 1000010, name: 'Mentor', zanRole: 'MTR' }
  const all = (await call(mentor, 'GET', '/')).body
  assert.ok(all.filter((f) => f.controller_cid === 1000010).every((f) => f.pilot_name === null && f.pilot_cid === null))
  assert.ok(all.filter((f) => f.controller_cid !== 1000010).every((f) => f.pilot_name === 'Pilot'))
})

test('only TA and above can decide, and only staff can read', async () => {
  for (const zanRole of ['MTR', 'INS', 'EC', 'WM', 'FE']) {
    assert.equal((await call({ cid: 5, name: 'x', zanRole }, 'PUT', '/3/status', { from: 'published', status: 'declined' })).status, 403)
  }
  assert.equal((await call(CONTROLLER, 'GET', '/')).status, 403)
  assert.equal((await call(undefined, 'GET', '/')).status, 401)
})

test('bad requests are rejected', async () => {
  assert.equal((await call(TA, 'PUT', '/3/status', { status: 'declined' })).status, 400)
  assert.equal((await call(TA, 'PUT', '/3/status', { from: 'published', status: 'reviewed' })).status, 400)
  assert.equal((await call(TA, 'PUT', '/3/status')).status, 400)
  assert.equal((await call(TA, 'PUT', '/999/status', { from: 'new', status: 'declined' })).status, 404)
})

test('the old "Mark reviewed" button still works, and never overrides a decision', async () => {
  const atm = { cid: 1000001, name: 'ATM', zanRole: 'ATM' }
  const statusOf = async (id) => (await call(atm, 'GET', '/')).body.find((f) => f.id === id).status

  assert.equal((await call(TA, 'PUT', '/7/reviewed')).status, 403)
  assert.equal((await call(atm, 'PUT', '/7/reviewed')).status, 200)
  assert.equal(await statusOf(7), 'published')
  await call(atm, 'PUT', '/5/reviewed')
  assert.equal(await statusOf(5), 'declined')
  assert.equal((await call(atm, 'PUT', '/999/reviewed')).status, 404)
})
