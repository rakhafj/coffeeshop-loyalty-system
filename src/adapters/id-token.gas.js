/**
 * Google ID token verification.
 *
 * Lives in the adapter layer: the domain core only ever sees a verified email
 * (ADR-0002). Verification checks three things, and all three matter:
 *
 *  1. the signature matches a key published by Google for the token's `kid`
 *  2. `aud` equals our own OAuth client ID, so a token minted for another app
 *     cannot be replayed here
 *  3. `exp` is still in the future, so a stolen token cannot be used forever
 *
 * Skipping any one of them makes the whole check decorative.
 */

var GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
var VALID_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

function base64UrlDecode(input) {
  var padded = String(input).replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4 !== 0) padded += '=';
  return Utilities.base64Decode(padded);
}

function decodeJsonSegment(segment) {
  return JSON.parse(Utilities.newBlob(base64UrlDecode(segment)).getDataAsString());
}

/**
 * @param {object} options
 *   token       raw ID token from Google Identity Services
 *   clientId    expected `aud`
 *   fetchCerts  () => { keys: [...] }   injected so tests need no network
 *   now         () => epoch millis
 */
export function createIdTokenVerifier(options) {
  var clientId = options.clientId;
  var fetchCerts = options.fetchCerts;
  var now = options.now || function () {
    return Date.now();
  };

  function toUnsigned(bytes) {
    return bytes.map(function (b) {
      return b < 0 ? b + 256 : b;
    });
  }

  /** Compares the signature Google published with the one we computed. */
  function signatureMatches(computed, presented) {
    var a = toUnsigned(computed);
    var b = toUnsigned(presented);
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  return {
    verify: function (token) {
      if (!token || typeof token !== 'string') {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Missing ID token' };
      }

      var parts = token.split('.');
      if (parts.length !== 3) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Malformed ID token' };
      }

      var header;
      var payload;
      try {
        header = decodeJsonSegment(parts[0]);
        payload = decodeJsonSegment(parts[1]);
      } catch (error) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Malformed ID token' };
      }

      if (!payload.aud || payload.aud !== clientId) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Token audience mismatch' };
      }

      if (VALID_ISSUERS.indexOf(payload.iss) === -1) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Token issuer mismatch' };
      }

      var expiresAt = Number(payload.exp) * 1000;
      if (!expiresAt || expiresAt <= now()) {
        return { ok: false, code: 'EXPIRED_TOKEN', message: 'ID token has expired' };
      }

      var certs;
      try {
        certs = fetchCerts();
      } catch (error) {
        return { ok: false, code: 'CERT_FETCH_FAILED', message: 'Could not fetch Google keys' };
      }

      var jwks = (certs && certs.keys) || [];
      var key = null;
      for (var i = 0; i < jwks.length; i += 1) {
        if (jwks[i].kid === header.kid) {
          key = jwks[i];
          break;
        }
      }
      if (!key) {
        return { ok: false, code: 'UNKNOWN_KEY', message: 'Token signed by an unknown key' };
      }

      var pem =
        '-----BEGIN CERTIFICATE-----\n' +
        key.x5c[0].replace(/(.{64})/g, '$1\n').replace(/\n$/, '') +
        '\n-----END CERTIFICATE-----';

      var signature = base64UrlDecode(parts[2]);
      var computed = Utilities.computeRsaSha256Signature(parts[0] + '.' + parts[1], pem);
      if (computed === null || !signatureMatches(computed, signature)) {
        return { ok: false, code: 'BAD_SIGNATURE', message: 'Token signature is invalid' };
      }

      if (!payload.email) {
        return { ok: false, code: 'NO_EMAIL', message: 'Token carries no email' };
      }
      if (payload.email_verified === false || payload.email_verified === 'false') {
        return { ok: false, code: 'EMAIL_UNVERIFIED', message: 'Token email is not verified' };
      }

      return { ok: true, email: String(payload.email).toLowerCase() };
    },
  };
}

/** Default fetcher used in the deployed script. */
export function fetchGoogleCerts() {
  var response = UrlFetchApp.fetch(GOOGLE_CERTS_URL, { muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) {
    throw new Error('Google certs responded ' + response.getResponseCode());
  }
  return JSON.parse(response.getContentText());
}
