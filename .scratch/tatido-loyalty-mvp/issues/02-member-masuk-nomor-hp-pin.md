# 02: Member masuk dengan nomor HP dan PIN

**What to build:** Seorang pengunjung mengetik nomor HP dalam bentuk apa pun yang wajar (`0812…`, `62812…`, `+62812…`, termasuk spasi dan tanda hubung) dan PIN 4–6 digit. Kalau nomor itu belum terdaftar, akun **Member** dibuat dan ia langsung masuk. Kalau sudah terdaftar, nomor yang sama membawa ke akun yang sama, bukan akun baru. Setelah masuk ia melihat namanya dan progres TATIDO nol. Setelah 30 menit, permintaan berikutnya menampilkan "sesi berakhir" dan ia diminta masuk lagi.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Nomor HP dinormalisasi ke format `+62`; bentuk `08xx`, `628xx`, `+628xx`, serta bentuk berspasi dan bertanda hubung menghasilkan nomor kanonik yang sama
- [ ] Nomor yang tidak valid ditolak dengan pesan yang jelas, bukan membuat Member rusak
- [ ] Satu nomor hanya memiliki satu Member; mendaftar dengan nomor terdaftar mengembalikan akun yang ada
- [ ] PIN disimpan sebagai hash bersalgar; PIN mentah tidak pernah muncul di sheet maupun log
- [ ] Masuk menghasilkan token yang berlaku 30 menit tanpa perpanjangan otomatis
- [ ] Dashboard menampilkan nama dan progres TATIDO nol untuk member baru
- [ ] Sesi kedaluwarsa dibalas dengan kode kesalahan khusus yang dikenali frontend sebagai "sesi berakhir"
- [ ] Tes mencakup normalisasi nomor, penolakan nomor tidak valid, dan kedaluwarsa token dengan waktu yang disuntikkan
