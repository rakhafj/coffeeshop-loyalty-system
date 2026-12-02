export const TATIDO = 'TATIDO';
export const CYCLE_LENGTH = TATIDO.length;

export function lettersAt(startIndex, count) {
  if (!Number.isInteger(startIndex) || startIndex < 0) {
    throw new Error('startIndex must be a non-negative integer');
  }
  if (!Number.isInteger(count) || count < 0) {
    throw new Error('count must be a non-negative integer');
  }

  const letters = [];
  for (let offset = 0; offset < count; offset += 1) {
    const position = startIndex + offset;
    letters.push(TATIDO[position % CYCLE_LENGTH]);
  }
  return letters;
}

export function progressAt(totalStamp) {
  if (!Number.isInteger(totalStamp) || totalStamp < 0) {
    throw new Error('totalStamp must be a non-negative integer');
  }
  return totalStamp % CYCLE_LENGTH;
}

export function rewardsEarnedAt(totalStamp) {
  if (!Number.isInteger(totalStamp) || totalStamp < 0) {
    throw new Error('totalStamp must be a non-negative integer');
  }
  return Math.floor(totalStamp / CYCLE_LENGTH);
}

export function rewardBalanceAt(totalStamp, vouchersNotCancelled) {
  if (!Number.isInteger(vouchersNotCancelled) || vouchersNotCancelled < 0) {
    throw new Error('vouchersNotCancelled must be a non-negative integer');
  }
  return rewardsEarnedAt(totalStamp) - vouchersNotCancelled;
}

export function totalStampOf(purchases) {
  return purchases.reduce((sum, purchase) => sum + Number(purchase.jumlah_stamp), 0);
}

/**
 * Attach TATIDO letters to each Pembelian, in order.
 *
 * Takes sheet rows as they are, so callers do not have to translate column
 * names. Letters are never stored: they are derived at read time (ADR-0009).
 */
export function stampedPurchases(purchases) {
  let cursor = 0;
  return purchases.map((purchase) => {
    const amount = Number(purchase.jumlah_stamp);
    const letters = lettersAt(cursor, amount);
    cursor += amount;
    return { ...purchase, letters };
  });
}
