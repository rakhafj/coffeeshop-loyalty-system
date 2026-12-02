# 01: Kerangka repo dan walking skeleton

**What to build:** Seorang pengunjung membuka URL frontend dan melihat halaman yang menyapa, halaman itu memanggil API Apps Script dan menampilkan data yang benar-benar datang dari server. Angka yang ditampilkan berasal dari Google Sheets, bukan hardcoded di frontend. Ini membuktikan seluruh rantai — frontend ter-deploy, API ter-deploy, sheet terpasang, dan tes domain berjalan di CI — berfungsi sebelum ada satu pun aturan bisnis ditulis.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Frontend statis dapat di-deploy dan diakses lewat URL, menampilkan data hasil panggilan API
- [x] API Apps Script menerima request form-encoded dan membalas JSON berbentuk `{ ok, data }` atau `{ ok: false, error }`
- [x] Kelima sheet (`Members`, `Purchases`, `Vouchers`, `Admins`, `Sessions`) terbentuk dengan kolom sesuai spec, dapat dipasang ulang dari nol tanpa langkah manual
- [x] Setiap operasi tulis dibungkus kunci agar dua penulisan bersamaan tidak saling menimpa
- [x] Id dibuat dengan UUID platform, bukan penghitung baris
- [x] Satu tes inti domain berjalan di Node + Vitest, dan CI menjalankannya bersama deploy Apps Script serta Pages
- [x] Ada fake in-memory yang memenuhi kontrak port penyimpanan, dipakai tes domain

**Catatan implementasi:** deploy ke Apps Script dan GitHub Pages sudah dikonfigurasi di CI, tetapi belum pernah dijalankan karena butuh kredensial pemilik (`CLASPRC_JSON`) dan remote GitHub. Bundel hasil build diverifikasi lewat smoke test yang menjalankan `Code.gs` dengan global Apps Script tiruan.

