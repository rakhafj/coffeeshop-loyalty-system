import { describe, expect, it } from 'vitest';

import { createAuthService, GALAT } from '../../src/domain/auth.js';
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

  const waktu = { iso: '2026-01-01T10:00:00.000Z' };
  let seq = 0;

  const auth = createAuthService({
    store,
    clock: { now: () => waktu.iso },
    newId: () => {
      seq += 1;
      return `id-${seq}`;
    },
    digest: fakeDigest,
    hashToken: (token) => fakeDigest(`sesi:${token}`),
  });

  return { store, auth, waktu };
}

const NOMOR = '081234567890';

describe('masuk — pendaftaran', () => {
  it('creates a Member for an unknown number and returns a token', () => {
    const { store, auth } = build();

    const hasil = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });

    expect(hasil.ok).toBe(true);
    expect(hasil.data.token).toBeTruthy();
    expect(hasil.data.profil.nama).toBe('Budi');
    expect(hasil.data.profil.nomorHp).toBe('+6281234567890');
    expect(store.readRows('Members')).toHaveLength(1);
  });

  it('starts a new Member at zero progress', () => {
    const { auth } = build();

    const hasil = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });

    expect(hasil.data.profil.totalStamp).toBe(0);
    expect(hasil.data.profil.progres).toBe(0);
  });

  it('requires a name when registering', () => {
    const { store, auth } = build();

    const hasil = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: '  ' });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.NAMA_WAJIB);
    expect(store.readRows('Members')).toHaveLength(0);
  });

  it('never stores the raw PIN', () => {
    const { store, auth } = build();

    auth.masuk({ nomorHp: NOMOR, pin: '9876', nama: 'Budi' });

    const member = store.readRows('Members')[0];
    expect(member.pin_hash).not.toContain('9876');
    expect(JSON.stringify(member)).not.toContain('9876');
  });

  it('does not create a second Member for the same number in another form', () => {
    const { store, auth } = build();

    auth.masuk({ nomorHp: '081234567890', pin: '1234', nama: 'Budi' });
    auth.masuk({ nomorHp: '+62 812-3456-7890', pin: '1234', nama: 'Budi' });

    expect(store.readRows('Members')).toHaveLength(1);
  });

  it('rejects an invalid number without writing anything', () => {
    const { store, auth } = build();

    const hasil = auth.masuk({ nomorHp: '123', pin: '1234', nama: 'Budi' });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.NOMOR_TIDAK_VALID);
    expect(store.readRows('Members')).toHaveLength(0);
  });

  it('rejects an invalid PIN without writing anything', () => {
    const { store, auth } = build();

    const hasil = auth.masuk({ nomorHp: NOMOR, pin: '12', nama: 'Budi' });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.PIN_TIDAK_VALID);
    expect(store.readRows('Members')).toHaveLength(0);
  });
});

describe('masuk — member yang sudah ada', () => {
  it('signs in with the correct PIN and the same Member', () => {
    const { store, auth } = build();

    const pertama = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    const kedua = auth.masuk({ nomorHp: NOMOR, pin: '1234' });

    expect(kedua.ok).toBe(true);
    expect(kedua.data.profil.memberId).toBe(pertama.data.profil.memberId);
    expect(store.readRows('Members')).toHaveLength(1);
  });

  it('rejects the wrong PIN', () => {
    const { auth } = build();

    auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    const hasil = auth.masuk({ nomorHp: NOMOR, pin: '0000' });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.PIN_SALAH);
  });

  it('does not require a name when signing in again', () => {
    const { auth } = build();

    auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });

    expect(auth.masuk({ nomorHp: NOMOR, pin: '1234' }).ok).toBe(true);
  });

  it('refuses an account that was deleted', () => {
    const { store, auth } = build();

    auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    store.patchRow('Members', 0, { status: 'terhapus' });

    const hasil = auth.masuk({ nomorHp: NOMOR, pin: '1234' });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.AKUN_TERHAPUS);
  });
});

describe('profil', () => {
  it('returns the profile for a live session', () => {
    const { auth } = build();

    const masuk = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    const hasil = auth.profil({ token: masuk.data.token });

    expect(hasil.ok).toBe(true);
    expect(hasil.data.profil.nama).toBe('Budi');
  });

  it('rejects an unknown token', () => {
    const { auth } = build();

    const hasil = auth.profil({ token: 'tidak-ada' });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.SESI_TIDAK_VALID);
  });

  it('rejects an expired session using the injected clock', () => {
    const { auth, waktu } = build();

    const masuk = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    waktu.iso = '2026-01-01T10:29:00.000Z';
    expect(auth.profil({ token: masuk.data.token }).ok).toBe(true);

    waktu.iso = '2026-01-01T10:31:00.000Z';
    const hasil = auth.profil({ token: masuk.data.token });

    expect(hasil.ok).toBe(false);
    expect(hasil.error.code).toBe(GALAT.SESI_TIDAK_VALID);
  });

  it('expires at exactly 30 minutes', () => {
    const { auth, waktu } = build();

    const masuk = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    waktu.iso = '2026-01-01T10:30:00.000Z';

    expect(auth.profil({ token: masuk.data.token }).ok).toBe(false);
  });

  it('shows progress from recorded purchases', () => {
    const { auth, store } = build();

    const masuk = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    store.appendRow('Purchases', {
      pembelian_id: 'p1',
      member_id: masuk.data.profil.memberId,
      jumlah_stamp: 4,
      dicatat_oleh: 'admin@tatido.test',
      dibuat_pada: '2026-01-01T09:00:00.000Z',
    });

    const hasil = auth.profil({ token: masuk.data.token });

    expect(hasil.data.profil.totalStamp).toBe(4);
    expect(hasil.data.profil.progres).toBe(4);
  });

  it('reports progress of 0 again after a full cycle', () => {
    const { auth, store } = build();

    const masuk = auth.masuk({ nomorHp: NOMOR, pin: '1234', nama: 'Budi' });
    store.appendRow('Purchases', {
      pembelian_id: 'p1',
      member_id: masuk.data.profil.memberId,
      jumlah_stamp: 6,
      dicatat_oleh: 'admin@tatido.test',
      dibuat_pada: '2026-01-01T09:00:00.000Z',
    });

    const hasil = auth.profil({ token: masuk.data.token });

    expect(hasil.data.profil.totalStamp).toBe(6);
    expect(hasil.data.profil.progres).toBe(0);
  });
});
