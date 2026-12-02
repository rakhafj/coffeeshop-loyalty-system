import { describe, expect, it } from 'vitest';

import { createAuthService, ERRORS } from '../../src/domain/auth.js';
import { SHEETS, SHEET_NAMES } from '../../src/domain/schema.js';
import { createMemoryStore } from '../fakes/memory-store.js';

function fakeDigest(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) % 2147483647;
  }
  return String(h);
}

function build() {
  const store = createMemoryStore();
  for (const name of SHEET_NAMES) store.createSheet(name, SHEETS[name]);

  const clocks = { iso: '2026-01-01T10:00:00.000Z' };
  let seq = 0;

  const auth = createAuthService({
    store,
    clock: { now: () => clocks.iso },
    newId: () => {
      seq += 1;
      return `id-${seq}`;
    },
    digest: fakeDigest,
    hashToken: (token) => fakeDigest(`session:${token}`),
  });

  return { store, auth, clocks };
}

const PHONE = '081234567890';

describe('signIn — registration', () => {
  it('creates a Member for an unknown number and returns a token', () => {
    const { store, auth } = build();

    const result = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });

    expect(result.ok).toBe(true);
    expect(result.data.token).toBeTruthy();
    expect(result.data.profile.name).toBe('Budi');
    expect(result.data.profile.phone).toBe('+6281234567890');
    expect(store.readRows('Members')).toHaveLength(1);
  });

  it('starts a new Member at zero progress', () => {
    const { auth } = build();

    const result = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });

    expect(result.data.profile.totalStamp).toBe(0);
    expect(result.data.profile.progress).toBe(0);
  });

  it('requires a name when registering', () => {
    const { store, auth } = build();

    const result = auth.signIn({ phone: PHONE, pin: '1234', name: '  ' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.NAME_REQUIRED);
    expect(store.readRows('Members')).toHaveLength(0);
  });

  it('never stores the raw PIN', () => {
    const { store, auth } = build();

    auth.signIn({ phone: PHONE, pin: '9876', name: 'Budi' });

    const member = store.readRows('Members')[0];
    expect(member.pin_hash).not.toContain('9876');
    expect(JSON.stringify(member)).not.toContain('9876');
  });

  it('does not create a second Member for the same number in another form', () => {
    const { store, auth } = build();

    auth.signIn({ phone: '081234567890', pin: '1234', name: 'Budi' });
    auth.signIn({ phone: '+62 812-3456-7890', pin: '1234', name: 'Budi' });

    expect(store.readRows('Members')).toHaveLength(1);
  });

  it('rejects an invalid number without writing anything', () => {
    const { store, auth } = build();

    const result = auth.signIn({ phone: '123', pin: '1234', name: 'Budi' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.INVALID_PHONE);
    expect(store.readRows('Members')).toHaveLength(0);
  });

  it('rejects an invalid PIN without writing anything', () => {
    const { store, auth } = build();

    const result = auth.signIn({ phone: PHONE, pin: '12', name: 'Budi' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.INVALID_PIN);
    expect(store.readRows('Members')).toHaveLength(0);
  });
});

describe('signIn — existing member', () => {
  it('signs in with the correct PIN and the same Member', () => {
    const { store, auth } = build();

    const first = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    const second = auth.signIn({ phone: PHONE, pin: '1234' });

    expect(second.ok).toBe(true);
    expect(second.data.profile.memberId).toBe(first.data.profile.memberId);
    expect(store.readRows('Members')).toHaveLength(1);
  });

  it('rejects the wrong PIN', () => {
    const { auth } = build();

    auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    const result = auth.signIn({ phone: PHONE, pin: '0000' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.WRONG_PIN);
  });

  it('does not require a name when signing in again', () => {
    const { auth } = build();

    auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });

    expect(auth.signIn({ phone: PHONE, pin: '1234' }).ok).toBe(true);
  });

  it('refuses an account that was deleted', () => {
    const { store, auth } = build();

    auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    store.patchRow('Members', 0, { status: 'terhapus' });

    const result = auth.signIn({ phone: PHONE, pin: '1234' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.ACCOUNT_DELETED);
  });
});

describe('profile', () => {
  it('returns the profile for a live session', () => {
    const { auth } = build();

    const signIn = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    const result = auth.profile({ token: signIn.data.token });

    expect(result.ok).toBe(true);
    expect(result.data.profile.name).toBe('Budi');
  });

  it('rejects an unknown token', () => {
    const { auth } = build();

    const result = auth.profile({ token: 'tidak-ada' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.INVALID_SESSION);
  });

  it('rejects an expired session using the injected clock', () => {
    const { auth, clocks } = build();

    const signIn = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    clocks.iso = '2026-01-01T10:29:00.000Z';
    expect(auth.profile({ token: signIn.data.token }).ok).toBe(true);

    clocks.iso = '2026-01-01T10:31:00.000Z';
    const result = auth.profile({ token: signIn.data.token });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe(ERRORS.INVALID_SESSION);
  });

  it('expires at exactly 30 minutes', () => {
    const { auth, clocks } = build();

    const signIn = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    clocks.iso = '2026-01-01T10:30:00.000Z';

    expect(auth.profile({ token: signIn.data.token }).ok).toBe(false);
  });

  it('shows progress from recorded purchases', () => {
    const { auth, store } = build();

    const signIn = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    store.appendRow('Purchases', {
      pembelian_id: 'p1',
      member_id: signIn.data.profile.memberId,
      jumlah_stamp: 4,
      dicatat_oleh: 'admin@tatido.test',
      dibuat_pada: '2026-01-01T09:00:00.000Z',
    });

    const result = auth.profile({ token: signIn.data.token });

    expect(result.data.profile.totalStamp).toBe(4);
    expect(result.data.profile.progress).toBe(4);
  });

  it('reports progress of 0 again after a full cycle', () => {
    const { auth, store } = build();

    const signIn = auth.signIn({ phone: PHONE, pin: '1234', name: 'Budi' });
    store.appendRow('Purchases', {
      pembelian_id: 'p1',
      member_id: signIn.data.profile.memberId,
      jumlah_stamp: 6,
      dicatat_oleh: 'admin@tatido.test',
      dibuat_pada: '2026-01-01T09:00:00.000Z',
    });

    const result = auth.profile({ token: signIn.data.token });

    expect(result.data.profile.totalStamp).toBe(6);
    expect(result.data.profile.progress).toBe(0);
  });
});
