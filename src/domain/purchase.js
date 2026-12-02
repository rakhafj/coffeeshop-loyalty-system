import { progressAt, totalStampOf } from './tatido.js';

export const PURCHASE_ERRORS = {
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  MEMBER_NOT_FOUND: 'MEMBER_NOT_FOUND',
  MEMBER_DELETED: 'MEMBER_DELETED',
};

export const MIN_STAMPS = 1;
export const MAX_STAMPS = 10;

const COLUMN = {
  purchaseId: 'pembelian_id',
  memberId: 'member_id',
  amount: 'jumlah_stamp',
  recordedBy: 'dicatat_oleh',
  createdAt: 'dibuat_pada',
  phone: 'nomor_hp',
  name: 'nama',
  status: 'status',
};

function failure(code, message) {
  return { ok: false, error: { code, message } };
}

/**
 * Validate a stamp amount that may arrive as a string from a form.
 *
 * Rejects 0, 11, fractions, and text. The bound is enforced here as well as in
 * the UI because the UI is not a security boundary.
 */
export function parseStampAmount(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= MIN_STAMPS && value <= MAX_STAMPS ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return parsed >= MIN_STAMPS && parsed <= MAX_STAMPS ? parsed : null;
  }
  return null;
}

/** Search Members by phone, matching however the Admin typed the number. */
export function findMember(rows, phone) {
  const target = String(phone || '').trim();
  if (!target) return null;
  return rows.find((row) => String(row[COLUMN.phone]).trim() === target) || null;
}

export function createPurchaseService({ store, clock, newId, normalizePhone }) {
  function memberSummary(row) {
    const purchases = store
      .readRows('Purchases')
      .filter((r) => String(r[COLUMN.memberId]).trim() === String(row[COLUMN.memberId]));
    const total = totalStampOf(purchases);

    return {
      memberId: String(row[COLUMN.memberId]),
      name: String(row[COLUMN.name] || ''),
      phone: String(row[COLUMN.phone]),
      totalStamp: total,
      progress: progressAt(total),
    };
  }

  return {
    /** Look up a Member so the Admin can confirm before recording. */
    findMemberByPhone({ phone }) {
      const normalized = normalizePhone(phone);
      if (!normalized.ok) return failure('INVALID_PHONE', normalized.reason);

      const row = findMember(store.readRows('Members'), normalized.value);
      if (!row) return failure(PURCHASE_ERRORS.MEMBER_NOT_FOUND, 'No Member with that phone number');
      if (String(row[COLUMN.status]).trim() === 'terhapus') {
        return failure(PURCHASE_ERRORS.MEMBER_DELETED, 'That Member has been deleted');
      }

      return { ok: true, data: { member: memberSummary(row) } };
    },

    /**
     * Record one purchase and return the letters it produced.
     *
     * Letters come from the totals on both sides of the write, so a purchase of
     * three stamps starting at D reports D, O, T — crossing the cycle boundary
     * without the caller having to know about it.
     */
    record({ memberId, amount, recordedBy }) {
      const parsedAmount = parseStampAmount(amount);
      if (parsedAmount === null) {
        return failure(
          PURCHASE_ERRORS.INVALID_AMOUNT,
          'Stamp amount must be a whole number from ' + MIN_STAMPS + ' to ' + MAX_STAMPS
        );
      }

      const members = store.readRows('Members');
      const row = members.find((m) => String(m[COLUMN.memberId]).trim() === String(memberId));
      if (!row) return failure(PURCHASE_ERRORS.MEMBER_NOT_FOUND, 'No Member with that id');
      if (String(row[COLUMN.status]).trim() === 'terhapus') {
        return failure(PURCHASE_ERRORS.MEMBER_DELETED, 'That Member has been deleted');
      }

      const id = String(row[COLUMN.memberId]).trim();
      const before = totalStampOf(
        store.readRows('Purchases').filter((p) => String(p[COLUMN.memberId]).trim() === id)
      );

      store.appendRow('Purchases', {
        [COLUMN.purchaseId]: newId(),
        [COLUMN.memberId]: id,
        [COLUMN.amount]: parsedAmount,
        [COLUMN.recordedBy]: String(recordedBy || ''),
        [COLUMN.createdAt]: clock.now(),
      });

      const after = before + parsedAmount;
      const letters = [];
      for (let position = before; position < after; position += 1) {
        letters.push('TATIDO'[position % 6]);
      }

      return {
        ok: true,
        data: {
          member: memberSummary(row),
          letters,
          totalStamp: after,
          progress: progressAt(after),
        },
      };
    },
  };
}
