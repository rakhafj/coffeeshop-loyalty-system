import { hashPin, validatePin, verifyPin } from './credentials.js';
import { normalizePhone } from './phone.js';
import { progressAt, totalStampOf } from './tatido.js';

export const SESSION_MENIT = 30;
export const GALAT = {
  NOMOR_TIDAK_VALID: 'NOMOR_TIDAK_VALID',
  PIN_TIDAK_VALID: 'PIN_TIDAK_VALID',
  PIN_SALAH: 'PIN_SALAH',
  AKUN_TERHAPUS: 'AKUN_TERHAPUS',
  NAMA_WAJIB: 'NAMA_WAJIB',
  SESI_TIDAK_VALID: 'SESI_TIDAK_VALID',
};

function gagal(code, message) {
  return { ok: false, error: { code, message } };
}

function sekarang(clock) {
  return clock.now();
}

function tambahMenit(isoNow, menit) {
  return new Date(Date.parse(isoNow) + menit * 60 * 1000).toISOString();
}

export function createAuthService({ store, clock, newId, digest, hashToken }) {
  function cariMemberByNomor(nomor) {
    return store
      .readRows('Members')
      .find((row) => String(row.nomor_hp).trim() === nomor) || null;
  }

  function profilMember(member) {
    const pembelian = store
      .readRows('Purchases')
      .filter((row) => String(row.member_id).trim() === String(member.member_id));
    const total = totalStampOf(pembelian);

    return {
      memberId: String(member.member_id),
      nama: String(member.nama || ''),
      nomorHp: String(member.nomor_hp),
      totalStamp: total,
      progres: progressAt(total),
      status: String(member.status || 'aktif'),
    };
  }

  function terbitkanSesi(memberId) {
    const token = newId();
    const dibuat = sekarang(clock);
    store.appendRow('Sessions', {
      token_hash: hashToken(token),
      member_id: memberId,
      kedaluwarsa_pada: tambahMenit(dibuat, SESSION_MENIT),
      dibuat_pada: dibuat,
    });
    return token;
  }

  return {
    /**
     * Masuk atau mendaftar. Nomor yang sudah terdaftar tidak membuat Member
     * baru; ia hanya memerlukan PIN yang benar.
     */
    masuk({ nomorHp, pin, nama }) {
      const nomor = normalizePhone(nomorHp);
      if (!nomor.ok) return gagal(GALAT.NOMOR_TIDAK_VALID, nomor.alasan);

      const pinValid = validatePin(pin);
      if (!pinValid.ok) return gagal(GALAT.PIN_TIDAK_VALID, pinValid.alasan);

      const member = cariMemberByNomor(nomor.value);

      if (!member) {
        const namaBersih = String(nama || '').trim();
        if (!namaBersih) {
          return gagal(GALAT.NAMA_WAJIB, 'Nama wajib diisi untuk pendaftaran');
        }

        const salt = newId();
        const memberId = newId();
        store.appendRow('Members', {
          member_id: memberId,
          nomor_hp: nomor.value,
          nama: namaBersih,
          pin_hash: hashPin({ pin, salt, digest }),
          pin_salt: salt,
          gagal_pin: 0,
          terkunci_sampai: '',
          status: 'aktif',
          dibuat_pada: sekarang(clock),
          dihapus_pada: '',
        });

        const baru = { member_id: memberId, nomor_hp: nomor.value, nama: namaBersih, status: 'aktif' };
        return { ok: true, data: { token: terbitkanSesi(memberId), profil: profilMember(baru) } };
      }

      if (String(member.status).trim() === 'terhapus') {
        return gagal(GALAT.AKUN_TERHAPUS, 'Akun ini sudah dihapus');
      }

      const cocok = verifyPin({
        pin,
        salt: String(member.pin_salt),
        expectedHash: String(member.pin_hash),
        digest,
      });
      if (!cocok) return gagal(GALAT.PIN_SALAH, 'PIN salah');

      return { ok: true, data: { token: terbitkanSesi(String(member.member_id)), profil: profilMember(member) } };
    },

    /**
     * Mengambil profil dari token. Token yang kedaluwarsa menghasilkan kode
     * khusus supaya frontend bisa membedakannya dari kesalahan lain.
     */
    profil({ token }) {
      const sesi = store
        .readRows('Sessions')
        .find((row) => String(row.token_hash).trim() === hashToken(String(token || '')));

      if (!sesi) return gagal(GALAT.SESI_TIDAK_VALID, 'Sesi tidak dikenal, silakan masuk lagi');

      const kedaluwarsa = Date.parse(sesi.kedaluwarsa_pada);
      if (Number.isNaN(kedaluwarsa) || kedaluwarsa <= Date.parse(sekarang(clock))) {
        return gagal(GALAT.SESI_TIDAK_VALID, 'Sesi berakhir, silakan masuk lagi');
      }

      const member = store
        .readRows('Members')
        .find((row) => String(row.member_id).trim() === String(sesi.member_id).trim());

      if (!member) return gagal(GALAT.SESI_TIDAK_VALID, 'Sesi tidak dikenal, silakan masuk lagi');
      if (String(member.status).trim() === 'terhapus') {
        return gagal(GALAT.AKUN_TERHAPUS, 'Akun ini sudah dihapus');
      }

      return { ok: true, data: { profil: profilMember(member) } };
    },
  };
}
