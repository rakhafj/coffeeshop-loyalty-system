# 06: Riwayat pembelian member

**What to build:** Seorang **Member** membuka riwayat pembelian dan melihat daftar transaksinya dari yang terbaru, masing-masing dengan tanggal, jumlah stamp, dan huruf TATIDO yang dihasilkan transaksi itu. Penomoran huruf yang ia lihat konsisten setiap kali dibuka — transaksi yang sama selalu menghasilkan huruf yang sama, karena tidak ada pembatalan yang menggeser urutan.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Member melihat daftar pembelian miliknya saja, terurut dari yang terbaru
- [ ] Setiap baris menampilkan tanggal, jumlah stamp, dan huruf yang dihasilkan
- [ ] Huruf yang ditampilkan untuk sebuah transaksi tetap sama setiap kali riwayat dibuka
- [ ] Member tidak bisa melihat pembelian milik member lain
- [ ] Tanggal disimpan sebagai UTC dan ditampilkan dalam waktu lokal
- [ ] Tes mencakup penetapan huruf untuk riwayat lintas beberapa siklus
