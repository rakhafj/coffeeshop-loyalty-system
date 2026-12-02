# Identitas Member adalah nomor HP dengan PIN buatan sendiri

Member tidak memakai Google Sign-In. Saat pertama kali mendaftar, Member memasukkan nomor HP dan membuat PIN 4-6 digit; nomor HP itu menjadi identitas, dan PIN diminta setiap kali Member menerbitkan **Voucher**. Nomor dinormalisasi ke format `+62` sebelum disimpan, dan satu nomor hanya boleh dimiliki satu **Member**.

**Considered Options**: ID token Google yang diverifikasi terhadap JWKS (jalan, tapi menuntut Google Identity Services di frontend — merepotkan bila frontend disajikan lewat iframe HtmlService); nomor HP tanpa verifikasi apa pun (siapa pun yang tahu nomor orang lain bisa menerbitkan **Voucher** atas namanya); OTP via SMS (berbayar, bertentangan dengan constraint gratis) atau via email (tetap menuntut email).

**Consequences**: Nomor HP yang diketik sendiri bukan bukti identitas — PIN hanya menahan orang iseng, bukan penyerang yang serius. Penjagaan sesungguhnya ada di meja kasir: **Admin** wajib memeriksa **Voucher** dan menandainya sebagai disahkan. **Member** yang lupa PIN perlu jalur pemulihan yang harus diputuskan terpisah. Mengganti nomor HP berarti kehilangan progres, karena tidak ada identitas lain untuk memindahkannya.
