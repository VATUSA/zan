import test from 'node:test'
import assert from 'node:assert/strict'
import { findZanControllers } from './online.js'

const c = (callsign, extra = {}) => ({
  cid: 1000000, name: 'Test Person', callsign, frequency: '118.300', facility: 4, rating: 4,
  logon_time: '2026-12-30T20:00:00Z', ...extra,
})
const find = (...controllers) => findZanControllers({ controllers })

test('finds ZAN positions and ignores other facilities', () => {
  const found = find(c('ANC_TWR'), c('SEA_TWR'), c('FAI_APP'), c('EDDF_TWR'), c('ANCH_TWR'))
  assert.deepEqual(found.map((f) => f.callsign), ['FAI_APP', 'ANC_TWR'])
  assert.deepEqual(found.map((f) => f.position), ['Fairbanks Approach', 'Anchorage Tower'])
})

test('tells the three sectors apart', () => {
  const found = find(c('ANC_15_CTR'), c('ZAN_64_FSS'), c('ZAN_10_FSS'))
  assert.deepEqual(Object.fromEntries(found.map((f) => [f.callsign, f.sector])), {
    ANC_15_CTR: 'domestic', ZAN_64_FSS: 'arctic', ZAN_10_FSS: 'oceanic',
  })
})

test('leaves out observers, ATIS and anyone not on a frequency', () => {
  assert.deepEqual(find(c('ANC_OBS', { facility: 0 }), c('ANC_ATIS'), c('ANC_GND', { frequency: '199.998' }), c('ANC')), [])
})

test('members who hide their name are listed without a name or CID', () => {
  const [found] = find(c('JNU_TWR', { name: '1000000' }))
  assert.equal(found.position, 'Juneau Tower')
  assert.equal(found.name, null)
  assert.equal(found.cid, null)
})

test('a callsign like "constructor_TWR" is not treated as a place', () => {
  assert.deepEqual(find(c('CONSTRUCTOR_TWR'), c('constructor_toString')), [])
})

test('a malformed feed throws, so it is never mistaken for nobody online', () => {
  assert.throws(() => findZanControllers({}))
  assert.throws(() => findZanControllers(null))
})
