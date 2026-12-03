/**
 * Google ID token verification.
 *
 * Lives in the adapter layer: the domain core only ever sees a verified email
 * (ADR-0002).
 *
 * Why this asks Google instead of verifying the signature locally: Apps Script
 * exposes no RSA *verification* primitive. Utilities can sign
 * (computeRsaSha256Signature) but there is no way to check a signature against
 * a public key. Verifying the JWT by hand is therefore impossible here, and an
 * earlier attempt that read x5c from the JWKS failed outright because Google's
 * v3/certs publishes bare JWKs (kid, n, e) with no certificate chain.
 *
 * Google's tokeninfo endpoint performs the signature and expiry check for us.
 * We must still check `aud` ourselves, because tokeninfo happily validates a
 * token that was minted for a different application — accepting it unchecked
 * would let any Google app's token in.
 */

var TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo?id_token=';

var VALID_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

function normalize(value) {
  return value === undefined || value === null ? '' : String(value);
}

export function createIdTokenVerifier(options) {
  var clientId = options.clientId;
  var fetchTokenInfo = options.fetchTokenInfo;
  var now = options.now || function () {
    return Date.now();
  };

  return {
    verify: function (token) {
      if (!token || typeof token !== 'string') {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Missing ID token' };
      }

      var info;
      try {
        info = fetchTokenInfo(token);
      } catch (error) {
        return { ok: false, code: 'TOKENINFO_FAILED', message: 'Could not verify the ID token' };
      }

      if (!info || typeof info !== 'object') {
        return { ok: false, code: 'INVALID_TOKEN', message: 'ID token could not be read' };
      }

      // Google reports a rejected token as an error body rather than a claim set.
      if (info.error || info.error_description) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'ID token is not valid' };
      }

      if (!clientId || normalize(info.aud) !== clientId) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Token audience mismatch' };
      }

      if (VALID_ISSUERS.indexOf(normalize(info.iss)) === -1) {
        return { ok: false, code: 'INVALID_TOKEN', message: 'Token issuer mismatch' };
      }

      var expiresAt = Number(info.exp) * 1000;
      if (!expiresAt || expiresAt <= now()) {
        return { ok: false, code: 'EXPIRED_TOKEN', message: 'ID token has expired' };
      }

      var emailVerified = normalize(info.email_verified).toLowerCase();
      if (emailVerified === 'false' || emailVerified === '0') {
        return { ok: false, code: 'EMAIL_UNVERIFIED', message: 'Token email is not verified' };
      }

      var email = normalize(info.email).toLowerCase();
      if (!email) {
        return { ok: false, code: 'NO_EMAIL', message: 'Token carries no email' };
      }

      return { ok: true, email: email };
    },
  };
}

/**
 * Ask Google to validate a token. Used by the deployed script.
 *
 * A non-200 response is not thrown: tokeninfo answers 400 with an error body
 * for a bad token, and that body is far more useful than the status code.
 */
export function fetchTokenInfo(token) {
  var response = UrlFetchApp.fetch(TOKENINFO_URL + encodeURIComponent(token), {
    muteHttpExceptions: true,
  });

  var code = response.getResponseCode();
  if (code >= 500) {
    throw new Error('Google tokeninfo responded ' + code);
  }

  return JSON.parse(response.getContentText());
}
