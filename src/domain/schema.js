import { TATIDO } from './tatido.js';

export const SHEETS = {
  Members: [
    'member_id',
    'nomor_hp',
    'nama',
    'pin_hash',
    'pin_salt',
    'gagal_pin',
    'terkunci_sampai',
    'status',
    'dibuat_pada',
    'dihapus_pada',
  ],
  Purchases: [
    'pembelian_id',
    'member_id',
    'jumlah_stamp',
    'dicatat_oleh',
    'dibuat_pada',
  ],
  Vouchers: [
    'voucher_id',
    'kode',
    'member_id',
    'status',
    'diterbitkan_pada',
    'disahkan_pada',
    'disahkan_oleh',
  ],
  Admins: ['email', 'nama', 'aktif'],
  Sessions: ['token_hash', 'member_id', 'kedaluwarsa_pada', 'dibuat_pada'],
};

export const SHEET_NAMES = Object.keys(SHEETS);

export function missingSheets(existingHeaders) {
  const missing = {};
  for (const name of SHEET_NAMES) {
    const header = existingHeaders[name];
    const expected = SHEETS[name];
    const matches =
      Array.isArray(header) &&
      header.length === expected.length &&
      expected.every((column, index) => header[index] === column);
    if (!matches) {
      missing[name] = expected;
    }
  }
  return missing;
}

export function describeSkeleton() {
  return {
    app: 'tatido-loyalty',
    cycle: TATIDO,
    sheets: SHEET_NAMES,
  };
}
