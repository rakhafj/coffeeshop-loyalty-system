# Penghapusan akun bersifat soft delete dengan anonimisasi

"Menghapus akun" tidak boleh menghapus **Pembelian**, karena statistik Admin ("total stamp yang telah diberikan") dan dasar penerbitan **Voucher** akan ikut hilang. Sebaliknya, menghapus hanya identitas pribadi membuat janji privasi jadi kosong. Kita menandai **Member** sebagai terhapus, mengganti nomor HP dan namanya dengan nilai anonim, dan membiarkan **Pembelian** tetap ada sebagai angka tanpa pemilik yang dapat dikenali.

**Considered Options**: hard delete seluruh baris (statistik historis dan audit rusak); soft delete tanpa anonimisasi (data pribadi tetap tersimpan, "hapus akun" tidak berarti apa-apa).

**Consequences**: Nomor HP asli tidak bisa dipulihkan setelah penghapusan. Mendaftar ulang dengan nomor yang sama akan membuat **Member** baru dengan progres dari nol. Agregat historis tetap utuh dan tidak bisa dipakai untuk mengidentifikasi orang.
