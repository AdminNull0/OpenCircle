/**
 * session-persistence — last time the app was opened on this origin.
 *
 * Lives in localStorage on purpose: it shares the channel Safari ITP wipes, so a
 * wipe produces `null`, which is the "warn the user" condition.
 */
const LAST_VISIT_KEY = 'oc_last_visit'

/** Days of inactivity that trigger the install nudge. Safari's ITP cap is 7. */
export const PERSISTENCE_WARNING_DAYS = 5

export function getLastVisit(): number | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(LAST_VISIT_KEY)
    if (!raw) return null
    const n = Number.parseInt(raw, 10)
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

export function setLastVisit(timestamp: number = Date.now()): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(LAST_VISIT_KEY, String(timestamp))
  } catch {
    // quota / private mode: the warning just won't fire this session
  }
}

export function daysSince(lastVisit: number | null, now: number = Date.now()): number {
  if (lastVisit === null) return Number.POSITIVE_INFINITY
  return Math.floor((now - lastVisit) / 86_400_000)
}
