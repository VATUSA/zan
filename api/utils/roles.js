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

export const ALL_ROLES = Object.keys(ROLE_LEVELS)

// The lowest staff level, so requireRole(ANY_STAFF) means "holds any ZAN staff role".
export const ANY_STAFF = 'MTR'

// Junior staff (EC, WM, FE) and up. Leaves out training staff (INS, MTR), who sit below them.
export const JUNIOR_STAFF = 'EC'

export function getRoleLevel(zanRole) {
  return ROLE_LEVELS[zanRole] ?? 0
}

export function hasMinimumRole(zanRole, requiredRole) {
  return getRoleLevel(zanRole) >= getRoleLevel(requiredRole)
}

// Highest first
export function sortRoles(roles) {
  return [...(roles ?? [])].sort((a, b) => getRoleLevel(b) - getRoleLevel(a))
}

export function getHighestRole(roles) {
  if (!roles || roles.length === 0) return null
  return roles.reduce((highest, r) => (getRoleLevel(r) > getRoleLevel(highest) ? r : highest), roles[0])
}