/**
 * Cryptography adapter.
 *
 * Apps Script has no built-in SHA-256, so hashing goes through
 * Utilities.computeDigest. The domain core calls this repeatedly to make PIN
 * guessing expensive.
 *
 * IMPORTANT: session tokens are stored hashed, but this hash is deterministic
 * and has no secret salt, so anyone who can read the sheet and knows the
 * algorithm can match a token. That is accepted because the sheet is already
 * an access boundary (ADR-0011): whoever can read Sessions can already read
 * all Member data.
 */
export function createCrypto() {
  function digest(text) {
    var bytes = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      String(text),
      Utilities.Charset.UTF_8
    );
    return bytes
      .map(function (b) {
        var v = (b < 0 ? b + 256 : b).toString(16);
        return v.length === 1 ? '0' + v : v;
      })
      .join('');
  }

  return {
    digest: digest,
    // Tokens are hashed once; they are already random and long.
    hashToken: function (token) {
      return digest('session:' + String(token));
    },
  };
}
