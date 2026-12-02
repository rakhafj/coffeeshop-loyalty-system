/**
 * Menentukan baris sesi mana yang sudah kedaluwarsa.
 *
 * Murni: menerima baris dan waktu sekarang, mengembalikan nomor baris sheet
 * yang harus dihapus. Nomor baris 1 adalah header, jadi data pertama ada di
 * baris 2.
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
 */
export function summarize({ memberRows, purchaseRows, voucherRows }) {
  const activeMembers = memberRows.filter(
    (row) => String(row.status || '').trim() !== 'terhapus'
  ).length;

  const totalStamp = purchaseRows.reduce(
    (sum, row) => sum + Number(row.jumlah_stamp || 0),
    0
  );

  const vouchersIssued = voucherRows.length;
  const vouchersRedeemed = voucherRows.filter(
    (row) => String(row.status).trim() === 'disahkan'
  ).length;

  return { activeMembers, totalStamp, vouchersIssued, vouchersRedeemed };
}
