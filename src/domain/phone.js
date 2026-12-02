/**
 * Normalisasi nomor HP Indonesia ke bentuk kanonik `+62…`.
 *
 * Menerima bentuk yang wajar ditulis orang: `0812…`, `62812…`, `+62812…`,
 * termasuk spasi, tanda hubung, titik, dan tanda kurung. Hasilnya selalu satu
 * bentuk, sehingga nomor yang sama tidak pernah menjadi dua Member berbeda.
 */

const PEMISAH = /[\s\-().]/g;
const NOMOR_SELULER = /^8\d{8,14}$/;

export function normalizePhone(input) {
  if (typeof input !== 'string') {
    return { ok: false, alasan: 'Nomor HP wajib diisi' };
  }

  const bersih = input.replace(PEMISAH, '');

  let sisa;
  if (bersih.startsWith('+62')) {
    sisa = bersih.slice(3);
  } else if (bersih.startsWith('62')) {
    sisa = bersih.slice(2);
  } else if (bersih.startsWith('0')) {
    sisa = bersih.slice(1);
  } else {
    return { ok: false, alasan: 'Nomor HP harus diawali 0, 62, atau +62' };
  }

  if (!NOMOR_SELULER.test(sisa)) {
    return { ok: false, alasan: 'Nomor HP tidak valid' };
  }

  return { ok: true, value: `+62${sisa}` };
}
