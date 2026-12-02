# 03: Penguncian setelah lima kegagalan PIN

**What to build:** Seseorang mencoba masuk dengan PIN salah berulang kali. Setelah lima kegagalan berturut-turut untuk nomor yang sama, akun terkunci selama 15 menit dan permintaan masuk ditolak dengan pesan bahwa akun sedang terkunci — bukan "PIN salah", karena itu akan memberi tahu penebak bahwa nomornya benar. Setelah 15 menit lewat, pemilik asli bisa masuk lagi dengan PIN yang benar.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Lima kegagalan PIN berturut-turut mengunci nomor tersebut selama 15 menit
- [ ] Selama terkunci, permintaan masuk ditolak dengan kode kesalahan khusus "terkunci"
- [ ] Setelah masa kunci lewat, masuk dengan PIN benar berhasil
- [ ] Masuk yang berhasil mengosongkan penghitung kegagalan
- [ ] Tes memakai waktu yang disuntikkan, tidak menunggu 15 menit sungguhan
- [ ] Penghitung kegagalan dan waktu kunci tersimpan di data Member, bukan di memori proses
