# Spec: Tatido Loyalty MVP

> **Catatan publikasi**: spec ini ditulis ke `docs/specs/` karena tidak ada issue tracker yang terkonfigurasi — repo belum punya remote, `gh` tidak terpasang, dan kosakata label triage tidak tersedia. Skill `/setup-matt-pocock-skills` juga tidak terpasang di environment ini. Label `ready-for-agent` karena itu tidak diterapkan.

Istilah mengikuti [GLOSSARY.md](../../GLOSSARY.md). Keputusan yang mengikat ada di [docs/adr](../adr/).

## Problem Statement

Tatido belum punya cara mencatat dan memberi imbalan pelanggan setia selain ingatan barista. Akibatnya pelanggan yang sering membeli tidak mendapat apa pun, dan pemilik kedai tidak punya data tentang siapa pelanggannya, seberapa sering mereka datang, atau berapa banyak hadiah yang sudah ia keluarkan. Mencatat di buku tulis tidak bisa diandalkan: mudah hilang, tidak bisa diakses pelanggan, dan tidak bisa dipakai untuk menghitung saldo hadiah.

Pemilik kedai juga tidak punya anggaran untuk infrastruktur. Setiap rupiah untuk server berarti satu rupiah lebih sedikit untuk kopi.

## Solution

Aplikasi loyalitas berbasis **Stamp** yang berjalan di atas Google Sheets dan Google Apps Script, sehingga tanpa biaya infrastruktur. **Member** memindai satu QR statis di kedai, masuk dengan **Nomor HP** dan **PIN**, lalu melihat **Progres TATIDO** dan **Saldo Reward**-nya. **Admin** mencatat **Pembelian** dari panel admin, dan pada saatnya mengesahkan **Voucher** ketika hadiah diserahkan.

Frontend berupa situs statis di GitHub Pages; Apps Script menjadi API JSON. Member masuk dengan nomor HP dan PIN, Admin dengan Google Sign-In.

## User Stories

### Member — masuk dan identitas

1. Sebagai pengunjung kedai, saya ingin memindai satu QR di meja, sehingga saya langsung sampai ke aplikasi tanpa mencari tautan.
2. Sebagai member baru, saya ingin mendaftar hanya dengan nomor HP dan PIN pilihan saya, sehingga saya tidak perlu mengingat kata sandi rumit atau memasang aplikasi.
3. Sebagai member, saya ingin masuk dengan nomor HP dan PIN saya, sehingga saya bisa melihat progres saya dari HP mana pun.
4. Sebagai member, saya ingin nomor HP saya ditulis dalam format apa pun yang wajar (`0812...`, `+62812...`, `62812...`), sehingga saya tidak ditolak hanya karena cara menulisnya berbeda.
5. Sebagai member, saya ingin tetap masuk selama 30 menit tanpa memasukkan PIN lagi, sehingga saya bisa melihat progres tanpa terganggu.
6. Sebagai member, saya ingin diminta masuk ulang dengan jelas ketika sesi saya habis, sehingga saya tidak bingung ketika tombol tiba-tiba gagal.
7. Sebagai member, saya ingin mengganti PIN saya kapan saja, sehingga saya bisa memakai PIN yang mudah saya ingat.
8. Sebagai member yang lupa PIN, saya ingin meminta Admin mereset PIN saya saat saya di kedai, sehingga akun saya tidak terkunci selamanya.
9. Sebagai member, saya ingin diminta memasukkan PIN saat menukar reward, sehingga orang yang memegang HP saya tidak bisa mencetak voucher atas nama saya.

### Member — progres dan riwayat

10. Sebagai member, saya ingin melihat huruf TATIDO mana yang sudah saya kumpulkan, sehingga saya tahu berapa lagi yang saya butuhkan.
11. Sebagai member, saya ingin melihat jumlah stamp yang sudah saya kumpulkan, sehingga saya punya gambaran angka selain gambar huruf.
12. Sebagai member, saya ingin melihat saldo reward saya, sehingga saya tahu berapa kopi gratis yang masih menjadi hak saya.
13. Sebagai member, saya ingin melihat riwayat pembelian saya beserta jumlah stamp tiap transaksi, sehingga saya bisa memastikan catatan kedai cocok dengan ingatan saya.
14. Sebagai member, saya ingin melihat riwayat penukaran reward saya, sehingga saya tahu kapan saya mengambil hadiah dan mana yang masih berjalan.

### Member — reward dan voucher

15. Sebagai member yang sudah menyelesaikan siklus TATIDO, saya ingin menukar satu reward menjadi satu voucher, sehingga saya punya bukti untuk ditunjukkan di kasir.
16. Sebagai member, saya ingin melihat kode voucher saya dengan jelas, sehingga barista bisa membacanya tanpa saya harus menyerahkan HP.
17. Sebagai member, saya ingin melihat status voucher saya (terbit atau disahkan), sehingga saya tahu voucher itu masih bisa dipakai atau sudah selesai.
18. Sebagai member, saya ingin ditolak dengan pesan yang jelas saat menukar reward padahal saldo saya kurang dari satu, sehingga saya tidak mengira aplikasinya rusak.
19. Sebagai member, saya ingin tahu bahwa voucher saya tidak punya masa kedaluwarsa, sehingga saya tidak terburu-buru datang.
20. Sebagai member, saya ingin tahu bahwa reward saya menumpuk dan tidak hangus, sehingga saya tidak takut kehilangan hak karena membeli terlalu sering.
21. Sebagai member, saya ingin progres saya kembali mulai dari huruf T begitu siklus selesai, sehingga saya tidak perlu menunggu menukar reward untuk mulai mengumpulkan lagi.

### Member — penghapusan akun

22. Sebagai member, saya ingin menghapus akun saya sendiri, sehingga data pribadi saya tidak tersimpan setelah saya berhenti memakai aplikasi.
23. Sebagai member, saya ingin diberi tahu bahwa setelah menghapus akun saya harus mulai dari nol bila mendaftar lagi, sehingga saya tidak terkejut.

### Admin — akses dan pengawasan

24. Sebagai Admin, saya ingin masuk dengan Google Account yang sudah terdaftar, sehingga tidak ada orang lain yang bisa membuka panel admin.
25. Sebagai Admin, saya ingin ditolak dengan jelas bila Google Account saya tidak terdaftar, sehingga saya tahu harus menghubungi pemilik kedai.
26. Sebagai Admin, saya ingin melihat total member terdaftar, sehingga saya tahu seberapa besar program ini berjalan.
27. Sebagai Admin, saya ingin melihat daftar seluruh member, sehingga saya bisa menelusuri siapa saja yang ikut.
28. Sebagai Admin, saya ingin mencari member berdasarkan nomor HP, sehingga saya bisa menemukannya cepat saat antrean panjang.
29. Sebagai Admin, saya ingin melihat detail satu member beserta progres, saldo, riwayat pembelian, dan riwayat vouchernya, sehingga saya bisa menjawab pertanyaan member di depan saya.
30. Sebagai Admin, saya ingin melihat total stamp yang pernah saya berikan, sehingga saya bisa menilai biaya program loyalitas ini.
31. Sebagai Admin, saya ingin melihat riwayat pembelian seluruh member, sehingga saya bisa memeriksa aktivitas kedai.

### Admin — mencatat pembelian

32. Sebagai Admin, saya ingin mencatat pembelian untuk seorang member dengan jumlah stamp 1 sampai 10, sehingga saya bisa melayani satu transaksi bernilai beberapa stamp tanpa mengulang entri.
33. Sebagai Admin, saya ingin sistem menolak jumlah di luar 1–10, sehingga salah ketik seperti 500 tidak pernah masuk ke catatan.
34. Sebagai Admin, saya ingin melihat huruf TATIDO baru yang dihasilkan sebuah pembelian segera setelah saya menyimpannya, sehingga saya bisa mengonfirmasi ke member di depan saya.
35. Sebagai Admin, saya ingin form input menutup celah salah pilih member dengan menampilkan nomor HP dan nama yang sedang saya pilih, sehingga saya tidak memberi stamp ke orang yang salah.

### Admin — voucher

36. Sebagai Admin, saya ingin mengesahkan voucher saat hadiah saya serahkan, sehingga reward benar-benar dianggap terpakai hanya ketika kopinya sudah berpindah tangan.
37. Sebagai Admin, saya ingin sistem menolak voucher yang sudah pernah disahkan, sehingga satu voucher tidak bisa ditukar dua kali.
38. Sebagai Admin, saya ingin mencari voucher berdasarkan kodenya, sehingga saya bisa memverifikasi di kasir tanpa member harus menyerahkan HP.

### Admin — pemulihan dan penghapusan

39. Sebagai Admin, saya ingin mereset PIN seorang member yang hadir di kedai, sehingga member yang lupa PIN tidak kehilangan progresnya.
40. Sebagai Admin, saya ingin PIN baru ditampilkan sekali untuk saya serahkan langsung, sehingga PIN tidak tersimpan di tempat yang bisa dibaca orang lain.
41. Sebagai Admin, saya ingin menghapus seorang member, sehingga permintaan penghapusan data bisa dipenuhi tanpa menghapus catatan keuangan kedai.
42. Sebagai Admin, saya ingin statistik total stamp tetap akurat setelah ada member dihapus, sehingga laporan tidak berubah mundur.

### Pemilik kedai

43. Sebagai pemilik kedai, saya ingin seluruh sistem berjalan tanpa biaya bulanan, sehingga program loyalitas tidak menambah beban operasional.
44. Sebagai pemilik kedai, saya ingin menambah Admin hanya dengan mengedit satu sheet, sehingga saya tidak perlu meminta bantuan developer.
45. Sebagai pemilik kedai, saya ingin kode tersimpan di GitHub dan ter-deploy otomatis, sehingga riwayat perubahan bisa ditelusuri dan deploy tidak bergantung pada satu laptop.

## Implementation Decisions

### Arsitektur dan batas

- Tiga lapisan: **inti domain murni** (tanpa `SpreadsheetApp`, tanpa `Utilities`, tanpa I/O), **adaptor** (Sheets, hashing, pembuatan token, verifikasi ID token Google), dan **lapisan API** (parsing request, dispatch aksi, pembentukan respons). Inti domain adalah satu-satunya tempat aturan bisnis hidup.
- Semua dependensi platform disuntikkan ke inti domain sebagai port, bukan diimpor langsung. Ini yang membuat inti domain bisa diuji di Node tanpa Apps Script, dan sekaligus satu-satunya seam pengujian yang disepakati.

### Konkurensi dan integritas tulis

- Setiap operasi tulis dibungkus `LockService` dengan timeout. Tanpa ini, dua Admin yang mencatat pembelian bersamaan bisa menghasilkan dua baris dengan id yang sama, karena Apps Script tidak punya transaksi.
- Pembuatan id menggunakan UUID dari platform, bukan penghitung baris. Nomor baris berubah saat baris disisipkan dan tidak boleh dipercaya sebagai identitas.

### Skema spreadsheet

Lima sheet. `Purchases`, `Sessions`, dan `Admins` bersifat append-only; `Members` dan `Vouchers` memerlukan perubahan status.

- **Members**: `member_id`, `nomor_hp`, `nama`, `pin_hash`, `pin_salt`, `gagal_pin`, `terkunci_sampai`, `status` (`aktif`/`terhapus`), `dibuat_pada`, `dihapus_pada`. `nomor_hp` unik dan sudah ternormalisasi.
- **Purchases**: `pembelian_id`, `member_id`, `jumlah_stamp`, `dicatat_oleh`, `dibuat_pada`. Ditulis sekali, tidak pernah diubah (ADR-0004).
- **Vouchers**: `voucher_id`, `kode`, `member_id`, `status` (`terbit`/`disahkan`), `diterbitkan_pada`, `disahkan_pada`, `disahkan_oleh`.
- **Admins**: `email`, `nama`, `aktif`. Diisi manual oleh pemilik kedai; tidak ada UI kelola Admin.
- **Sessions**: `token_hash`, `member_id`, `kedaluwarsa_pada`, `dibuat_pada`. Diperlukan agar token bisa dicabut, sesuatu yang tidak mungkin dilakukan bila token sepenuhnya stateless.
- Tidak ada sheet pembatalan. Saat koreksi pembelian dibangun sebagai fitur berikutnya, sheet pembatalan ditambahkan dan `Purchases` tetap tidak berubah.

### Model turunan

Semua angka berikut **dihitung**, tidak disimpan (ADR-0006). Ini satu-satunya sumber kebenaran:

```
total_stamp  = SUM(jumlah_stamp) atas seluruh Purchases milik Member

saldo_reward = floor(total_stamp / 6) − COUNT(Vouchers milik Member)

progres_tatido = total_stamp % 6
```

Saldo dikurangi setiap voucher **terbit**, bukan hanya yang disahkan. Kalau hanya voucher yang disahkan yang dihitung, Member bisa menerbitkan voucher tanpa batas tanpa saldonya turun — dan setiap voucher itu adalah hak atas satu kopi gratis. Sejak spec-0002, yang dikurangkan adalah voucher yang tidak berstatus `batal`.

Huruf TATIDO juga diturunkan, bukan disimpan: huruf ke-*n* (berbasis 0) adalah `TATIDO[n % 6]`. Sebuah pembelian dengan `jumlah_stamp = k` mulai pada posisi `total_stamp_sebelum_pembelian` dan menempati `k` huruf berikutnya, melewati batas siklus bila perlu (ADR-0009). Karena tidak ada pembatalan, huruf milik sebuah pembelian **stabil** — penomoran yang dilihat member saat transaksi selalu sama dengan yang dilihat kemudian.

Karena satu siklus penuh menghasilkan tepat satu **Reward**, `progres_tatido` otomatis kembali ke 0 setiap siklus selesai. Tidak ada langkah reset terpisah, dan progres tidak bergantung pada apakah **Reward** sudah ditukar.

### Aturan identitas

- Normalisasi nomor: buang spasi, tanda hubung, dan kurung; ubah awalan `0` menjadi `+62`; ubah awalan `62` menjadi `+62`; tolak bila hasilnya bukan 9–15 digit setelah `+62`. Satu nomor hanya boleh punya satu **Member** aktif.
- PIN adalah 4–6 digit angka. Disimpan sebagai hash bersalgar; PIN mentah tidak pernah ditulis ke sheet maupun log.
- Batas percobaan: setelah 5 kegagalan PIN berturut-turut untuk satu nomor, akun terkunci selama 15 menit. Tanpa batas ini, PIN 4 digit bisa ditebak habis lewat ratusan request.
- Mendaftar dengan nomor yang sudah ada mengembalikan keadaan akun yang ada, bukan membuat akun baru.

### Sesi

- Token acak diterbitkan server, disimpan sebagai hash di `Sessions`, berlaku 30 menit sejak diterbitkan, tanpa perpanjangan otomatis (ADR-0010).
- Setiap request member membawa token; server memeriksa hash, pemilik, dan waktu kedaluwarsa.
- Sesi kedaluwarsa menghasilkan respons khusus yang dikenali frontend sebagai "sesi berakhir", bukan kesalahan umum.

### Autentikasi Admin

- Admin mengirim ID token Google; server memverifikasi signature terhadap JWKS Google, memeriksa `aud` dan `exp`, lalu mencocokkan email dengan sheet `Admins` (ADR-0002).
- Verifikasi ini hidup di adaptor, bukan di inti domain. Inti domain hanya menerima "email Admin yang sudah terverifikasi" sebagai fakta.
- Panel admin tidak punya sesi sendiri; setiap request admin membawa ID token.

### Kontrak API

- Satu endpoint `doPost`, dispatch berdasarkan field `action`. Karena Apps Script tidak menanggapi preflight, body dikirim sebagai form-encoded dan respons selalu JSON dengan HTTP 200; keberhasilan dibedakan lewat field `ok` (ADR-0008).
- Semua waktu disimpan sebagai ISO-8601 UTC; tampilan waktu lokal ditangani frontend.
- Bentuk respons seragam: `{ ok, data }` atau `{ ok: false, error: { code, message } }`, dengan `code` yang stabil dan bisa diperiksa program, bukan hanya pesan untuk manusia.

Aksi member: masuk/daftar, ambil profil dan progres, riwayat pembelian, riwayat voucher, tukar reward (butuh PIN), ganti PIN, hapus akun.

Aksi admin: profil admin, statistik ringkas, daftar dan pencarian member, detail member, catat pembelian, cari voucher, sahkan voucher, reset PIN, hapus member.

### Aturan validasi di server

- `jumlah_stamp` bilangan bulat 1–10, diperiksa di server dan bukan hanya di form.
- Penukaran reward ditolak bila saldo kurang dari satu, dan PIN diperiksa ulang pada request itu juga.
- Pengesahan voucher hanya dari status `terbit`. Transisi lain ditolak dengan kode kesalahan, bukan diam-diam diabaikan.
- Menghapus akun hanya mengubah status dan mengosongkan nomor HP serta nama; baris pembelian tidak disentuh (ADR-0003).

### Voucher

- Kode voucher dibuat server, 8 karakter dari abjad tanpa huruf/angka ambigu (`0/O`, `1/I/L`), dan unik di seluruh `Vouchers`.
- Kode dicetak dalam kelompok agar mudah dibacakan; penyimpanan tetap tanpa pemisah.

## Testing Decisions

Tes yang baik memeriksa perilaku yang bisa diamati dari luar modul, bukan susunan internalnya. Artinya: berikan input, periksa output. Tes tidak boleh mengunci nama fungsi privat, urutan pemanggilan, atau bentuk objek antara.

Yang diuji adalah **inti domain murni**, pada satu seam: fungsi-fungsi yang menerima data mentah dan mengembalikan hasil hitungan. Adaptor Sheets, adaptor hashing, dan lapisan API tidak diuji terpisah; adaptor divalidasi sekali lewat fake in-memory yang memenuhi kontrak port yang sama.

Perilaku yang harus punya tes:

- Huruf TATIDO untuk pembelian bernilai 1, termasuk siklus kedua memulai lagi dari T.
- Pembelian bernilai lebih dari satu menempati huruf berurutan dan bisa melintasi batas siklus (misalnya mulai di D dengan 3 stamp menghasilkan D, O, T).
- `total_stamp`, `saldo_reward`, dan `progres_tatido` untuk kombinasi normal dan carry-over (misalnya 7 stamp menghasilkan progres 1 dan saldo 1).
- Voucher `disahkan` mengurangi saldo; voucher `terbit` juga mengurangi saldo.
- Mesin keadaan voucher: `terbit → disahkan` diterima sekali, dan transisi lain ditolak.
- Normalisasi nomor HP untuk bentuk `08xx`, `628xx`, `+628xx`, bentuk dengan spasi dan tanda hubung, serta penolakan nomor tidak valid.
- Batas `jumlah_stamp` 1–10, termasuk 0, 11, pecahan, dan nilai bukan angka.
- Penukaran reward ditolak saat saldo kurang dari satu, dan saat PIN salah.
- Penguncian setelah 5 kegagalan PIN dan penerimaan kembali setelah masa kunci lewat (waktu disuntikkan, bukan ditunggu).
- Anonimisasi saat hapus akun: nomor dan nama hilang, baris pembelian tetap, statistik tidak berubah.

Belum ada prior art di repo ini karena belum ada kode. Runner: Node + Vitest, dijalankan lokal dan di CI bersama `clasp push`.

## Out of Scope

- Notifikasi (WhatsApp, SMS, email) untuk pembelian, voucher, atau pengingat.
- QR per member atau QR per transaksi; QR tetap satu tautan statis.
- Kedaluwarsa voucher dan reward (ADR: tidak ada kedaluwarsa).
- Nominal pembelian, kategori produk, atau syarat minimum belanja.
- Laporan dan ekspor data untuk pemilik kedai di luar statistik ringkas.
- UI untuk menambah atau mencabut Admin; kelola Admin manual lewat sheet.
- Multi-cabang, multi-tenant, dan perbedaan aturan per gerai.
- Migrasi data dari sistem lama.
- Mode offline atau PWA.
- **Koreksi transaksi**: pembatalan pembelian (void) dan pembatalan voucher adalah fitur berikutnya, bukan MVP. Karena itu MVP tidak punya cara memperbaiki salah input, dan `Purchases` benar-benar hanya bisa ditambah (ADR-0004).
- Struktur direktori dan konfigurasi CI yang rinci; ini masuk dokumen desain berikutnya, bukan spec.

## Further Notes

- **Progres reset saat siklus selesai, bukan saat reward ditukar.** Ini mengoreksi kalimat di `docs/project-requirement.md` yang semula menyatakan progres kembali ke awal setelah reward di-claim. Dengan `progres_tatido = total_stamp % 6`, member yang menyelesaikan siklus langsung mulai lagi dari T tanpa harus menukar reward lebih dulu, dan reward yang belum ditukar tetap tersimpan sebagai **Saldo Reward**. Aturan ini tidak pernah menahan stamp member hanya karena ia belum sempat ke kasir.
- **MVP tidak punya jaring pengaman untuk salah input.** Karena void ditunda, satu-satunya penjagaan adalah batas 1–10 dan tampilan konfirmasi nomor HP serta nama member sebelum menyimpan. Ini konsekuensi yang diterima secara sadar, dan alasan void menjadi kandidat fitur berikutnya yang paling mendesak.
- **Risiko utama yang diterima**: nomor HP yang diketik sendiri bukan bukti identitas. PIN menahan orang iseng, bukan penyerang serius, dan Admin memegang kunci semua akun karena hanya Admin yang bisa mereset PIN (ADR-0001, ADR-0007). Ini keputusan sadar, bukan kelalaian; kalau model ancaman berubah, ADR-0001 harus ditinjau ulang.
- **Repo harus publik** agar GitHub Pages tetap gratis, sehingga seluruh kode dan bentuk API terbaca siapa pun (ADR-0008). Keamanan harus bergantung pada pemeriksaan izin di server, bukan pada ketidakjelasan kode. Spreadsheet ID dan konfigurasi sensitif disimpan di Script Properties.
- **Pertanyaan terbuka yang tidak memblokir**: berapa lama data member terhapus disimpan sebelum dibersihkan. Perlu diputuskan sebelum peluncuran, bukan sebelum implementasi.
- **Verifikasi Google Sign-In untuk Admin** tetap membutuhkan verifikasi ID token terhadap JWKS, meskipun jalur ID token sudah dilepas untuk member. Ini sisa pekerjaan dari ADR-0001 yang tidak boleh ikut terhapus saat implementasi.
- **Batasan platform yang perlu diingat saat implementasi**: eksekusi maksimal 6 menit, tidak ada transaksi database, dan pembacaan seluruh sheet makin lambat seiring pertumbuhan. Bila `Purchases` membesar, agregasi saldo perlu dipindahkan ke pembacaan bertarget, dan itu perubahan yang harus punya ADR sendiri.
