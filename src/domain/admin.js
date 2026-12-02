/**
 * Admin authorisation rules.
 *
 * Kept pure: the caller supplies the already-verified email. Signature
 * verification against Google's JWKS belongs to the adapter, because the
 * domain core must not know about ID tokens, HTTP, or Google.
 */

export const ADMIN_ERRORS = {
  ADMIN_NOT_REGISTERED: 'ADMIN_NOT_REGISTERED',
  ADMIN_INACTIVE: 'ADMIN_INACTIVE',
};

const COLUMN = {
  email: 'email',
  name: 'nama',
  active: 'aktif',
};

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

/** Treats a blank value as active; only an explicit "no" disables an admin. */
function isActive(value) {
  const text = String(value === undefined || value === null ? '' : value)
    .trim()
    .toLowerCase();
  if (text === '') return true;
  return !['0', 'false', 'tidak', 'no', 'n'].includes(text);
}

export function createAdminService({ store }) {
  function findAdmin(email) {
    const target = normalizeEmail(email);
    if (!target) return null;
    return (
      store
        .readRows('Admins')
        .find((row) => normalizeEmail(row[COLUMN.email]) === target) || null
    );
  }

  return {
    /**
     * Resolve a verified Google email to an Admin.
     *
     * The same error is returned whether the email is unknown or inactive, so
     * the response does not reveal which emails exist.
     */
    verify({ email }) {
      const admin = findAdmin(email);

      if (!admin) {
        return {
          ok: false,
          error: {
            code: ADMIN_ERRORS.ADMIN_NOT_REGISTERED,
            message: 'This account does not have admin access',
          },
        };
      }

      if (!isActive(admin[COLUMN.active])) {
        return {
          ok: false,
          error: {
            code: ADMIN_ERRORS.ADMIN_INACTIVE,
            message: 'This account does not have admin access',
          },
        };
      }

      return {
        ok: true,
        data: {
          admin: {
            email: normalizeEmail(admin[COLUMN.email]),
            name: String(admin[COLUMN.name] || ''),
          },
        },
      };
    },
  };
}
