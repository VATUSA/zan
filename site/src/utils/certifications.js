import { apiSend } from './api'

export const CERTIFICATIONS = ['Unrestricted', 'Enroute', 'Oceanic']

export function setCertification(cid, position, certified) {
  return apiSend(certified ? 'POST' : 'DELETE', '/api/roster/endorsements', { cid, position })
}
