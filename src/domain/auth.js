import { hashPin, validatePin, verifyPin } from './credentials.js';
import { normalizePhone } from './phone.js';
import { progressAt, totalStampOf } from './tatido.js';
import { clearFailures, isLocked, recordFailure } from './throttle.js';

export const SESSION_MINUTES = 30;

export const ERRORS = {
  INVALID_PHONE: 'INVALID_PHONE',
  INVALID_PIN: 'INVALID_PIN',
  WRONG_PIN: 'WRONG_PIN',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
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
  failures: 'gagal_pin',
  lockedUntil: 'terkunci_sampai',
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
    const rows = store.readRows('Members');
    const index = rows.findIndex((row) => String(row[COLUMN.phone]).trim() === phone);
    return index === -1 ? null : { row: rows[index], index };
  }

  /** Persist the throttle counters without touching any other column. */
  function saveThrottle(index, state) {
    store.updateRow('Members', index, {
      [COLUMN.failures]: state.failures,
      [COLUMN.lockedUntil]: state.lockedUntil,
    });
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

      const found = findMemberByPhone(normalized.value);

      if (!found) {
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

      if (String(found.row[COLUMN.status]).trim() === 'terhapus') {
        return failure(ERRORS.ACCOUNT_DELETED, 'This account has been deleted');
      }

      // The lock is checked before the PIN is verified, so a locked account
      // cannot be used to probe whether a guess was right.
      const now = clock.now();
      if (isLocked({ lockedUntil: found.row[COLUMN.lockedUntil], nowIso: now })) {
        return failure(ERRORS.ACCOUNT_LOCKED, 'Too many attempts. Try again in a few minutes');
      }

      const matches = verifyPin({
        pin: pinValue,
        salt: String(found.row[COLUMN.pinSalt]),
        expectedHash: String(found.row[COLUMN.pinHash]),
        digest,
      });

      if (!matches) {
        // The message deliberately does not reveal whether the number exists;
        // it is the same for a locked account and a wrong PIN.
        const previous = Number(found.row[COLUMN.failures]) || 0;
        saveThrottle(found.index, recordFailure({ failures: previous, nowIso: now }));
        return failure(ERRORS.WRONG_PIN, 'Wrong PIN');
      }

      const alreadyClean =
        Number(found.row[COLUMN.failures]) === 0 && !found.row[COLUMN.lockedUntil];
      if (!alreadyClean) {
        saveThrottle(found.index, clearFailures());
      }

      return {
        ok: true,
        data: {
          token: issueSession(String(found.row[COLUMN.memberId])),
          profile: memberProfile(found.row),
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
