# Admin tetap memakai Google Sign-In, terpisah dari autentikasi Member

**Member** masuk dengan nomor HP, tapi **Admin** tidak. Panel admin tetap dilindungi Google Sign-In, dan hanya email yang terdaftar di sheet `Admins` yang dianggap **Admin**. Dua jalur autentikasi ini sengaja berbeda karena risikonya berbeda: menebak nomor HP orang lain hanya merugikan satu **Member**, sedangkan masuk sebagai **Admin** berarti bisa mencetak **Stamp** dan mengesahkan **Voucher** tanpa batas.

**Considered Options**: PIN bersama untuk panel admin (tidak bisa diketahui siapa **Admin** yang mencatat sebuah **Pembelian**, sehingga audit hilang); URL rahasia (bukan autentikasi — begitu tautan tersebar, panel terbuka untuk siapa pun); nomor HP juga untuk **Admin** (menyamakan tingkat keamanan dua peran yang risikonya tidak setara).

**Consequences**: Implementasi memuat dua mekanisme masuk yang berbeda. Email **Admin** adalah satu-satunya kredensial yang benar-benar terverifikasi di sistem ini, dan sheet `Admins` menjadi sumber otorisasi yang harus diperlakukan sebagai data sensitif.
