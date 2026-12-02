import { describe, expect, it } from 'vitest';

import { createPurchaseService, parseStampAmount } from '../../src/domain/purchase.js';
import { normalizePhone } from '../../src/domain/phone.js';
import { SHEETS, SHEET_NAMES } from '../../src/domain/schema.js';
import { createMemoryStore } from '../fakes/memory-store.js';

function build() {
  const store = createMemoryStore();
  for (const name of SHEET_NAMES) store.createSheet(name, SHEETS[name]);
  let seq = 0;

  const service = createPurchaseService({
    store,
    clock: { now: () => '2026-01-01T10:00:00.000Z' },
    newId: () => {
      seq += 1;
      return `id-${seq}`;
    },
    normalizePhone,
  });

  const addMember = (phone, name) => {
    store.appendRow('Members', {
      member_id: `m-${name}`,
      nomor_hp: phone,
      nama: name,
      pin_hash: 'h',
      pin_salt: 's',
      gagal_pin: 0,
      terkunci_sampai: '',
      status: 'aktif',
      dibuat_pada: '2026-01-01T09:00:00.000Z',
      dihapus_pada: '',
    });
    return `m-${name}`;
  };

  return { store, service, addMember };
}

describe('parseStampAmount', () => {
  it('accepts whole numbers from 1 to 10', () => {
    expect(parseStampAmount(1)).toBe(1);
    expect(parseStampAmount(10)).toBe(10);
    expect(parseStampAmount('5')).toBe(5);
  });

  it('rejects 0, 11, fractions, and text', () => {
    expect(parseStampAmount(0)).toBeNull();
    expect(parseStampAmount(11)).toBeNull();
    expect(parseStampAmount(2.5)).toBeNull();
    expect(parseStampAmount('2.5')).toBeNull();
    expect(parseStampAmount('banyak')).toBeNull();
    expect(parseStampAmount('')).toBeNull();
    expect(parseStampAmount(undefined)).toBeNull();
    expect(parseStampAmount(-3)).toBeNull();
  });
});

describe('findMemberByPhone', () => {
  it('finds a member however the number is typed', () => {
    const { service, addMember } = build();
    addMember('+6281234567890', 'Budi');

    const result = service.findMemberByPhone({ phone: '0812-3456-7890' });

    expect(result.ok).toBe(true);
    expect(result.data.member.name).toBe('Budi');
  });

  it('reports a missing member clearly', () => {
    const { service } = build();

    const result = service.findMemberByPhone({ phone: '081200000000' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('MEMBER_NOT_FOUND');
  });

  it('refuses a deleted member', () => {
    const { service, store, addMember } = build();
    addMember('+6281234567890', 'Budi');
    store.updateRow('Members', 0, { status: 'terhapus' });

    expect(service.findMemberByPhone({ phone: '081234567890' }).error.code).toBe('MEMBER_DELETED');
  });
});

describe('record', () => {
  it('adds the stamps and returns the letters produced', () => {
    const { service, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');

    const result = service.record({ memberId: id, amount: 3, recordedBy: 'admin@tatido.test' });

    expect(result.ok).toBe(true);
    expect(result.data.letters).toEqual(['T', 'A', 'T']);
    expect(result.data.totalStamp).toBe(3);
    expect(result.data.progress).toBe(3);
  });

  it('crosses the cycle boundary inside one purchase', () => {
    const { service, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');
    service.record({ memberId: id, amount: 4, recordedBy: 'a@b' });

    // Progress was already D; three more stamps give D, O, then T again.
    const result = service.record({ memberId: id, amount: 3, recordedBy: 'a@b' });

    expect(result.data.letters).toEqual(['D', 'O', 'T']);
    expect(result.data.totalStamp).toBe(7);
    expect(result.data.progress).toBe(1);
  });

  it('rejects an amount outside 1 to 10 and writes nothing', () => {
    const { service, store, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');

    expect(service.record({ memberId: id, amount: 0, recordedBy: 'a@b' }).ok).toBe(false);
    expect(service.record({ memberId: id, amount: 11, recordedBy: 'a@b' }).ok).toBe(false);
    expect(store.readRows('Purchases')).toHaveLength(0);
  });

  it('writes each purchase once, with no update path', () => {
    const { service, store, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');

    service.record({ memberId: id, amount: 2, recordedBy: 'a@b' });

    const rows = store.readRows('Purchases');
    expect(rows).toHaveLength(1);
    expect(rows[0].jumlah_stamp).toBe(2);
    expect(rows[0].dicatat_oleh).toBe('a@b');
  });

  it('counts stamps by sum, not by number of rows', () => {
    const { service, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');

    service.record({ memberId: id, amount: 5, recordedBy: 'a@b' });
    service.record({ memberId: id, amount: 5, recordedBy: 'a@b' });
    const result = service.record({ memberId: id, amount: 2, recordedBy: 'a@b' });

    expect(result.data.totalStamp).toBe(12);
    expect(result.data.progress).toBe(0);
  });

  it('records the admin who wrote it', () => {
    const { service, store, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');

    service.record({ memberId: id, amount: 1, recordedBy: 'owner@tatido.test' });

    expect(store.readRows('Purchases')[0].dicatat_oleh).toBe('owner@tatido.test');
  });

  it('refuses an unknown member', () => {
    const { service } = build();

    expect(service.record({ memberId: 'tidak-ada', amount: 1, recordedBy: 'a@b' }).ok).toBe(false);
  });

  it('refuses a deleted member', () => {
    const { service, store, addMember } = build();
    const id = addMember('+6281234567890', 'Budi');
    store.updateRow('Members', 0, { status: 'terhapus' });

    expect(service.record({ memberId: id, amount: 1, recordedBy: 'a@b' }).error.code).toBe(
      'MEMBER_DELETED'
    );
  });

  it('does not touch another member\u2019s purchases', () => {
    const { service, addMember } = build();
    const budi = addMember('+6281234567890', 'Budi');
    const ani = addMember('+6281299998888', 'Ani');

    service.record({ memberId: budi, amount: 4, recordedBy: 'a@b' });
    const result = service.record({ memberId: ani, amount: 2, recordedBy: 'a@b' });

    expect(result.data.totalStamp).toBe(2);
    expect(result.data.letters).toEqual(['T', 'A']);
  });
});
