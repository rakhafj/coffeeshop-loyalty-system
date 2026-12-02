# Skrip terikat pada spreadsheet, tetapi resolusi spreadsheet tetap menyediakan jalur `openById`

Skrip ini adalah project Apps Script yang terikat pada Spreadsheet Tatido. Terikat dipilih karena pemilik kedai akhirnya mengelola sheet `Admins` dan data mentah langsung dari spreadsheet, dan karena `clasp` bisa meng-clone skrip terikat. Namun konteks eksekusinya berbeda-beda, dan perbedaan itu menentukan cara spreadsheet harus ditemukan.

Saat dijalankan dari editor, menu, atau dialog, `SpreadsheetApp.getActiveSpreadsheet()` mengembalikan spreadsheet induk, sehingga `SPREADSHEET_ID` tidak diperlukan. Saat dijalankan sebagai web app — dan aplikasi ini memang web app — tidak ada dokumen aktif, dan Apps Script menyatakan secara eksplisit bahwa method aktif tidak tersedia untuk web app. Memanggilnya menghasilkan `null`.

Karena itu adaptor penyimpanan mencoba `getActiveSpreadsheet()` lebih dulu, lalu jatuh ke `openById(SPREADSHEET_ID)`. Keduanya diperlukan: yang pertama agar skrip terikat bekerja tanpa konfigurasi saat dijalankan manual, yang kedua agar deployment web app benar-benar bisa membaca data.

**Considered Options**: hanya memakai `getActiveSpreadsheet()` (paling sederhana dan tampak benar untuk skrip terikat, tapi mengembalikan `null` di web app sehingga seluruh aplikasi gagal); hanya memakai `openById` seperti sebelumnya (bekerja di kedua konteks, tapi memaksa `SPREADSHEET_ID` diisi bahkan ketika skrip terikat sudah punya akses langsung); memakai skrip standalone (tidak bisa memakai menu spreadsheet atau fungsi kustom, dan pemilik kedai kehilangan cara membuka skrip dari dalam sheet).

**Consequences**: `SPREADSHEET_ID` tetap wajib diisi sebagai Script Property untuk deployment, meskipun skrip terikat. Dokumentasi penyiapan harus menyebut itu, kalau tidak orang akan mengira properti tersebut tidak diperlukan dan hanya menemukan kegagalan setelah deploy. Urutan percobaan juga berarti bila suatu saat skrip dijalankan dari konteks yang punya dokumen aktif lain, spreadsheet itu yang dipakai — hal ini diterima karena aplikasi hanya punya satu spreadsheet.

**Alasan kedua untuk terikat**: menu spreadsheet. Skrip terikat bisa memakai `getUi()` di `onOpen` untuk menambahkan menu `Tatido`, sehingga pemilik kedai dapat memeriksa sheet, membersihkan sesi kedaluwarsa, dan melihat ringkasan tanpa pernah membuka editor Apps Script. Kemampuan ini tidak tersedia pada skrip standalone.

**Batasan keamanan yang menyertainya**: siapa pun yang punya akses **lihat** ke spreadsheet juga bisa melihat isi sheet, termasuk nomor HP **Member**, email **Admin**, dan hash token di `Sessions`. Berbagi spreadsheet karena itu adalah batas kendali akses, bukan sekadar kenyamanan berbagi dokumen. Akses lihat tidak membolehkan perubahan data lewat API, karena semua otorisasi diperiksa di server, tetapi membaca data mentah tetap mungkin.
