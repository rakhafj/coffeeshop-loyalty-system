/**
 * Adaptor kriptografi.
 *
 * Apps Script tidak menyediakan SHA-256 bawaan, jadi hashing memakai
 * Utilities.computeDigest. Fungsi hash dipakai berulang oleh inti domain
 * untuk memperlambat penebakan PIN.
 *
 * CATATAN PENTING: token sesi disimpan sebagai hash di sheet, tetapi hash di
 * sini deterministic dan tanpa salt rahasia, sehingga siapa pun yang bisa
 * membaca sheet dan tahu algoritmanya dapat mencocokkan token. Ini diterima
 * karena sheet sudah merupakan batas akses (ADR-0011): orang yang bisa
 * membaca Sessions sudah bisa membaca seluruh data Member.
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
    // Token di-hash dengan satu putaran; ia sudah acak dan panjang.
    hashToken: function (token) {
      return digest('sesi:' + String(token));
    },
  };
}
