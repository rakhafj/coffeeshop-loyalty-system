# Tatido Loyalty

Model domain untuk program loyalitas kedai kopi Tatido: **Member** mengumpulkan **Stamp** dari **Pembelian** yang dicatat **Admin**, lalu menukarnya dengan **Reward**.

## Language

**Member**:
Pengguna terdaftar yang mengumpulkan **Stamp** dan berhak atas **Reward**. Dikenali dari **Nomor HP**-nya, dan membuktikan dirinya dengan **PIN**.
_Avoid_: Customer, user, akun, pelanggan

**Nomor HP**:
Identitas seorang **Member**, dinormalisasi ke format `+62` dan unik di seluruh sistem. Bukan bukti kepemilikan — hanya kunci pencarian.
_Avoid_: No. telepon, kontak, WA

**PIN**:
Rahasia 4-6 digit milik seorang **Member**, diminta saat menerbitkan **Voucher**. Menahan penyalahgunaan iseng, bukan penyerangan serius.
_Avoid_: Password, sandi, kode

**Admin**:
Staf Tatido yang berwenang mencatat **Pembelian** dan mengesahkan **Voucher** saat hadiah diserahkan. Dikenali dari email Google-nya yang terdaftar, berbeda dari cara **Member** dikenali. Satu orang bisa berperan sebagai **Member** dan **Admin** sekaligus.
_Avoid_: Kasir, barista, superuser

**Pembelian**:
Transaksi di kedai yang dicatat oleh **Admin** dan memberi seorang **Member** sejumlah **Stamp**, antara satu sampai sepuluh. Satu **Pembelian** adalah satu baris, berapa pun jumlah **Stamp**-nya. Setiap entri **Admin** dianggap sah; tidak ada syarat nominal atau produk yang diperiksa sistem.
_Avoid_: Order, transaksi, invoice

**Stamp**:
Satu huruf dari urutan TATIDO yang diterima **Member** dari sebuah **Pembelian**. Tidak ada **Stamp** yang berdiri sendiri di luar sebuah **Pembelian**, dan satu **Pembelian** bisa menghasilkan beberapa **Stamp** sekaligus.
_Avoid_: Poin, point, stampel

**Siklus TATIDO**:
Enam **Stamp** berurutan (T-A-T-I-D-O) yang membentuk satu putaran penuh menuju **Reward**.
_Avoid_: Periode, batch, kartu

**Progres TATIDO**:
Posisi **Member** di dalam **Siklus TATIDO**, dinyatakan sebagai jumlah **Stamp** pada siklus berjalan (0 sampai 5 sebelum siklus selesai).
_Avoid_: Counter, level

**Reward**:
Hadiah yang menjadi hak **Member** setiap kali menyelesaikan satu **Siklus TATIDO**.
_Avoid_: Hadiah, gift, voucher (lihat **Voucher**)

**Saldo Reward**:
Banyaknya **Reward** yang sudah menjadi hak **Member** tetapi belum ditukar. Satu **Reward** setara satu claim item. Selalu dihitung dari **Pembelian** dan **Voucher** yang ada, bukan angka tersimpan, dan tidak pernah negatif karena **Penukaran Reward** ditolak saat saldo kurang dari satu.
_Avoid_: Claim item, poin reward, kredit

**Penukaran Reward**:
Tindakan **Member** mengubah satu **Saldo Reward** menjadi satu **Voucher**. Ditolak selama **Saldo Reward** kurang dari satu.
_Avoid_: Claim, redeem, klaim

**Voucher**:
Kode sekali-pakai yang terbit dari satu **Penukaran Reward** dan diserahkan kepada **Member** sebagai bukti hak atas satu **Reward**. Tidak punya masa berlaku. Berada dalam salah satu dari dua keadaan: terbit atau disahkan; perpindahan hanya mungkin dari terbit ke disahkan, sekali, dan tidak bisa kembali.
_Avoid_: Kupon, kode promo, token

**Pengesahan Voucher**:
Tindakan **Admin** menandai **Voucher** sebagai disahkan saat hadiah diserahkan. Setelah disahkan, **Reward** dianggap benar-benar terpakai dan **Voucher** tidak berubah lagi.
_Avoid_: Redeem, tukar, klaim
