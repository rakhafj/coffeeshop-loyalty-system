import { totalStampOf } from './tatido.js';

/**
 * Decide which session rows have expired.
 *
 * Pure: takes the rows and the current time, returns the sheet row numbers to
 * delete. Row 1 is the header, so the first data row is 2. Rows whose expiry
 * cannot be parsed are included: a session with no valid lifetime cannot be
 * trusted.
 */
export function expiredSessionRows(sessionRows, nowIso) {
  const now = Date.parse(nowIso);
  if (Number.isNaN(now)) {
    throw new Error('nowIso is not a valid time');
  }

  const rowsToDelete = [];
  sessionRows.forEach((row, index) => {
    const expiresAt = Date.parse(row.kedaluwarsa_pada);
    if (Number.isNaN(expiresAt) || expiresAt <= now) {
      rowsToDelete.push(index + 2);
    }
  });

  return rowsToDelete;
}

/**
 * Summarise the programme for the shop owner.
 *
 * Total stamp goes through totalStampOf so the aggregation stays one source
 * with the member side (ADR-0006).
 */
export function summarize({ memberRows, purchaseRows, voucherRows }) {
  const activeMembers = memberRows.filter(
    (row) => String(row.status || '').trim() !== 'terhapus'
  ).length;

  const vouchersIssued = voucherRows.length;
  const vouchersRedeemed = voucherRows.filter(
    (row) => String(row.status).trim() === 'disahkan'
  ).length;

  return {
    activeMembers,
    totalStamp: totalStampOf(purchaseRows),
    vouchersIssued,
    vouchersRedeemed,
  };
}
