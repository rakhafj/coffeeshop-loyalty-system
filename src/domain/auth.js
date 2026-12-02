import { hashPin, validatePin, verifyPin } from './credentials.js';
import { normalizePhone } from './phone.js';
import { progressAt, totalStampOf } from './tatido.js';

export const SESSION_MINUTES = 30;

export const ERRORS = {
  INVALID_PHONE: 'INVALID_PHONE',
  INVALID_PIN: 'INVALID_PIN',
  WRONG_PIN: 'WRONG_PIN',
  ACCOUNT_DELETED: 'ACCOUNT_DELETED',
  NAME_REQUIRED: 'NAME_REQUIRED',
  INVALID_SESSION: 'INVALID_SESSION',
};

/**
 * Sheet column names stay Indonesian on purpose: they are the data already
 * written in the spreadsheet, and renaming them would make every existing
 * sheet look drifted forever (ADR-0012 refuses to repair drift automatically).
 */
const COLUMN = {
  memberId: 'member_id',
  phone: 'nomor_hp',
  name: 'nama',
  pinHash: 'pin_hash',
  pinSalt: 'pin_salt',
  status: 'status',
};

function failure(code, message) {
  return { ok: false, error: { code, message } };
}

function addMinutes(isoNow, minutes) {
  return new Date(Date.parse(isoNow) + minutes * 60 * 1000).toISOString();
}

export function createAuthService({ store, clock, newId, digest, hashToken }) {
  function findMemberByPhone(phone) {
    return (
      store.readRows('Members').find((row) => String(row[COLUMN.phone]).trim() === phone) || null
    );
  }

  function memberProfile(member) {
    const purchases = store
      .readRows('Purchases')
      .filter((row) => String(row.member_id).trim() === String(member[COLUMN.memberId]));
    const total = totalStampOf(purchases);

    return {
      memberId: String(member[COLUMN.memberId]),
      name: String(member[COLUMN.name] || ''),
      phone: String(member[COLUMN.phone]),
      totalStamp: total,
      progress: progressAt(total),
      status: String(member[COLUMN.status] || 'aktif'),
    };
  }

  function issueSession(memberId) {
    const token = newId();
    const createdAt = clock.now();
    store.appendRow('Sessions', {
      token_hash: hashToken(token),
      member_id: memberId,
      kedaluwarsa_pada: addMinutes(createdAt, SESSION_MINUTES),
      dibuat_pada: createdAt,
    });
    return token;
  }

  return {
    /**
     * Sign in or register. An already-registered number never creates a new
     * Member; it only needs the correct PIN.
     */
    signIn({ phone, pin, name }) {
      const normalized = normalizePhone(phone);
      if (!normalized.ok) return failure(ERRORS.INVALID_PHONE, normalized.reason);

      const pinCheck = validatePin(pin);
      if (!pinCheck.ok) return failure(ERRORS.INVALID_PIN, pinCheck.reason);
      const pinValue = pinCheck.value;

      const member = findMemberByPhone(normalized.value);

      if (!member) {
        const cleanName = String(name || '').trim();
        if (!cleanName) {
          return failure(ERRORS.NAME_REQUIRED, 'Name is required to register');
        }

        const salt = newId();
        const memberId = newId();
        store.appendRow('Members', {
          member_id: memberId,
          nomor_hp: normalized.value,
          nama: cleanName,
          pin_hash: hashPin({ pin: pinValue, salt, digest }),
          pin_salt: salt,
          gagal_pin: 0,
          terkunci_sampai: '',
          status: 'aktif',
          dibuat_pada: clock.now(),
          dihapus_pada: '',
        });

        const created = {
          member_id: memberId,
          nomor_hp: normalized.value,
          nama: cleanName,
          status: 'aktif',
        };
        return {
          ok: true,
          data: { token: issueSession(memberId), profile: memberProfile(created) },
        };
      }

      if (String(member[COLUMN.status]).trim() === 'terhapus') {
        return failure(ERRORS.ACCOUNT_DELETED, 'This account has been deleted');
      }

      const matches = verifyPin({
        pin: pinValue,
        salt: String(member[COLUMN.pinSalt]),
        expectedHash: String(member[COLUMN.pinHash]),
        digest,
      });
      if (!matches) return failure(ERRORS.WRONG_PIN, 'Wrong PIN');

      return {
        ok: true,
        data: {
          token: issueSession(String(member[COLUMN.memberId])),
          profile: memberProfile(member),
        },
      };
    },

    /**
     * Load the profile from a token. An expired session yields its own code so
     * the frontend can tell it apart from other failures.
     */
    profile({ token }) {
      const session = store
        .readRows('Sessions')
        .find((row) => String(row.token_hash).trim() === hashToken(String(token || '')));

      if (!session) return failure(ERRORS.INVALID_SESSION, 'Unknown session, please sign in again');

      const expiresAt = Date.parse(session.kedaluwarsa_pada);
      if (Number.isNaN(expiresAt) || expiresAt <= Date.parse(clock.now())) {
        return failure(ERRORS.INVALID_SESSION, 'Session expired, please sign in again');
      }

      const member = store
        .readRows('Members')
        .find((row) => String(row[COLUMN.memberId]).trim() === String(session.member_id).trim());

      if (!member) {
        return failure(ERRORS.INVALID_SESSION, 'Unknown session, please sign in again');
      }
      if (String(member[COLUMN.status]).trim() === 'terhapus') {
        return failure(ERRORS.ACCOUNT_DELETED, 'This account has been deleted');
      }

      return { ok: true, data: { profile: memberProfile(member) } };
    },
  };
}
