# Source code di GitHub, deploy lewat clasp dan GitHub Actions

Repo GitHub adalah sumber kebenaran untuk seluruh kode Apps Script. `clasp` menjembatani repo ke project Apps Script (`clasp push` / `clasp pull`), dan GitHub Actions menjalankan `clasp push` diikuti deploy versi baru setiap ada push ke `main`. Kredensial clasp disimpan sebagai repository secret.

**Considered Options**: `clasp push` manual dari laptop (deploy bergantung pada satu orang, tidak ada jejak otomatis); menulis langsung di editor Apps Script dengan GitHub hanya sebagai arsip (GitHub jadi cermin, bukan sumber kebenaran, dan review lewat PR tidak mungkin).

**Consequences**: Ada dua arah sinkronisasi yang bisa bertabrakan — perubahan yang dibuat langsung di editor Apps Script akan tertimpa oleh `clasp push` berikutnya, jadi editor online tidak boleh dipakai untuk mengedit. Spreadsheet dan project Apps Script tidak ikut ter-versi; hanya kode yang di GitHub.
