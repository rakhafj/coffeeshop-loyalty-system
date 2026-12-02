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

export function validatePin(pin) {
  if (typeof pin !== 'string' || !PIN_PATTERN.test(pin)) {
    return { ok: false, reason: 'PIN must be 4 to 6 digits' };
  }
  return { ok: true, value: pin };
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
