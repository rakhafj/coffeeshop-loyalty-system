import { describe, expect, it } from 'vitest';

import {
  lettersAt,
  progressAt,
  rewardsEarnedAt,
  rewardBalanceAt,
  stampedPurchases,
  totalStampOf,
  unreadableStampRows,
} from '../../src/domain/tatido.js';

describe('lettersAt', () => {
  it('walks the TATIDO letters in order from T', () => {
    expect(lettersAt(0, 6)).toEqual(['T', 'A', 'T', 'I', 'D', 'O']);
  });

  it('starts the second cycle at T again', () => {
    expect(lettersAt(6, 1)).toEqual(['T']);
    expect(lettersAt(7, 2)).toEqual(['A', 'T']);
  });

  it('crosses a cycle boundary inside one span', () => {
    expect(lettersAt(4, 3)).toEqual(['D', 'O', 'T']);
  });

  it('returns nothing for a zero-length span', () => {
    expect(lettersAt(3, 0)).toEqual([]);
  });

  it('rejects a negative or fractional count', () => {
    expect(() => lettersAt(0, -1)).toThrow();
    expect(() => lettersAt(0, 1.5)).toThrow();
  });

  it('rejects a negative or fractional start', () => {
    expect(() => lettersAt(-1, 1)).toThrow();
    expect(() => lettersAt(0.5, 1)).toThrow();
  });
});

describe('progressAt', () => {
  it('is the position inside the current cycle', () => {
    expect(progressAt(0)).toBe(0);
    expect(progressAt(5)).toBe(5);
    expect(progressAt(6)).toBe(0);
    expect(progressAt(7)).toBe(1);
  });
});

describe('rewardsEarnedAt', () => {
  it('earns one reward per completed cycle', () => {
    expect(rewardsEarnedAt(0)).toBe(0);
    expect(rewardsEarnedAt(5)).toBe(0);
    expect(rewardsEarnedAt(6)).toBe(1);
    expect(rewardsEarnedAt(13)).toBe(2);
  });
});

describe('rewardBalanceAt', () => {
  it('subtracts vouchers that were issued and not cancelled', () => {
    expect(rewardBalanceAt(12, 0)).toBe(2);
    expect(rewardBalanceAt(12, 2)).toBe(0);
  });

  it('can go negative when more vouchers exist than completed cycles', () => {
    expect(rewardBalanceAt(6, 2)).toBe(-1);
  });
});

describe('stampedPurchases', () => {
  it('assigns consecutive letters across purchases, crossing cycles', () => {
    const purchases = [
      { pembelian_id: 'p1', jumlah_stamp: 4 },
      { pembelian_id: 'p2', jumlah_stamp: 3 },
      { pembelian_id: 'p3', jumlah_stamp: 1 },
    ];

    expect(stampedPurchases(purchases).map((p) => p.letters)).toEqual([
      ['T', 'A', 'T', 'I'],
      ['D', 'O', 'T'],
      ['A'],
    ]);
  });

  it('accepts sheet rows as they come, with jumlah_stamp as a string', () => {
    const rows = [{ pembelian_id: 'p1', jumlah_stamp: '2' }];

    expect(stampedPurchases(rows)[0].letters).toEqual(['T', 'A']);
  });

  it('keeps a purchase letter assignment stable on repeated calls', () => {
    const purchases = [{ pembelian_id: 'p1', jumlah_stamp: 2 }];

    expect(stampedPurchases(purchases)).toEqual(stampedPurchases(purchases));
  });
});

describe('totalStampOf', () => {
  it('sums stamp counts rather than counting rows', () => {
    expect(totalStampOf([{ jumlah_stamp: 3 }, { jumlah_stamp: '2' }])).toBe(5);
  });

  it('is zero for a member with no purchases', () => {
    expect(totalStampOf([])).toBe(0);
  });

  it('skips a corrupted cell instead of returning NaN', () => {
    // An owner typing "3 pcs" into the sheet must not brick the member's login.
    expect(totalStampOf([{ jumlah_stamp: 3 }, { jumlah_stamp: '3 pcs' }])).toBe(3);
    expect(Number.isNaN(totalStampOf([{ jumlah_stamp: 'abc' }]))).toBe(false);
  });

  it('treats an empty cell as zero', () => {
    expect(totalStampOf([{ jumlah_stamp: '' }])).toBe(0);
  });

  it('reports which rows could not be read', () => {
    expect(unreadableStampRows([{ jumlah_stamp: 2 }, { jumlah_stamp: 'x' }])).toBe(1);
  });
});
