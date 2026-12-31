// Works out who is controlling ZAN right now from VATSIM's public data feed.

// Callsigns start with one of these. Names and prefixes follow VATSIM's own VAT-Spy data;
// add a line here if ZAN starts staffing somewhere new.
const PLACES = {
  ANC: 'Anchorage',
  ZAN: 'Anchorage',
  MRI: 'Merrill',
  LHD: 'Lake Hood',
  EDF: 'Elmendorf',
  FAI: 'Fairbanks',
  EIL: 'Eielson',
  FBK: 'Wainwright',
  BIG: 'Fort Greely',
  JNU: 'Juneau',
  BET: 'Bethel',
  ENA: 'Kenai',
  ADQ: 'Kodiak',
  AKN: 'King Salmon',
}

const TYPES = { DEL: 'Delivery', GND: 'Ground', TWR: 'Tower', APP: 'Approach', DEP: 'Departure', CTR: 'Center', FSS: 'Radio' }
// Busiest-looking order for a list: the widest coverage first
const ORDER = ['CTR', 'FSS', 'APP', 'DEP', 'TWR', 'GND', 'DEL']
const RATINGS = { 2: 'S1', 3: 'S2', 4: 'S3', 5: 'C1', 6: 'C2', 7: 'C3', 8: 'I1', 9: 'I2', 10: 'I3', 11: 'SUP', 12: 'ADM' }

// ZAN_64 works the Arctic; the other ZAN_nn_FSS positions work the Pacific.
function describe(prefix, middle, type) {
  if (prefix === 'ZAN' && type === 'FSS') {
    return middle === '64'
      ? { position: 'Anchorage Arctic', sector: 'arctic' }
      : { position: 'Anchorage Oceanic', sector: 'oceanic' }
  }
  return { position: `${PLACES[prefix]} ${TYPES[type]}`, sector: type === 'CTR' ? 'domestic' : null }
}

export function findZanControllers(feed) {
  if (!Array.isArray(feed?.controllers)) throw new Error('VATSIM feed has no controllers list')

  return feed.controllers
    .map((c) => {
      const parts = String(c.callsign ?? '').toUpperCase().split('_')
      const prefix = parts[0]
      const type = parts.at(-1)
      if (parts.length < 2 || !Object.hasOwn(PLACES, prefix) || !Object.hasOwn(TYPES, type)) return null
      // Observers have facility 0, and 199.998 means connected but not on a frequency yet
      if (!c.facility || c.frequency === '199.998') return null

      // Members who hide their name on VATSIM show up as just their CID. Leave out both, so the
      // roster doesn't put a name to them either.
      const name = String(c.name ?? '').trim()
      const hidden = !name || /^\d+$/.test(name)
      return {
        cid: hidden ? null : Number(c.cid),
        callsign: parts.join('_'),
        ...describe(prefix, parts.length > 2 ? parts[1] : '', type),
        name: hidden ? null : name,
        frequency: c.frequency,
        rating: RATINGS[c.rating] ?? null,
        since: c.logon_time ?? null,
        type,
      }
    })
    .filter(Boolean)
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.callsign.localeCompare(b.callsign))
}
