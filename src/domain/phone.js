/**
 * Normalise an Indonesian phone number to the canonical `+62…` form.
 *
 * Accepts the forms people actually type: `0812…`, `62812…`, `+62812…`,
 * including spaces, hyphens, dots, and parentheses. The result is always one
 * shape, so the same number never becomes two different Members.
 */

const SEPARATORS = /[\s\-().]/g;
const MOBILE_NUMBER = /^8\d{8,14}$/;

export function normalizePhone(input) {
  if (typeof input !== 'string') {
    return { ok: false, reason: 'Phone number is required' };
  }

  const cleaned = input.replace(SEPARATORS, '');

  let rest;
  if (cleaned.startsWith('+62')) {
    rest = cleaned.slice(3);
  } else if (cleaned.startsWith('62')) {
    rest = cleaned.slice(2);
  } else if (cleaned.startsWith('0')) {
    rest = cleaned.slice(1);
  } else {
    return { ok: false, reason: 'Phone number must start with 0, 62, or +62' };
  }

  if (!MOBILE_NUMBER.test(rest)) {
    return { ok: false, reason: 'Phone number is not valid' };
  }

  return { ok: true, value: `+62${rest}` };
}
