import { describe, expect, it } from 'vitest';

import { normalizePhone } from '../../src/domain/phone.js';

describe('normalizePhone', () => {
  it('accepts the same number written every common way', () => {
    const bentuk = ['081234567890', '6281234567890', '+6281234567890'];
    const hasil = bentuk.map((b) => normalizePhone(b));

    expect(hasil.every((h) => h.ok)).toBe(true);
    expect(new Set(hasil.map((h) => h.value)).size).toBe(1);
    expect(hasil[0].value).toBe('+6281234567890');
  });

  it('ignores spaces, dashes, dots, and parentheses', () => {
    expect(normalizePhone('0812-3456-7890').value).toBe('+6281234567890');
    expect(normalizePhone('0812 3456 7890').value).toBe('+6281234567890');
    expect(normalizePhone('(0812) 3456.7890').value).toBe('+6281234567890');
  });

  it('keeps different numbers different', () => {
    expect(normalizePhone('081234567890').value).not.toBe(
      normalizePhone('081234567891').value
    );
  });

  it('rejects a number not starting with 0, 62, or +62', () => {
    expect(normalizePhone('1234567890').ok).toBe(false);
  });

  it('rejects a number that is too short', () => {
    expect(normalizePhone('0812').ok).toBe(false);
  });

  it('rejects letters and symbols', () => {
    expect(normalizePhone('0812abc7890').ok).toBe(false);
    expect(normalizePhone('not-a-number').ok).toBe(false);
  });

  it('rejects an empty value', () => {
    expect(normalizePhone('').ok).toBe(false);
    expect(normalizePhone(undefined).ok).toBe(false);
  });

  it('explains why a number was rejected', () => {
    expect(normalizePhone('123').alasan).toBeTruthy();
  });
});
