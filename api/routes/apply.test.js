import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import express from 'express'

// db.js opens zan.db in the working directory, so move to an empty one before importing it.
process.chdir(mkdtempSync(join(tmpdir(), 'zan-test-')))

// Start from a database made before the archive existed, to cover the upgrade as well.
const old = new Database('zan.db')
old.exec(`
  CREATE TABLE applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT, cid INTEGER NOT NULL, fname TEXT NOT NULL,
    lname TEXT NOT NULL, email TEXT, facility TEXT, rating TEXT, reason TEXT,
    status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  INSERT INTO applications (cid, fname, lname, status, created_at) VALUES
    (1, 'Old', 'Approved', 'approved', '2026-01-01 10:00:00'),
    (2, 'First', 'Waiting', 'pending', '2026-02-01 10:00:00'),
    (3, 'Second', 'Waiting', 'pending', '2026-02-02 10:00:00');
`)
old.close()

const { default: applyRoutes } = await import('./apply.js')
const { submitApplication } = await import('../db.js')

let user = { cid: 99, name: 'Test Staff', zanRole: 'TA' }
const app = express()
app.use(express.json())
app.use((req, res, next) => { req.user = user; next() })
app.use('/api/apply', applyRoutes)
const server = app.listen(0)
after(() => server.close())

const call = async (method, path, body) => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/apply${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json() }
}
const ids = (r) => r.body.map((a) => a.id)

test('old databases upgrade and keep their decided applications in the archive', async () => {
  const archive = await call('GET', '/archive')
  assert.deepEqual(ids(archive), [1])
  assert.equal(archive.body[0].decided_by, null)
})

test('the queue shows the longest wait first', async () => {
  assert.deepEqual(ids(await call('GET', '/pending')), [2, 3])
})

test('deciding moves an application to the archive with who, when and why', async () => {
  const res = await call('PUT', '/2/status', { status: 'denied', note: '  Needs more hours  ' })
  assert.equal(res.status, 200)
  assert.deepEqual(ids(await call('GET', '/pending')), [3])

  const [latest] = (await call('GET', '/archive')).body
  assert.equal(latest.id, 2)
  assert.equal(latest.status, 'denied')
  assert.equal(latest.decided_by, 99)
  assert.equal(latest.decided_by_name, 'Test Staff')
  assert.equal(latest.decision_note, 'Needs more hours')
  assert.ok(latest.decided_at)
})

test('a second decision is refused and the first one stands', async () => {
  const res = await call('PUT', '/2/status', { status: 'approved' })
  assert.equal(res.status, 409)
  assert.match(res.body.error, /Test Staff/)
  assert.equal((await call('GET', '/archive')).body[0].status, 'denied')
})

test('reopening is refused while the member has another application waiting', async () => {
  submitApplication({ cid: 2, fname: 'First', lname: 'Waiting' })
  assert.equal((await call('PUT', '/2/status', { status: 'pending' })).status, 409)
})

test('reopening puts it back in the queue and clears the decision', async () => {
  await call('PUT', '/4/status', { status: 'denied' })
  const res = await call('PUT', '/2/status', { status: 'pending' })
  assert.equal(res.status, 200)
  assert.equal(res.body.status, 'pending')
  assert.equal(res.body.decided_by_name, null)
  assert.deepEqual(ids(await call('GET', '/pending')), [2, 3])
})

test('applicants see how their own latest application stands, and nothing private', async () => {
  const staff = user
  await call('PUT', '/3/status', { status: 'denied', note: 'Private staff note' })

  user = { cid: 3, name: 'Second Waiting', zanRole: null }
  const mine = await call('GET', '/mine')
  assert.equal(mine.body.status, 'denied')
  assert.ok(mine.body.decided_at)
  assert.deepEqual(Object.keys(mine.body).sort(), ['created_at', 'decided_at', 'status'])

  submitApplication({ cid: 3, fname: 'Second', lname: 'Waiting' })
  assert.equal((await call('GET', '/mine')).body.status, 'pending')

  user = { cid: 12345, name: 'Never Applied', zanRole: null }
  assert.equal((await call('GET', '/mine')).body, null)
  user = undefined
  assert.equal((await call('GET', '/mine')).status, 401)
  user = staff
})

test('bad requests are rejected', async () => {
  assert.equal((await call('PUT', '/2/status', { status: 'maybe' })).status, 400)
  assert.equal((await call('PUT', '/2/status', { status: 'denied', note: 5 })).status, 400)
  assert.equal((await call('PUT', '/2/status')).status, 400)
  assert.equal((await call('PUT', '/abc/status', { status: 'denied' })).status, 400)
  assert.equal((await call('PUT', '/999/status', { status: 'denied' })).status, 404)
})

test('junior staff can read applications but not decide them', async () => {
  for (const zanRole of ['EC', 'WM', 'FE']) {
    user = { cid: 98, name: 'Junior Staff', zanRole }
    assert.equal((await call('GET', '/pending')).status, 200, zanRole)
    assert.equal((await call('GET', '/archive')).status, 200, zanRole)
    assert.equal((await call('PUT', '/2/status', { status: 'approved' })).status, 403, zanRole)
  }
})

test('senior staff can read and decide applications', async () => {
  for (const zanRole of ['TA', 'DATM', 'ATM']) {
    user = { cid: 97, name: 'Senior Staff', zanRole }
    assert.equal((await call('GET', '/pending')).status, 200, zanRole)
    assert.equal((await call('GET', '/archive')).status, 200, zanRole)
    assert.equal((await call('PUT', '/999/status', { status: 'approved' })).status, 404, zanRole)
  }
})

test('training staff cannot see or decide applications', async () => {
  for (const zanRole of ['INS', 'MTR']) {
    user = { cid: 95, name: 'Training Staff', zanRole }
    assert.equal((await call('GET', '/pending')).status, 403, zanRole)
    assert.equal((await call('GET', '/archive')).status, 403, zanRole)
    assert.equal((await call('PUT', '/2/status', { status: 'approved' })).status, 403, zanRole)
  }
})

test('people without a staff role cannot read applications', async () => {
  user = { cid: 96, name: 'Controller', zanRole: null }
  assert.equal((await call('GET', '/pending')).status, 403)
  assert.equal((await call('GET', '/archive')).status, 403)
  user = undefined
  assert.equal((await call('GET', '/pending')).status, 401)
  assert.equal((await call('GET', '/archive')).status, 401)
})
