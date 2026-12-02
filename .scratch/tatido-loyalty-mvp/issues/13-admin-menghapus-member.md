# 13: Admin menghapus member

**What to build:** Seorang **Member** meminta datanya dihapus langsung ke pemilik kedai, bukan lewat aplikasi. **Admin** membuka detail member itu dan menjalankan penghapusan. Hasilnya sama persis dengan penghapusan oleh member sendiri: nomor HP dan nama dianonimkan, member tidak bisa masuk lagi, tetapi pembeliannya tetap terhitung di statistik. Logika anonimisasi dipakai ulang dari ticket 12, tidak diduplikasi.

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] Admin dapat menghapus member dari panel dengan hasil yang sama seperti member menghapus akunnya sendiri
- [ ] Nomor HP dan nama member yang dihapus tidak lagi tersimpan dalam bentuk asli
- [ ] Member yang sudah dihapus tidak muncul sebagai member aktif di daftar
- [ ] Total stamp yang telah diberikan tidak berubah setelah penghapusan
- [ ] Logika anonimisasi berada di satu tempat dan dipakai oleh kedua jalur penghapusan
- [ ] Penghapusan hanya bisa dilakukan Admin yang terverifikasi
- [ ] Tes memastikan kedua jalur penghapusan menghasilkan keadaan akhir yang identik
