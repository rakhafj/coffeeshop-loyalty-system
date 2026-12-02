# Saldo Reward dihitung dari data mentah, bukan disimpan

**Saldo Reward** tidak punya kolom sendiri. Nilainya selalu dihitung sebagai `floor(total Stamp / 6) − jumlah Voucher yang sudah terbit`. Alasannya bukan hanya kemungkinan data berubah, tetapi bahwa Google Sheets tidak punya transaksi: bila saldo disimpan sebagai kolom, setiap operasi harus meng-update dua tempat (baris **Pembelian**/**Voucher** dan kolom saldo) dan kegagalan di antara keduanya meninggalkan angka salah tanpa gejala apa pun.

**Considered Options**: kolom saldo di sheet `Members` yang di-update setiap pencatatan dan penukaran (pembacaan lebih cepat, tapi satu operasi yang terlewat atau gagal di tengah meninggalkan saldo salah permanen, dan tidak ada cara mendeteksinya).

**Consequences**: Setiap pembacaan progres atau saldo adalah agregasi atas **Pembelian** dan **Voucher** milik satu **Member**, bukan satu kali baca baris. **Pembelian** dan **Voucher** menjadi satu-satunya sumber kebenaran, dan setiap fitur baru yang menyentuh **Stamp** harus lewat agregasi yang sama. Seiring pertumbuhan data, biaya pembacaan ini naik; bila menjadi masalah, agregasi perlu dipindahkan ke pembacaan bertarget atau di-cache, dan itu perubahan yang layak punya ADR sendiri.
