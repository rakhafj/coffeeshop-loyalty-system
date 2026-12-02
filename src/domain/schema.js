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
 * Check each sheet against the schema.
 *
 * `missing` means the sheet does not exist at all and is safe to create.
 * `drifted` means the sheet exists but its header does not match — including a
 * sheet that exists but is still empty. These are kept apart on purpose: a
 * drifted sheet must never be repaired automatically, because overwriting row
 * 1 orphans the data below it. The shop owner decides how to fix it.
 *
 * `existingSheetNames` separates "does not exist" from "exists but is empty".
 * Without that list, an empty sheet would look absent and never be reported.
 *
 * Column names stay Indonesian because they are the data already in the sheet
 * (see ADR-0012); only the surrounding code is in English.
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
