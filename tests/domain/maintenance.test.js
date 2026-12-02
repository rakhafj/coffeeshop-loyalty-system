import { describe, expect, it } from 'vitest';

import { expiredSessionRows, summarize } from '../../src/domain/maintenance.js';
import { totalStampOf } from '../../src/domain/tatido.js';

describe('expiredSessionRows', () => {
  const now = '2026-01-01T12:00:00.000Z';

  it('returns sheet row numbers for expired sessions', () => {
    const rows = [
      { token_hash: 'a', kedaluwarsa_pada: '2026-01-01T11:00:00.000Z' },
      { token_hash: 'b', kedaluwarsa_pada: '2026-01-01T13:00:00.000Z' },
    ];

    expect(expiredSessionRows(rows, now)).toEqual([2]);
  });

  it('keeps the live sessions untouched', () => {
    const rows = [
      { token_hash: 'a', kedaluwarsa_pada: '2026-01-01T13:00:00.000Z' },
      { token_hash: 'b', kedaluwarsa_pada: '2026-01-01T14:00:00.000Z' },
    ];

    expect(expiredSessionRows(rows, now)).toEqual([]);
  });

  it('treats a session expiring exactly now as expired', () => {
    const rows = [{ token_hash: 'a', kedaluwarsa_pada: now }];

    expect(expiredSessionRows(rows, now)).toEqual([2]);
  });

  it('treats an unparseable expiry as expired rather than keeping a bad row', () => {
    const rows = [{ token_hash: 'a', kedaluwarsa_pada: 'bukan tanggal' }];

    expect(expiredSessionRows(rows, now)).toEqual([2]);
  });

  it('numbers rows from 2, because row 1 is the header', () => {
    const rows = [
      { kedaluwarsa_pada: '2026-01-01T13:00:00.000Z' },
      { kedaluwarsa_pada: '2026-01-01T13:00:00.000Z' },
      { kedaluwarsa_pada: '2026-01-01T11:00:00.000Z' },
    ];

    expect(expiredSessionRows(rows, now)).toEqual([4]);
  });

  it('rejects an invalid now', () => {
    expect(() => expiredSessionRows([], 'bukan tanggal')).toThrow();
  });
});

describe('summarize', () => {
  it('counts only active members', () => {
    const summary = summarize({
      memberRows: [
        { status: 'aktif' },
        { status: 'terhapus' },
        { status: 'aktif' },
      ],
      purchaseRows: [],
      voucherRows: [],
    });

    expect(summary.activeMembers).toBe(2);
  });

  it('sums stamps rather than counting purchases', () => {
    const summary = summarize({
      memberRows: [],
      purchaseRows: [{ jumlah_stamp: 3 }, { jumlah_stamp: '2' }],
      voucherRows: [],
    });

    expect(summary.totalStamp).toBe(5);
  });

  it('counts issued and redeemed vouchers separately', () => {
    const summary = summarize({
      memberRows: [],
      purchaseRows: [],
      voucherRows: [
        { status: 'terbit' },
        { status: 'disahkan' },
        { status: 'disahkan' },
      ],
    });

    expect(summary.vouchersIssued).toBe(3);
    expect(summary.vouchersRedeemed).toBe(2);
  });

  it('tolerates an empty spreadsheet', () => {
    const summary = summarize({ memberRows: [], purchaseRows: [], voucherRows: [] });

    expect(summary).toEqual({
      activeMembers: 0,
      totalStamp: 0,
      vouchersIssued: 0,
      vouchersRedeemed: 0,
    });
  });
});
