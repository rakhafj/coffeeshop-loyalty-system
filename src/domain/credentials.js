/**
 * PIN rules and how a PIN is stored.
 *
 * The raw PIN is never stored or logged. Only a salted hash is kept. Repeating
 * the hash slows down guessing, but the real protection is locking after a few
 * failures (ticket 03): a 4-digit PIN has only 10,000 possibilities, so slow
 * hashing alone will not stop a patient attacker.
 */

const PIN_PATTERN = /^\d{4,6}$/;
const ROUNDS = 250;

/**
 * Accept a PIN that arrived as a number as well as a string.
 *
 * A frontend that sends `pin` in a JSON body, or a spreadsheet cell read back
 * as a number, yields a number. Rejecting those would break every login for a
 * caller that forgot to quote it, so digits are accepted in either form. A
 * numeric PIN shorter than 4 digits is still rejected: leading zeros are lost
 * the moment it becomes a number, so length can no longer be trusted.
 */
export function validatePin(pin) {
  const candidate = typeof pin === 'number' ? String(pin) : pin;

  if (typeof candidate !== 'string' || !PIN_PATTERN.test(candidate)) {
    return { ok: false, reason: 'PIN must be 4 to 6 digits' };
  }
  return { ok: true, value: candidate };
}

/**
 * Produces the PIN hash. `digest` is a port to the platform hash function, so
 * the domain core stays pure and testable in Node.
 */
export function hashPin({ pin, salt, digest, rounds = ROUNDS }) {
  let result = `${salt}:${pin}`;
  for (let i = 0; i < rounds; i += 1) {
    result = digest(`${result}:${i}`);
  }
  return result;
}

export function verifyPin({ pin, salt, expectedHash, digest, rounds = ROUNDS }) {
  return hashPin({ pin, salt, digest, rounds }) === expectedHash;
}
