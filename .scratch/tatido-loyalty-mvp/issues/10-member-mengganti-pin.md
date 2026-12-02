# 10: Member mengganti PIN

**What to build:** Seorang **Member** yang sudah masuk mengganti PIN-nya sendiri dengan PIN baru 4–6 digit. Setelah berhasil, PIN lama tidak berlaku lagi dan ia bisa masuk dengan PIN baru. Kalau ia salah mengetik PIN barunya, sistem menolak sebelum menyimpan.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Member yang sudah masuk dapat mengganti PIN tanpa bantuan Admin
- [ ] PIN baru harus 4–6 digit angka; bentuk lain ditolak
- [ ] Setelah berhasil, masuk dengan PIN baru berhasil dan PIN lama ditolak
- [ ] PIN baru disimpan sebagai hash bersalgar; PIN mentah tidak pernah tersimpan
- [ ] Mengganti PIN tidak mengubah progres, saldo, maupun voucher yang sudah ada
- [ ] Tes mencakup penolakan PIN tidak valid dan pemastian PIN lama tidak berlaku lagi
