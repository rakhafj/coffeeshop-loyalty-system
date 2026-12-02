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

/**
 * Parse a stamp count that came from a spreadsheet cell.
 *
 * Cells come back as numbers, numeric strings, or garbage the owner typed by
 * hand. A single corrupted cell must not make the member unable to sign in, so
 * unusable values are skipped and reported to the caller instead of throwing.
 */
export function parseStampCount(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return 0;
    const parsed = Number(trimmed);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
  }
  return null;
}

export function totalStampOf(purchases) {
  return purchases.reduce((sum, purchase) => {
    const count = parseStampCount(purchase.jumlah_stamp);
    return count === null ? sum : sum + count;
  }, 0);
}

/**
 * Count rows whose stamp value could not be read.
 *
 * Exposed so the UI can warn the owner that some rows were skipped instead of
 * silently showing a smaller total.
 */
export function unreadableStampRows(purchases) {
  return purchases.filter((purchase) => parseStampCount(purchase.jumlah_stamp) === null).length;
}

/**
 * Attach TATIDO letters to each Pembelian, in order.
 *
 * Takes sheet rows as they are, so callers do not have to translate column
 * names. Letters are never stored: they are derived at read time (ADR-0009).
 * Rows with an unreadable count contribute no letters rather than aborting the
 * whole history.
 */
export function stampedPurchases(purchases) {
  let cursor = 0;
  return purchases.map((purchase) => {
    const amount = parseStampCount(purchase.jumlah_stamp);
    const count = amount === null ? 0 : amount;
    const letters = lettersAt(cursor, count);
    cursor += count;
    return { ...purchase, letters };
  });
}
