const ROLE_LEVELS = {
  ATM: 100,
  DATM: 90,
  TA: 80,
  EC: 70,
  WM: 70,
  FE: 70,
  INS: 60,
  MTR: 50,
}

export function getRoleLevel(zanRole) {
  return ROLE_LEVELS[zanRole] ?? 0
}

export function hasMinimumRole(zanRole, requiredRole) {
  return getRoleLevel(zanRole) >= getRoleLevel(requiredRole)
}

export const ALL_ROLES = Object.keys(ROLE_LEVELS)

// The lowest staff level, so a minimum of ANY_STAFF means "holds any ZAN staff role".
export const ANY_STAFF = 'MTR'

// Junior staff (EC, WM, FE) and up. Leaves out training staff (INS, MTR), who sit below them.
export const JUNIOR_STAFF = 'EC'

export function getHighestRole(roles) {
  if (!roles || roles.length === 0) return null
  return roles.reduce((highest, r) => (getRoleLevel(r) > getRoleLevel(highest) ? r : highest), roles[0])
}

export const roleName = (role) => (role ? ROLE_NAMES[role] ?? role : '')

const ROLE_NAMES = {
  ATM: 'Air Traffic Manager',
  DATM: 'Deputy ATM',
  TA: 'Training Admin',
  EC: 'Events Coordinator',
  WM: 'Webmaster',
  FE: 'Facility Engineer',
  INS: 'Instructor',
  MTR: 'Mentor',
}

// Visiting is for controllers from elsewhere, so home controllers and current visitors don't
// need to be asked.
export function canApplyToVisit(user) {
  return !user || (!user.isZanVisitor && user.facility !== 'ZAN')
}

// What someone is at ZAN, in words: their staff role if they have one, otherwise whether they
// control here. `facility` is missing on sessions from before the API sent it, and those show
// as "Member" until the next login.
export function describeRole(user) {
  if (user.zanRole) return roleName(user.zanRole)
  if (user.facility === 'ZAN') return user.rating === 'OBS' ? 'Observer' : 'Controller'
  if (user.isZanVisitor) return 'Visiting Controller'
  return user.facility ? 'Guest' : 'Member'
}
