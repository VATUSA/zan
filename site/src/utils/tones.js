// The colour each kind of member gets across the site: gold runs the facility, teal trains,
// purple is support staff and blue is everyone who controls or visits.
//
// Class names are written out in full (not built from strings) so Tailwind can see them.
const TONES = {
  gold: { band: 'bg-gold', text: 'text-gold' },
  teal: { band: 'bg-teal', text: 'text-teal' },
  purple: { band: 'bg-purple', text: 'text-purple' },
  blue: { band: 'bg-[#9DB8FF]', text: 'text-[#9DB8FF]' },
}

const ROLE_TONE = {
  ATM: 'gold', DATM: 'gold',
  TA: 'teal', INS: 'teal', MTR: 'teal',
  WM: 'purple', EC: 'purple', FE: 'purple',
}

export const toneForRole = (role) => TONES[ROLE_TONE[role] ?? 'blue']
