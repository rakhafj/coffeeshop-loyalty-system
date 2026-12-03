import { describe, expect, it } from 'vitest';

import { createIdTokenVerifier } from '../../src/adapters/id-token.gas.js';

const CLIENT_ID = '209343341483-abc.apps.googleusercontent.com';

function build(info, { throws = false, now = '2026-01-01T00:00:00.000Z' } = {}) {
  const verifier = createIdTokenVerifier({
    clientId: CLIENT_ID,
    fetchTokenInfo: () => {
      if (throws) throw new Error('network down');
      return info;
    },
    now: () => Date.parse(now),
  });
  return verifier;
}

function validClaims(overrides = {}) {
  return {
    aud: CLIENT_ID,
    iss: 'https://accounts.google.com',
    exp: String(Math.floor(Date.parse('2026-01-01T01:00:00.000Z') / 1000)),
    email: 'Owner@Tatido.Test',
    email_verified: 'true',
    ...overrides,
  };
}

describe('id token verifier', () => {
  it('accepts a valid token and lowercases the email', () => {
    const result = build(validClaims()).verify('token');

    expect(result.ok).toBe(true);
    expect(result.email).toBe('owner@tatido.test');
  });

  it('rejects a token minted for another application', () => {
    const result = build(validClaims({ aud: 'someone-else' })).verify('token');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_TOKEN');
    expect(result.message).toContain('audience');
  });

  it('rejects a missing client id, so a blank config cannot accept every token', () => {
    const verifier = createIdTokenVerifier({
      clientId: undefined,
      fetchTokenInfo: () => validClaims(),
      now: () => Date.parse('2026-01-01T00:00:00.000Z'),
    });

    expect(verifier.verify('token').ok).toBe(false);
  });

  it('rejects an expired token', () => {
    const result = build(validClaims(), { now: '2026-01-01T02:00:00.000Z' }).verify('token');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('EXPIRED_TOKEN');
  });

  it('rejects an unexpected issuer', () => {
    const result = build(validClaims({ iss: 'https://evil.test' })).verify('token');

    expect(result.ok).toBe(false);
    expect(result.message).toContain('issuer');
  });

  it('rejects an unverified email', () => {
    const result = build(validClaims({ email_verified: 'false' })).verify('token');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('EMAIL_UNVERIFIED');
  });

  it('rejects a token with no email', () => {
    const result = build(validClaims({ email: '' })).verify('token');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('NO_EMAIL');
  });

  it('turns Google\u2019s error body into a rejection, not a crash', () => {
    const result = build({ error: 'invalid_token' }).verify('token');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_TOKEN');
  });

  it('reports a network failure as its own code rather than throwing', () => {
    const result = build(null, { throws: true }).verify('token');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('TOKENINFO_FAILED');
  });

  it('rejects an empty or non-string token without calling Google', () => {
    let called = false;
    const verifier = createIdTokenVerifier({
      clientId: CLIENT_ID,
      fetchTokenInfo: () => {
        called = true;
        return validClaims();
      },
      now: () => Date.parse('2026-01-01T00:00:00.000Z'),
    });

    expect(verifier.verify('').ok).toBe(false);
    expect(verifier.verify(undefined).ok).toBe(false);
    expect(called).toBe(false);
  });
});
