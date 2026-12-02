# 03: Penguncian setelah lima kegagalan PIN

**What to build:** Seseorang mencoba masuk dengan PIN salah berulang kali. Setelah lima kegagalan berturut-turut untuk nomor yang sama, akun terkunci selama 15 menit dan permintaan masuk ditolak dengan pesan bahwa akun sedang terkunci — bukan "PIN salah", karena itu akan memberi tahu penebak bahwa nomornya benar. Setelah 15 menit lewat, pemilik asli bisa masuk lagi dengan PIN yang benar.

**Blocked by:** 02

**Status:** selesai

- [x] Lima kegagalan PIN berturut-turut mengunci nomor tersebut selama 15 menit
- [x] Selama terkunci, permintaan masuk ditolak dengan kode kesalahan khusus "terkunci"
- [x] Setelah masa kunci lewat, masuk dengan PIN benar berhasil
- [x] Masuk yang berhasil mengosongkan penghitung kegagalan
- [x] Tes memakai waktu yang disuntikkan, tidak menunggu 15 menit sungguhan
- [x] Penghitung kegagalan dan waktu kunci tersimpan di data Member, bukan di memori proses

**Bukti:** Lima kegagalan PIN mengunci nomor 15 menit, kode ACCOUNT_LOCKED, kunci diperiksa sebelum PIN diverifikasi sehingga akun terkunci tidak bisa dipakai menebak. Penghitung dan waktu kunci tersimpan di kolom gagal_pin/terkunci_sampai. 80 tes domain, termasuk penguncian, pembukaan setelah 15 menit lewat, reset penghitung, dan nomor lain tidak ikut terkunci.
