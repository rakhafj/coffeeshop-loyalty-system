# Spec: Koreksi Transaksi (Pembatalan Pembelian dan Voucher)

> **Catatan publikasi**: spec ini ditulis ke `docs/specs/` karena tidak ada issue tracker yang terkonfigurasi — repo belum punya remote, `gh` tidak terpasang, dan kosakata label triage tidak tersedia. Label `ready-for-agent` karena itu tidak diterapkan.
>
> **Catatan status**: fitur ini sengaja ditunda di ADR-0004 dan dinyatakan *Out of Scope* di spec-0001. Spec ini adalah spec untuk fitur berikutnya, bukan revisi MVP. Saat fitur ini dibangun, ADR-0004 harus digantikan ADR baru yang mengembalikan prinsip append-only, dan istilah **Pembatalan Pembelian** serta **Pembatalan Voucher** harus dikembalikan ke GLOSSARY.md.

Istilah mengikuti [GLOSSARY.md](../../GLOSSARY.md). Keputusan yang mengikat ada di [docs/adr](../adr/).

## Problem Statement

Admin Tatido mencatat **Pembelian** lewat panel admin, dan saat ini tidak ada cara memperbaiki kesalahan apa pun setelah tombol simpan ditekan. Salah pilih member, dobel klik, atau salah ketik jumlah menjadi permanen: **Stamp** yang seharusnya tidak ada tetap masuk, **Saldo Reward** tetap naik, dan satu-satunya jalan keluar adalah mengedit Google Sheets secara manual.

Cara manual itu buruk dengan tiga alasan. Pertama, tidak ada jejak siapa yang mengubah apa, sehingga enam bulan kemudian tidak ada yang bisa menjelaskan mengapa progres seorang **Member** berbeda dari ingatannya. Kedua, mengedit sheet langsung bisa merusak invarian yang diandalkan kode — misalnya mengurangi `jumlah_stamp` pada baris yang sudah menghasilkan **Voucher**, tanpa ada yang tahu **Saldo Reward** sekarang negatif. Ketiga, pemilik kedai tidak bisa mengawasi, karena perbaikan terjadi di luar sistem.

Beban ini akan terus bertambah seiring jumlah transaksi. Semakin lama fitur ini tidak ada, semakin banyak kesalahan yang menumpuk di data yang justru menjadi dasar pemberian hadiah.

## Solution

Admin dapat **membatalkan** sebuah **Pembelian** beserta alasannya, dan dapat **membatalkan** sebuah **Voucher** yang belum disahkan. Pembatalan tidak pernah menghapus baris: efeknya dicatat sebagai entri pembalik, sehingga riwayat tetap utuh dan bisa diaudit.

Member melihat pembatalan itu di riwayatnya, sehingga ia tidak mengira stamp-nya hilang tanpa sebab. Progres dan saldo dihitung ulang dari data yang sudah memperhitungkan pembatalan.

Fitur ini juga menutup celah yang selama ini disembunyikan: pembatalan bisa membuat **Saldo Reward** turun di bawah jumlah **Voucher** yang sudah terbit. Karena itu **Voucher** mendapat keadaan ketiga, `batal`, yang hanya bisa dicapai dari `terbit`. **Voucher** yang sudah disahkan tidak bisa dibatalkan, karena hadiahnya sudah berpindah tangan.

## User Stories

### Admin — membatalkan Pembelian

1. Sebagai Admin, saya ingin membatalkan sebuah Pembelian beserta alasannya, sehingga salah pilih member bisa diperbaiki tanpa mengedit sheet.
2. Sebagai Admin, saya ingin melihat konfirmasi berisi nomor HP, nama member, jumlah stamp, dan dampaknya pada progres sebelum membatalkan, sehingga saya tidak membatalkan transaksi yang salah untuk kedua kalinya.
3. Sebagai Admin, saya ingin sistem menolak pembatalan yang tidak menyebutkan alasan, sehingga setiap pembatalan bisa dijelaskan di kemudian hari.
4. Sebagai Admin, saya ingin melihat siapa yang membatalkan dan kapan, sehingga saya bisa menelusuri bila ada yang menyalahgunakan wewenang ini.
5. Sebagai Admin, saya ingin pembatalan bersifat total atas satu Pembelian, sehingga tidak ada angka yang berubah setengah-setengah dan koreksi jumlah dilakukan dengan membatalkan lalu mencatat ulang.
6. Sebagai Admin, saya ingin sistem menolak pembatalan kedua atas Pembelian yang sudah dibatalkan, sehingga satu transaksi tidak bisa mengurangi stamp dua kali.
7. Sebagai Admin, saya ingin baris Pembelian asli tetap ada setelah dibatalkan, sehingga saya masih bisa melihat apa yang sebenarnya terjadi.
8. Sebagai Admin, saya ingin melihat sebuah Pembelian yang sudah dibatalkan ditandai jelas di riwayat, sehingga saya tidak mengira catatannya hilang.

### Admin — membatalkan Voucher

9. Sebagai Admin, saya ingin membatalkan Voucher yang belum disahkan beserta alasannya, sehingga voucher yang tidak akan pernah dipakai tidak terus menahan saldo member.
10. Sebagai Admin, saya ingin sistem menolak pembatalan Voucher yang sudah disahkan, sehingga satu kesalahan input tidak berkembang menjadi kopi gratis kedua.
11. Sebagai Admin, saya ingin melihat Voucher yang batal ditandai jelas beserta alasannya, sehingga saya tahu kenapa kode itu tidak bisa dipakai.
12. Sebagai Admin, saya ingin sistem menolak pembatalan kedua atas Voucher yang sudah batal, sehingga keadaan voucher tidak bisa berubah bolak-balik.
13. Sebagai Admin, saya ingin sistem menolak upaya mengesahkan Voucher yang sudah batal, sehingga kode yang sudah dibatalkan benar-benar mati.
14. Sebagai Admin, saya ingin diberi tahu ketika sebuah pembatalan membuat saldo member menjadi kurang dari jumlah voucher yang masih terbit, sehingga saya sadar ada voucher lain yang harus saya tangani.

### Admin — memahami akibatnya

15. Sebagai Admin, saya ingin sistem memberi tahu lebih dulu bahwa pembatalan tidak bisa mengembalikan Voucher yang sudah disahkan, sehingga saya bisa memutuskan sebelum menekan tombol.
16. Sebagai Admin, saya ingin melihat saldo member yang negatif sebagai angka minus apa adanya, sehingga saya tahu ada stamp yang sudah terlanjur terpakai dan tidak menyangka aplikasinya rusak.
17. Sebagai Admin, saya ingin total stamp yang pernah saya berikan ikut turun setelah pembatalan, sehingga statistik mencerminkan stamp yang benar-benar sah.
18. Sebagai Admin, saya ingin melihat daftar pembatalan tersendiri, sehingga saya bisa meninjau kembali keputusan koreksi yang pernah dibuat.

### Member — melihat koreksi

19. Sebagai member, saya ingin melihat bahwa sebuah pembelian telah dibatalkan beserta alasannya, sehingga saya tidak mengira stamp saya hilang tanpa sebab.
20. Sebagai member, saya ingin melihat saldo reward saya setelah pembatalan, sehingga saya tahu berapa kopi gratis yang masih menjadi hak saya.
21. Sebagai member, saya ingin ditolak dengan pesan yang jelas ketika menukar reward sementara saldo saya negatif, sehingga saya tidak mengira aplikasinya rusak.
22. Sebagai member, saya ingin melihat voucher saya berstatus batal beserta alasannya, sehingga saya tidak mencoba memakainya di kasir.
23. Sebagai member, saya ingin progres dan saldo saya dihitung dari data yang sudah memperhitungkan pembatalan, sehingga angka di aplikasi cocok dengan keadaan sebenarnya.

### Pemilik kedai

24. Sebagai pemilik kedai, saya ingin setiap pembatalan tercatat beserta pelakunya, sehingga saya bisa mengawasi penggunaan wewenang koreksi.
25. Sebagai pemilik kedai, saya ingin pembatalan tidak pernah menghapus data, sehingga laporan keuangan kedai tetap bisa dipertanggungjawabkan.
26. Sebagai pemilik kedai, saya ingin pembatalan tidak bisa dilakukan diam-diam lewat edit sheet, sehingga satu-satunya jalan koreksi melewati sistem yang tercatat.

## Implementation Decisions

### Batas dan seam

- Fitur ini masuk ke **inti domain murni** yang sudah ada, pada seam yang sama dengan spec-0001. Tidak ada seam baru: seluruh perilaku baru berupa fungsi yang menerima data mentah dan mengembalikan hasil hitungan.
- Tidak ada dependensi platform baru. Adaptor penyimpanan hanya perlu satu kemampuan tambahan: menulis dan membaca baris pembatalan.

### Skema data

- Sheet baru **PurchaseCancellations**: `pembatalan_id`, `pembelian_id`, `alasan`, `dibatalkan_oleh`, `dibuat_pada`. Append-only, tidak pernah diubah setelah ditulis.
- Sheet **Vouchers** mendapat kolom tambahan: `dibatalkan_pada`, `dibatalkan_oleh`, `alasan_batal`; kolom `status` menerima nilai ketiga `batal`.
- `Purchases` tetap tidak berubah bentuknya dan tetap tidak pernah diubah setelah ditulis. Pembatalan hidup di sheet terpisah, bukan sebagai kolom status, supaya invarian "Pembelian tidak pernah berubah" tetap bisa dipegang.
- Satu `pembelian_id` hanya boleh muncul paling banyak satu kali di **PurchaseCancellations**. Ini dijaga saat penulisan, di dalam kunci.

### Model turunan

Angka-angka berikut menggantikan rumus di spec-0001. Semuanya tetap dihitung, tidak disimpan (ADR-0006):

```
total_stamp_efektif = SUM(jumlah_stamp) atas Purchases milik Member
                      yang tidak punya baris di PurchaseCancellations

saldo_reward = floor(total_stamp_efektif / 6)
             − COUNT(Vouchers milik Member WHERE status <> 'batal')

progres_tatido = total_stamp_efektif % 6
```

`saldo_reward` boleh bernilai negatif. Itu keadaan yang sah dan harus ditampilkan apa adanya kepada Admin, bukan dijepit ke nol.

### Mesin keadaan Voucher

Voucher melewati keadaan berikut, dan hanya transisi yang tercantum yang diizinkan. Semua transisi lain ditolak dengan kode kesalahan, bukan diabaikan diam-diam:

```
terbit  → disahkan   (sah, sekali)
terbit  → batal      (sah, sekali)
disahkan → apa pun   (ditolak)
batal    → apa pun   (ditolak)
```

Akibatnya, keputusan koreksi punya tenggat alami: selama **Voucher** masih `terbit`, kesalahan bisa diperbaiki; setelah `disahkan`, ia menjadi kerugian kedai yang tercatat dan tidak bisa dibatalkan sistem.

### Huruf TATIDO menjadi tidak stabil

Huruf TATIDO tetap **tidak disimpan** dan tetap diturunkan dari urutan pembelian pada saat pembacaan. Konsekuensinya harus diterima secara sadar: setelah sebuah **Pembelian** dibatalkan, huruf milik pembelian sesudahnya **bergeser**. Riwayat yang dibuka ulang bisa menampilkan penomoran berbeda dari yang dilihat member saat transaksi terjadi, meskipun `total_stamp_efektif` tetap benar.

Alternatifnya adalah menyimpan huruf di setiap baris pembelian. Itu membuat riwayat tampak stabil, tetapi membuka kemungkinan huruf melenceng dari total setelah koreksi, dan tidak ada cara mendeteksinya di Google Sheets. Konsistensi angka dinilai lebih penting daripada kestabilan tampilan.

### Aturan validasi di server

- Pembatalan **Pembelian** mensyaratkan `alasan` tidak kosong dan `pembelian_id` yang ada dan belum pernah dibatalkan.
- Pembatalan **Voucher** hanya sah dari status `terbit`; `disahkan` dan `batal` ditolak.
- Pembesahan **Voucher** hanya sah dari status `terbit`, sehingga `batal` tidak bisa dihidupkan kembali.
- Semua operasi pembatalan berjalan di dalam kunci yang sama dengan penulisan lain, sehingga dua Admin yang membatalkan transaksi yang sama tidak bisa menghasilkan dua baris pembatalan.
- Pembatalan tidak mensyaratkan saldo tetap positif. Sistem tidak boleh menolak pembatalan hanya karena hasilnya negatif — itu justru keadaan yang harus terlihat.

### Kontrak API

Dua aksi admin baru ditambahkan ke endpoint yang sudah ada, mengikuti bentuk respons yang sama dengan spec-0001:

- Batalkan pembelian: menerima `pembelian_id` dan `alasan`.
- Batalkan voucher: menerima `voucher_id` dan `alasan`.

Satu aksi admin yang ada berubah bentuk keluarannya, bukan namanya: detail member dan riwayat pembelian kini ikut menyertakan penanda pembatalan beserta alasannya, dan riwayat voucher menyertakan keadaan `batal`.

Kode kesalahan baru yang perlu stabil dan bisa diperiksa program:

- pembatalan ganda atas Pembelian yang sama
- pembatalan Voucher yang sudah disahkan
- pembatalan Voucher yang sudah batal
- pengesahan Voucher yang sudah batal
- alasan pembatalan kosong

### Dampak pada aksi yang sudah ada

- Penukaran reward ditolak ketika `saldo_reward` kurang dari satu, termasuk ketika negatif. Pesan untuk member harus membedakan "belum cukup" dari "saldo sedang negatif" agar tidak terasa seperti bug.
- Statistik admin "total stamp yang telah diberikan" kini dihitung dari `total_stamp_efektif`, bukan dari seluruh baris pembelian.

## Testing Decisions

Tes yang baik memeriksa perilaku yang bisa diamati dari luar modul, bukan susunan internalnya. Berikan input, periksa output. Tes tidak boleh mengunci nama fungsi privat, urutan pemanggilan, atau bentuk objek antara.

Yang diuji tetap **inti domain murni** pada seam yang sama dengan spec-0001 — satu seam, tanpa I/O. Tidak ada modul baru yang perlu seam sendiri; pembatalan hanyalah data tambahan yang masuk ke fungsi hitung yang sudah ada. Adaptor penyimpanan divalidasi lewat fake in-memory yang sama, ditambah satu perilaku baru: membaca himpunan pembelian yang dibatalkan.

Perilaku yang harus punya tes:

- `total_stamp_efektif` turun setelah pembelian dibatalkan, dan `progres_tatido` ikut berubah.
- Pembatalan yang menurunkan total dari 7 ke 5 menghasilkan `saldo_reward` negatif ketika sudah ada satu voucher tidak batal.
- `saldo_reward` negatif ditampilkan apa adanya, dan penukaran reward ditolak.
- Voucher `batal` tidak mengurangi saldo, sedangkan voucher `terbit` dan `disahkan` mengurangi.
- Mesin keadaan voucher: `terbit → disahkan` sah sekali; `terbit → batal` sah sekali; `disahkan → batal` ditolak; `batal → disahkan` ditolak; `batal → batal` ditolak.
- Pembatalan pembelian kedua atas transaksi yang sama ditolak.
- Pembatalan dengan alasan kosong ditolak.
- Penetapan huruf TATIDO setelah pembatalan mencerminkan pergeseran, dan tes menegaskan bahwa perilaku ini disengaja — bukan kebetulan.
- Dua jalur penghapusan member tetap menghasilkan total stamp yang sama setelah ada pembatalan.

Prior art: spec-0001 sudah menetapkan pola tes input-output untuk inti domain, dengan waktu dan id disuntikkan sebagai dependensi. Tes fitur ini mengikuti pola yang sama, bukan memperkenalkan gaya baru.

## Out of Scope

- **Pembatalan sebagian.** Koreksi jumlah dilakukan dengan membatalkan seluruh **Pembelian** lalu mencatat ulang.
- **Mengedit baris Pembelian.** Ditolak permanen: merusak riwayat dan membuat **Stamp** hilang tanpa jejak.
- **Membatalkan Voucher yang sudah disahkan.** Hadiah sudah berpindah tangan; ini kerugian yang dicatat, bukan kesalahan yang diperbaiki.
- **Pembatalan otomatis.** Sistem tidak memilih sendiri voucher mana yang harus dibatalkan ketika saldo menjadi negatif; keputusan itu tetap di tangan Admin.
- Pengembalian stamp sebagai entitas tersendiri. **Stamp** tetap tidak berdiri sendiri di luar **Pembelian**.
- Notifikasi ke member bahwa transaksinya dibatalkan.
- Batas waktu koreksi. Admin bisa membatalkan transaksi lama; yang membatasi hanya keadaan voucher.
- Menyimpan huruf TATIDO di baris pembelian agar riwayat stabil.

## Further Notes

- **ADR-0004 harus digantikan**, bukan dihapus tanpa jejak. ADR baru perlu mencatat bahwa prinsip append-only dikembalikan, dan menyebut pendekatan "batalkan lalu catat ulang" sebagai pilihan yang diambil alih-alih pembatalan sebagian maupun pengeditan baris.
- **ADR untuk mesin keadaan voucher perlu dibuat ulang.** Sebuah ADR tentang pembatalan voucher sempat ada dan dihapus saat fitur ini ditunda; keputusannya sekarang dihidupkan kembali dengan bentuk dua transisi sah, dan alasannya berbeda dari versi lama karena tidak ada pengesahan ulang.
- **GLOSSARY.md perlu ditambah dua istilah**: **Pembatalan Pembelian** dan **Pembatalan Voucher**, beserta definisi **Voucher** yang kembali ke tiga keadaan. Istilah-istilah ini sengaja dihapus saat fitur ditunda agar glosarium tidak memuat konsep yang belum ada.
- **Risiko yang harus diterima**: fitur ini memberi Admin wewenang mengurangi **Saldo Reward** member. Itu wewenang yang lebih besar daripada sekadar mencatat pembelian, dan tidak bisa diaudit sepenuhnya bila Admin bertindak curang terhadap data yang ia tulis sendiri. Pencatatan pelaku dan alasan adalah mitigasi, bukan pencegahan.
- **Urutan pengerjaan yang disarankan**: perluas model turunan lebih dulu (pembatalan pembelian dan saldo negatif), lalu mesin keadaan voucher, lalu antarmuka. Membalik urutan itu akan memaksa antarmuka menampilkan keadaan yang belum bisa dihitung.
