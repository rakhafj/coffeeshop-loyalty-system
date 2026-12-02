import { totalStampOf } from './tatido.js';

/**
 * Menentukan baris sesi mana yang sudah kedaluwarsa.
 *
 * Murni: menerima baris dan waktu sekarang, mengembalikan nomor baris sheet
 * yang harus dihapus. Nomor baris 1 adalah header, jadi data pertama ada di
 * baris 2. Baris dengan waktu kedaluwarsa yang tidak bisa dibaca ikut
 * dihapus: sesi tanpa masa berlaku yang sah tidak bisa dipercaya.
 */
export function expiredSessionRows(sessionRows, nowIso) {
  const now = Date.parse(nowIso);
  if (Number.isNaN(now)) {
    throw new Error('nowIso bukan waktu yang valid');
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
 * Meringkas keadaan program untuk ditampilkan kepada pemilik kedai.
 *
 * Total stamp memakai totalStampOf supaya agregasinya tetap satu sumber
 * dengan sisi member (ADR-0006).
 */
export function summarize({ memberRows, purchaseRows, voucherRows }) {
  const activeMembers = memberRows.filter(
    (row) => String(row.status || '').trim() !== 'terhapus'
  ).length;

  const vouchersIssued = voucherRows.length;
  const vouchersDisahkan = voucherRows.filter(
    (row) => String(row.status).trim() === 'disahkan'
  ).length;

  return {
    activeMembers,
    totalStamp: totalStampOf(purchaseRows),
    vouchersIssued,
    vouchersDisahkan,
  };
}
