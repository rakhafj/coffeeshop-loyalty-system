# 01: Kerangka repo dan walking skeleton

**What to build:** Seorang pengunjung membuka URL frontend dan melihat halaman yang menyapa, halaman itu memanggil API Apps Script dan menampilkan data yang benar-benar datang dari server. Angka yang ditampilkan berasal dari Google Sheets, bukan hardcoded di frontend. Ini membuktikan seluruh rantai — frontend ter-deploy, API ter-deploy, sheet terpasang, dan tes domain berjalan di CI — berfungsi sebelum ada satu pun aturan bisnis ditulis.

**Blocked by:** None (can start immediately)

**Status:** selesai (kecuali verifikasi deploy sungguhan)

- [x] Frontend statis dapat di-deploy dan diakses lewat URL, menampilkan data hasil panggilan API
- [x] API Apps Script menerima request form-encoded dan membalas JSON berbentuk `{ ok, data }` atau `{ ok: false, error }`
- [x] Kelima sheet (`Members`, `Purchases`, `Vouchers`, `Admins`, `Sessions`) terbentuk dengan kolom sesuai spec, dapat dipasang ulang dari nol tanpa langkah manual
- [x] Setiap operasi tulis dibungkus kunci agar dua penulisan bersamaan tidak saling menimpa
- [x] Id dibuat dengan UUID platform, bukan penghitung baris
- [x] Satu tes inti domain berjalan di Node + Vitest, dan CI menjalankannya bersama deploy Apps Script serta Pages
- [x] Ada fake in-memory yang memenuhi kontrak port penyimpanan, dipakai tes domain

**Bukti yang sudah dijalankan:**

- 19 tes domain lulus di Node + Vitest.
- `npm run smoke` menjalankan `Code.gs` hasil build dengan global Apps Script tiruan: `doGet`, `doPost`, penolakan aksi tidak dikenal, dan pemanggilan fungsi domain lewat nama global semuanya lulus.
- Pemasangan sheet otomatis diverifikasi: spreadsheet kosong, satu request, lima sheet terbentuk dengan header yang benar, `sheetsReady` bernilai true. Tidak ada langkah manual.
- Pemasangan ulang idempoten: menjalankan `provisionMissingSheets` dua kali tidak membuat sheet ganda.
- Frontend diverifikasi memakai `POST` form-encoded dengan field `action`, sesuai ADR-0008, dan menangani keadaan belum dikonfigurasi, galat server, serta galat jaringan.
- `scripts/check-deps.mjs` menjaga agar `src/domain` tidak pernah menyentuh API Google.

**Yang belum diverifikasi:** deploy sungguhan ke Apps Script dan GitHub Pages. Langkah CI sudah ditulis, termasuk `--deploymentId` agar URL stabil dan penyuntikan `data-api-url` saat deploy, tetapi belum pernah dijalankan karena butuh kredensial pemilik. Kegagalan pertama di CI kemungkinan besar ada di langkah clasp, bukan di kode.
