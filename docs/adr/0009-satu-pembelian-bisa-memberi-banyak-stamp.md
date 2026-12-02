# Satu Pembelian dapat memberi lebih dari satu Stamp

Awalnya **Pembelian** diasumsikan memberi tepat satu **Stamp**. Nyatanya satu transaksi bisa bernilai beberapa **Stamp**, jadi hubungannya berubah menjadi satu **Pembelian** ke banyak **Stamp**: jumlahnya disimpan sebagai kolom pada satu baris **Pembelian**, bukan sebagai baris terpisah per **Stamp**. Jumlah dibatasi 1–10 dan diperiksa di server, bukan hanya di form.

**Considered Options**: satu baris per **Stamp** dengan ID transaksi bersama (hubungan 1:1 tetap utuh, tapi sheet membengkak tiga kali lipat dan menuntut konsep grup transaksi yang tidak dibutuhkan MVP); tanpa batas atas (salah ketik seperti 500 langsung merusak **Saldo Reward**, dan karena MVP belum punya mekanisme koreksi, kesalahan itu permanen).

**Consequences**: **Stamp** tidak lagi bisa dipetakan satu-satu ke **Pembelian**, sehingga "total **Stamp**" dihitung dari `SUM(jumlah)`, bukan dari `COUNT(baris)`. Satu **Pembelian** bisa melintasi batas **Siklus TATIDO** — misalnya memberi huruf O yang menutup satu siklus sekaligus T pada siklus berikutnya — sehingga huruf hanya bisa ditentukan saat pembacaan, tidak saat pencatatan. Batas 1–10 adalah penjagaan utama terhadap salah input selama mekanisme koreksi belum ada, dan batas itu harus sama di server maupun di form.
