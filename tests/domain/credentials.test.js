import { describe, expect, it } from 'vitest';

import { hashPin, validatePin, verifyPin } from '../../src/domain/credentials.js';

/** Digest tiruan: cukup deterministik, tidak perlu kuat untuk tes. */
function fakeDigest(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) % 2147483647;
  }
  return String(h);
}

describe('validatePin', () => {
  it('accepts 4 to 6 digits', () => {
    expect(validatePin('1234').ok).toBe(true);
    expect(validatePin('123456').ok).toBe(true);
  });

  it('rejects too short or too long', () => {
    expect(validatePin('123').ok).toBe(false);
    expect(validatePin('1234567').ok).toBe(false);
  });

  it('rejects non-digits', () => {
    expect(validatePin('12a4').ok).toBe(false);
    expect(validatePin('12 34').ok).toBe(false);
  });

  it('rejects an empty PIN', () => {
    expect(validatePin('').ok).toBe(false);
    expect(validatePin(undefined).ok).toBe(false);
    expect(validatePin(null).ok).toBe(false);
  });

  it('accepts a numeric PIN, because callers may send an unquoted value', () => {
    expect(validatePin(1234).ok).toBe(true);
    expect(validatePin(1234).value).toBe('1234');
  });

  it('still rejects a numeric PIN that lost its leading zeros', () => {
    // 0123 as a number is 123, which is too short to be a valid PIN.
    expect(validatePin(123).ok).toBe(false);
  });
});

describe('hashPin', () => {
  it('never returns the raw PIN', () => {
    const hash = hashPin({ pin: '1234', salt: 's1', digest: fakeDigest, rounds: 5 });

    expect(hash).not.toContain('1234');
  });

  it('produces a different hash for a different salt', () => {
    const a = hashPin({ pin: '1234', salt: 's1', digest: fakeDigest, rounds: 5 });
    const b = hashPin({ pin: '1234', salt: 's2', digest: fakeDigest, rounds: 5 });

    expect(a).not.toBe(b);
  });

  it('is deterministic for the same input', () => {
    const a = hashPin({ pin: '1234', salt: 's1', digest: fakeDigest, rounds: 5 });
    const b = hashPin({ pin: '1234', salt: 's1', digest: fakeDigest, rounds: 5 });

    expect(a).toBe(b);
  });
});

describe('verifyPin', () => {
  it('accepts the correct PIN', () => {
    const salt = 's1';
    const expectedHash = hashPin({ pin: '4321', salt, digest: fakeDigest, rounds: 5 });

    expect(verifyPin({ pin: '4321', salt, expectedHash, digest: fakeDigest, rounds: 5 })).toBe(true);
  });

  it('rejects the wrong PIN', () => {
    const salt = 's1';
    const expectedHash = hashPin({ pin: '4321', salt, digest: fakeDigest, rounds: 5 });

    expect(verifyPin({ pin: '0000', salt, expectedHash, digest: fakeDigest, rounds: 5 })).toBe(false);
  });

  it('rejects the correct PIN under a different salt', () => {
    const expectedHash = hashPin({ pin: '4321', salt: 's1', digest: fakeDigest, rounds: 5 });

    expect(verifyPin({ pin: '4321', salt: 's2', expectedHash, digest: fakeDigest, rounds: 5 })).toBe(
      false
    );
  });
});
