/**
 * Aturan PIN dan cara menyimpannya.
 *
 * PIN mentah tidak pernah disimpan atau dicatat. Yang disimpan hanya hash
 * bersalgar. Perulangan hash memperlambat percobaan menebak, tetapi penjagaan
 * sesungguhnya adalah penguncian setelah beberapa kegagalan (ticket 03):
 * PIN 4 digit hanya punya 10.000 kemungkinan, jadi lambatnya hashing saja
 * tidak akan menahan penebak yang sabar.
 */

const PIN_PATTERN = /^\d{4,6}$/;
const RONDE = 250;

export function validatePin(pin) {
  if (typeof pin !== 'string' || !PIN_PATTERN.test(pin)) {
    return { ok: false, alasan: 'PIN harus 4 sampai 6 digit angka' };
  }
  return { ok: true, value: pin };
}

/**
 * Menghasilkan hash PIN. `digest` adalah port ke fungsi hash platform,
 * sehingga inti domain tetap murni dan bisa diuji di Node.
 */
export function hashPin({ pin, salt, digest, rounds = RONDE }) {
  let hasil = `${salt}:${pin}`;
  for (let i = 0; i < rounds; i += 1) {
    hasil = digest(`${hasil}:${i}`);
  }
  return hasil;
}

export function verifyPin({ pin, salt, expectedHash, digest, rounds = RONDE }) {
  return hashPin({ pin, salt, digest, rounds }) === expectedHash;
}
