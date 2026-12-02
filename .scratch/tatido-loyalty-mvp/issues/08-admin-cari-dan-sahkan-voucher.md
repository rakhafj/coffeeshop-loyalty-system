# 08: Admin mencari dan mengesahkan voucher

**What to build:** Seorang **Member** menunjukkan kode voucher di kasir. **Admin** mengetik kodenya, melihat voucher itu milik siapa dan berstatus terbit, lalu menandainya **disahkan** tepat ketika kopinya diserahkan. Kalau kode itu sudah pernah disahkan, sistem menolaknya supaya satu voucher tidak bisa dipakai dua kali. Kalau kodenya tidak ada, Admin mendapat pesan yang jelas.

**Blocked by:** 04, 07

**Status:** ready-for-agent

- [ ] Admin mencari voucher berdasarkan kodenya dan melihat pemilik serta statusnya
- [ ] Pengesahan hanya berhasil dari status terbit
- [ ] Mengesahkan voucher yang sudah disahkan ditolak dengan kode kesalahan yang stabil
- [ ] Kode yang tidak ada menghasilkan pesan yang jelas, bukan kesalahan umum
- [ ] Setelah disahkan, voucher tidak berubah lagi
- [ ] Admin mencatat dirinya sebagai pihak yang mengesahkan
- [ ] Tes mencakup transisi `terbit → disahkan` sekali dan penolakan semua transisi lain
