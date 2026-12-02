# Koreksi Pembelian ditunda ke fitur berikutnya; transaksi hanya bisa ditambah

MVP tidak punya mekanisme koreksi. **Pembelian** hanya bisa dicatat, tidak bisa dibatalkan, diubah, atau dihapus. Salah input diperbaiki di luar sistem bila benar-benar diperlukan, dan konsekuensinya diterima sebagai risiko operasional. Ini keputusan lingkup, bukan keputusan bahwa koreksi tidak penting: mekanisme koreksi akan dibangun sebagai fitur berikutnya.

**Considered Options**: mencatat **Pembatalan Pembelian** sejak awal (desain yang dipilih sebelumnya: baris tidak pernah dihapus, efek dibatalkan lewat entri pembalik — ditunda karena menambah satu sheet, satu alur admin, dan satu rangkaian kasus tepi di sekitar **Voucher** yang belum tentu dibutuhkan sebelum program berjalan); mengizinkan Admin menghapus baris **Pembelian** (ditolak permanen: merusak riwayat dan membuat **Stamp** bisa hilang tanpa jejak).

**Consequences**: Karena tidak ada pembatalan, **Saldo Reward** tidak akan pernah turun dan **tidak akan pernah negatif** — aturan saldo negatif yang sempat dirancang tidak berlaku. Saat koreksi dibangun nanti, ADR ini digantikan oleh ADR baru yang mengembalikan prinsip append-only, dan skema perlu ditambah sheet pembatalan pada saat itu. Sampai itu terjadi, satu-satunya penjagaan terhadap salah input adalah ketelitian **Admin**.
