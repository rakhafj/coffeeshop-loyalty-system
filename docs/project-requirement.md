# Tatido Loyalty App

Saya ingin membangun aplikasi loyalty member untuk coffee shop bernama **Tatido** menggunakan **Google Apps Script** dan **Google Sheets** agar bisa dijalankan gratis tanpa biaya infrastruktur.

Istilah di dokumen ini mengikuti [GLOSSARY.md](../GLOSSARY.md). Keputusan yang sudah dikunci beserta alasannya ada di [docs/adr](./adr/).

## Customer Flow

- Customer scan QR code di toko. QR berisi tautan statis ke web app; tidak membawa identitas atau data transaksi.
- Customer memasukkan **Nomor HP** dan **PIN**.
- Jika nomor belum terdaftar, akun member dibuat otomatis dengan PIN yang diisi customer saat itu.
- Setelah masuk, customer melihat dashboard member.
- Member tidak memakai Google Account. Google Sign-In hanya dipakai oleh Admin.

## Loyalty System

Tatido memiliki sistem stamp digital berdasarkan huruf dari nama:

T → A → T → I → D → O

- Setiap pembelian yang dicatat Admin memberikan 1 sampai 10 stamp, sesuai jumlah yang diisi Admin. Batas ini diperiksa di server.
- Stamp diberikan berurutan sesuai progres customer, satu huruf per stamp.
- Contoh pembelian bernilai 1 stamp:
  - Pembelian 1 = T
  - Pembelian 2 = A
  - Pembelian 3 = T
  - Pembelian 4 = I
  - Pembelian 5 = D
  - Pembelian 6 = O
- Contoh pembelian bernilai 3 stamp: satu transaksi langsung memberi T, A, T sekaligus.
- Satu pembelian bisa melintasi batas siklus. Pembelian bernilai 3 stamp saat progres sudah di D memberi D, O, lalu T pada siklus berikutnya.
- Setelah seluruh huruf TATIDO terkumpul, customer mendapat 1 claim item (1 reward).
- Setiap kali siklus TATIDO selesai, progres otomatis kembali mulai dari huruf T. Progres berjalan saat siklus selesai, bukan saat reward ditukar.
- Reward tidak hangus dan tidak dibatasi waktu. Stamp tidak pernah hangus.
- Pembelian ke-7 dan seterusnya tetap memberi stamp. Reward menumpuk (carry over): saldo reward = `floor(total stamp / 6) − jumlah voucher yang sudah terbit`, di mana total stamp = `SUM(jumlah)` atas seluruh pembelian.
- Penukaran reward dilakukan di aplikasi: satu reward menjadi satu **Voucher** berisi kode sekali-pakai.
- Voucher disahkan Admin di kasir saat hadiah diserahkan. Reward baru dianggap benar-benar terpakai setelah voucher disahkan.
- Voucher tidak punya masa berlaku.
- Voucher hanya berpindah dari terbit ke disahkan, sekali, dan tidak bisa dibatalkan atau dikembalikan.
- Saldo reward tidak pernah negatif; penukaran ditolak selama saldo kurang dari satu.
- MVP belum punya mekanisme koreksi pembelian. Pembelian hanya bisa ditambah. Koreksi (void) direncanakan sebagai fitur berikutnya.

## Customer Features

- Masuk dengan nomor HP dan PIN
- Melihat progress stamp TATIDO
- Melihat jumlah stamp yang dimiliki
- Melihat saldo reward yang tersedia
- Melihat riwayat pembelian
- Melihat riwayat claim reward
- Claim reward menjadi voucher
- Melihat voucher aktif beserta kodenya
- Mengubah PIN
- Hapus akun sendiri (soft delete + anonimisasi nomor HP dan nama)

## Admin Features

- Masuk dengan Google Account yang terdaftar di sheet `Admins`
- Melihat total member
- Melihat seluruh member
- Mencari member berdasarkan nomor HP
- Melihat riwayat pembelian member
- Melihat total stamp yang telah diberikan
- Melihat riwayat claim reward
- Menambah transaksi/pembelian member
- Mengesahkan voucher saat hadiah diserahkan
- Mereset PIN member (dilakukan saat member hadir di toko)
- Menghapus member (soft delete + anonimisasi)

## Technical Constraints

- Database menggunakan Google Sheets
- Backend menggunakan Google Apps Script, diekspos sebagai API JSON
- Frontend statis (HTML/CSS/JS) di GitHub Pages, terpisah dari Apps Script
- Authentication member menggunakan nomor HP + PIN; authentication admin menggunakan Google Sign-In
- Deploy menggunakan GitHub Actions: `clasp push` untuk kode Apps Script, Pages untuk frontend
- Repo harus publik agar GitHub Pages tetap gratis
- Sebisa mungkin menggunakan layanan gratis Google

## Keputusan yang Sudah Dikunci

| Topik | Keputusan | ADR |
|---|---|---|
| Identitas member | Nomor HP ternormalisasi `+62`, unik, + PIN buatan sendiri | [0001](./adr/0001-identitas-member-nomor-hp-dan-pin.md) |
| Identitas admin | Google Sign-In + allowlist email di sheet `Admins` | [0002](./adr/0002-admin-tetap-google-sign-in.md) |
| Hapus akun | Soft delete + anonimisasi, pembelian tetap tersimpan | [0003](./adr/0003-hapus-akun-soft-delete-anonimisasi.md) |
| Koreksi pembelian | Ditunda ke fitur berikutnya; MVP hanya bisa menambah pembelian | [0004](./adr/0004-koreksi-pembelian-ditunda.md) |
| Deploy | GitHub sebagai sumber kebenaran, `clasp` + GitHub Actions | [0005](./adr/0005-deploy-lewat-clasp-dan-github-actions.md) |
| Saldo reward | Dihitung dari data mentah, bukan disimpan | [0006](./adr/0006-saldo-reward-dihitung-bukan-disimpan.md) |
| Lupa PIN | Reset oleh Admin saat member hadir | [0007](./adr/0007-pemulihan-pin-hanya-lewat-admin.md) |
| Frontend hosting | Statis di GitHub Pages, Apps Script sebagai API | [0008](./adr/0008-frontend-statis-github-pages.md) |
| Jumlah stamp | 1–10 per pembelian, satu baris | [0009](./adr/0009-satu-pembelian-bisa-memberi-banyak-stamp.md) |
| Sesi member | Token di `sessionStorage`, 30 menit tanpa perpanjangan, PIN diulang saat menukar reward | [0010](./adr/0010-token-sesi-di-sessionstorage.md) |

## Pertanyaan yang Masih Terbuka

Tidak ada yang tersisa yang memblokir desain skema data dan API.

1. **Berapa lama data member yang sudah dihapus disimpan?** Anonimisasi menghapus identitas, tetapi baris pembelian tetap ada selamanya. Ini tidak memblokir pembangunan, tapi perlu keputusan sebelum diluncurkan.

## Yang Ingin Dibangun

1. Arsitektur aplikasi.
2. Struktur Google Sheets yang optimal.
3. Desain API Google Apps Script.
4. Flow authentication (member: nomor HP + PIN; admin: Google Sign-In).
5. Data model yang sederhana dan scalable.
6. Folder structure project.
7. Implementasi MVP yang bisa langsung dibangun.
