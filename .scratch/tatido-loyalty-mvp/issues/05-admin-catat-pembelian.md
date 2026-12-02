# 05: Admin mencatat pembelian 1–10 stamp

**What to build:** Seorang **Admin** mencari seorang **Member** berdasarkan nomor HP, melihat nomor dan nama yang dipilih (supaya tidak memberi stamp ke orang yang salah), lalu mencatat **Pembelian** dengan jumlah stamp 1 sampai 10. Setelah disimpan, Admin langsung melihat huruf TATIDO yang baru dihasilkan. Member itu, saat membuka aplikasinya, melihat hurufnya bertambah — termasuk bila satu pembelian melintasi batas siklus, misalnya mulai di D dengan 3 stamp menghasilkan D, O, lalu T pada siklus berikutnya.

**Blocked by:** 02, 04

**Status:** selesai

- [x] Admin mencari member berdasarkan nomor HP dan memilihnya dengan konfirmasi nomor serta nama
- [x] Pembelian dicatat dengan jumlah 1–10; jumlah 0, 11, pecahan, atau bukan angka ditolak server
- [x] Pembelian tersimpan sekali dan tidak pernah diubah setelah ditulis
- [x] Progres dan huruf TATIDO dihitung dari `SUM(jumlah_stamp)`, bukan dari jumlah baris
- [x] Pembelian bernilai lebih dari satu menempati huruf berurutan dan dapat melintasi batas siklus
- [x] Saldo reward naik satu setiap total stamp melewati kelipatan enam
- [x] Admin melihat huruf yang dihasilkan segera setelah menyimpan
- [x] Member melihat progres terbaru saat membuka aplikasi
- [x] Tes mencakup batas 1–10, penomoran huruf lintas siklus, dan perhitungan saldo

**Bukti:** Admin mencari member lewat nomor HP (bentuk apa pun), melihat nama dan nomor sebelum mencatat, lalu mencatat 1-10 stamp. Jumlah 0, 11, pecahan, dan teks ditolak server. Huruf dihitung dari total sebelum dan sesudah, jadi pembelian yang melewati batas siklus mengembalikan D, O, T. Form admin di web/admin.html menampilkan huruf yang baru dihasilkan.
