# 02: Member masuk dengan nomor HP dan PIN

**What to build:** Seorang pengunjung mengetik nomor HP dalam bentuk apa pun yang wajar (`0812…`, `62812…`, `+62812…`, termasuk spasi dan tanda hubung) dan PIN 4–6 digit. Kalau nomor itu belum terdaftar, akun **Member** dibuat dan ia langsung masuk. Kalau sudah terdaftar, nomor yang sama membawa ke akun yang sama, bukan akun baru. Setelah masuk ia melihat namanya dan progres TATIDO nol. Setelah 30 menit, permintaan berikutnya menampilkan "sesi berakhir" dan ia diminta masuk lagi.

**Blocked by:** 01

**Status:** selesai

- [x] Nomor HP dinormalisasi ke format `+62`; bentuk `08xx`, `628xx`, `+628xx`, serta bentuk berspasi dan bertanda hubung menghasilkan nomor kanonik yang sama
- [x] Nomor yang tidak valid ditolak dengan pesan yang jelas, bukan membuat Member rusak
- [x] Satu nomor hanya memiliki satu Member; mendaftar dengan nomor terdaftar mengembalikan akun yang ada
- [x] PIN disimpan sebagai hash bersalgar; PIN mentah tidak pernah muncul di sheet maupun log
- [x] Masuk menghasilkan token yang berlaku 30 menit tanpa perpanjangan otomatis
- [x] Dashboard menampilkan nama dan progres TATIDO nol untuk member baru
- [x] Sesi kedaluwarsa dibalas dengan kode kesalahan khusus yang dikenali frontend sebagai "sesi berakhir"
- [x] Tes mencakup normalisasi nomor, penolakan nomor tidak valid, dan kedaluwarsa token dengan waktu yang disuntikkan

**Bukti:** 68 tes domain (17 untuk auth, 8 normalisasi nomor, 10 PIN), 55 smoke check. Alur diverifikasi ujung ke ujung lewat dev server: daftar, muat profil dengan token, PIN salah ditolak, masuk lagi dengan bentuk nomor berbeda menghasilkan Member yang sama.

**Keputusan yang diambil saat implementasi:** PIN wajib disertai nama saat pertama kali mendaftar, karena `nama` ada di skema dan kartu member akan menampilkannya. Frontend memunculkan kolom nama hanya ketika server membalas `NAMA_WAJIB`, sehingga member lama tidak diminta mengisinya lagi.

