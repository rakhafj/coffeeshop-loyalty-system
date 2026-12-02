/**
 * PIN attempt throttling.
 *
 * A 4-digit PIN has 10,000 possibilities, so slow hashing alone is not enough;
 * without a lock an attacker can simply keep guessing. After a few consecutive
 * failures the number is locked for a while.
 *
 * Kept pure: the caller supplies "now" so tests do not wait fifteen minutes.
 */

export const MAX_FAILURES = 5;
export const LOCK_MINUTES = 15;

/**
 * Is this Member currently locked out?
 *
 * An unreadable lock timestamp is treated as "not locked" rather than locked
 * forever: a corrupted cell should not permanently deny a real customer, and
 * the failure counter still applies.
 */
export function isLocked({ lockedUntil, nowIso }) {
  if (!lockedUntil) return false;

  const until = Date.parse(lockedUntil);
  if (Number.isNaN(until)) return false;

  return until > Date.parse(nowIso);
}

export function lockUntilFrom(nowIso, minutes = LOCK_MINUTES) {
  return new Date(Date.parse(nowIso) + minutes * 60 * 1000).toISOString();
}

/**
 * Results of a failed attempt: the new counter and, once the limit is reached,
 * a lock timestamp. The counter keeps the number that caused the lock so the
 * owner can see what happened.
 */
export function recordFailure({ failures, nowIso }) {
  const next = failures + 1;
  if (next >= MAX_FAILURES) {
    return { failures: next, lockedUntil: lockUntilFrom(nowIso), locked: true };
  }
  return { failures: next, lockedUntil: '', locked: false };
}

/** A successful sign-in clears both the counter and any expired lock. */
export function clearFailures() {
  return { failures: 0, lockedUntil: '' };
}
