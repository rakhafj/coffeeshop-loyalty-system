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

function headerMatches(expected, actual) {
  return (
    Array.isArray(actual) &&
    actual.length === expected.length &&
    expected.every((column, index) => actual[index] === column)
  );
}

/**
 * Memeriksa keadaan setiap sheet terhadap skema.
 *
 * `missing` berarti sheet belum ada sama sekali dan aman dibuat.
 * `drifted` berarti sheet ada tetapi headernya tidak sesuai — termasuk sheet
 * yang ada tetapi masih kosong. Ini sengaja dipisahkan: sheet yang drifted
 * tidak boleh diperbaiki otomatis, karena menimpa baris pertama akan membuat
 * data di bawahnya kehilangan kolomnya. Pemilik kedai yang memutuskan.
 *
 * `existingSheetNames` membedakan "belum ada" dari "ada tapi kosong". Tanpa
 * daftar itu, sheet kosong akan dianggap belum ada dan tidak pernah
 * dilaporkan sebagai masalah.
 */
export function checkSchema(existingHeaders, existingSheetNames) {
  const known = existingSheetNames ? new Set(existingSheetNames) : null;
  const missing = {};
  const drifted = {};

  for (const name of SHEET_NAMES) {
    const expected = SHEETS[name];
    const header = existingHeaders ? existingHeaders[name] : undefined;
    const exists = known ? known.has(name) : header !== undefined;

    if (!exists) {
      missing[name] = expected;
      continue;
    }

    if (!headerMatches(expected, header)) {
      drifted[name] = { expected, actual: Array.isArray(header) ? header : [] };
    }
  }

  return { missing, drifted };
}

export function missingSheets(existingHeaders, existingSheetNames) {
  return checkSchema(existingHeaders, existingSheetNames).missing;
}

export function describeSkeleton() {
  return {
    app: 'tatido-loyalty',
    cycle: TATIDO,
    sheets: SHEET_NAMES,
  };
}
