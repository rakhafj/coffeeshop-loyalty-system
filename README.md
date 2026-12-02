# Tatido Loyalty

Aplikasi loyalitas kedai kopi Tatido di atas Google Sheets dan Google Apps Script.

Konsep dan istilah dijelaskan di [GLOSSARY.md](GLOSSARY.md). Keputusan arsitektur ada di [docs/adr](docs/adr/), dan rencana kerja ada di [docs/specs](docs/specs/).

## Struktur

```
src/domain/      inti domain murni: tanpa SpreadsheetApp, bisa diuji di Node
src/adapters/    satu-satunya kode yang menyentuh API Google
src/api/         parsing request dan pembentukan respons
src/main.gas.js  titik masuk doGet/doPost dan pemasangan sheet
web/             frontend statis (GitHub Pages)
tests/           tes inti domain lewat seam yang sama
scripts/         build bundle dan smoke test
```

Inti domain tidak mengimpor API Google. Semua dependensi platform disuntikkan, sehingga aturan bisnis bisa diuji tanpa Apps Script.

## Pengembangan

```bash
npm install
npm test          # tes inti domain
npm run build     # bundel ke dist/apps-script/Code.gs
node scripts/smoke-gas.mjs   # jalankan bundle hasil build dengan global Apps Script tiruan
```

`npm install` membutuhkan dev dependencies. Jika environment menetapkan `NODE_ENV=production`, jalankan `npm install --include=dev`.

## Penyiapan sekali jalan

Langkah-langkah ini butuh akses ke akun Google pemilik dan tidak bisa diotomatiskan dari repo:

1. Buat Spreadsheet kosong, salin ID-nya dari URL.
2. Buat project Apps Script (`clasp create --type webapp`), lalu isi `scriptId` di `.clasp.json` (contoh ada di `.clasp.json.example`).
3. Di Apps Script, buka Project Settings → Script Properties, tambahkan `SPREADSHEET_ID` berisi ID dari langkah 1.
4. Jalankan `npm run build && npx clasp push`.
5. Dari editor Apps Script, jalankan fungsi `provisionSheets` sekali untuk membuat kelima sheet.
6. Deploy sebagai Web App (Execute as: Me, Who has access: Anyone) dan salin URL deployment.
7. Isi `data-api-url` pada `<body>` di `web/index.html` dengan URL deployment itu.
8. Isi sheet `Admins` dengan email Admin pertama.

## Deploy

Deploy berjalan lewat GitHub Actions: tes, build, `clasp push`, deploy versi, dan publikasi frontend ke GitHub Pages. Butuh secret `CLASPRC_JSON` berisi isi `~/.clasprc.json` hasil `npx clasp login`.

Repo harus publik agar GitHub Pages tetap gratis. Karena itu kode dan bentuk API terbaca siapa pun; keamanan bergantung pada pemeriksaan izin di server, bukan pada ketidakjelasan kode. Spreadsheet ID disimpan di Script Properties, bukan di repo.
