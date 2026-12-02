# 07: Member menukar reward menjadi voucher

**What to build:** Seorang **Member** yang saldo reward-nya minimal satu menekan tukar reward, memasukkan **PIN**-nya sekali lagi, dan menerima sebuah **Voucher** berisi kode delapan karakter yang mudah dibacakan. Kodenya unik di seluruh sistem. Saldo reward-nya berkurang satu dan voucher muncul di daftarnya berstatus terbit. Kalau saldonya nol, penukaran ditolak dengan pesan yang jelas, bukan diam-diam gagal.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Penukaran reward meminta PIN ulang dan menolak bila PIN salah
- [ ] Penukaran ditolak ketika saldo reward kurang dari satu
- [ ] Voucher yang terbit mendapat kode delapan karakter dari abjad tanpa karakter ambigu, unik di seluruh sistem
- [ ] Kode ditampilkan dalam kelompok agar mudah dibacakan di kasir
- [ ] Voucher yang terbit mengurangi saldo reward
- [ ] Member melihat voucher barunya beserta status terbit
- [ ] Tes mencakup penolakan saldo nol, penolakan PIN salah, dan keunikan kode
