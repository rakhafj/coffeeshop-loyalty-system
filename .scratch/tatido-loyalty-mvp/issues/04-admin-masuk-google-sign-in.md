# 04: Admin masuk dengan Google Sign-In

**What to build:** Seorang **Admin** membuka panel admin dan masuk dengan Google Account. Server memverifikasi ID token Google yang dikirim (signature terhadap JWKS, `aud`, dan `exp`), lalu mencocokkan emailnya dengan sheet `Admins`. Email yang terdaftar bisa masuk dan melihat nama serta perannya. Email yang tidak terdaftar ditolak dengan pesan bahwa akunnya tidak punya akses, bukan dengan pesan yang membocorkan apakah email itu ada di sistem.

**Blocked by:** 01

**Status:** selesai

- [x] ID token Google diverifikasi terhadap JWKS; token dengan signature salah, `aud` salah, atau kedaluwarsa ditolak
- [x] Email yang tidak ada di sheet `Admins` (atau berstatus tidak aktif) ditolak aksesnya
- [x] Admin yang sah bisa memanggil aksi admin; member biasa tidak bisa
- [x] Setiap permintaan admin membawa ID token sendiri; tidak ada sesi admin terpisah
- [x] Verifikasi token berada di adaptor, bukan di inti domain; inti domain hanya menerima email Admin yang sudah terverifikasi
- [x] Mengubah sheet `Admins` langsung berlaku tanpa deploy ulang
- [x] Tes mencakup penolakan token tidak sah dan penolakan email tidak terdaftar

**Bukti:** ID token diverifikasi adaptor (signature terhadap JWKS via x5c, aud, iss, exp, email_verified). Email dicocokkan dengan sheet Admins dan dibaca ulang setiap request, jadi perubahan langsung berlaku. Setiap aksi admin membawa id_token sendiri; tidak ada sesi admin. Email tidak terdaftar dan tidak aktif memberi pesan yang sama. 8 tes domain untuk pencocokan admin; verifikasi token berada di adaptor dan tidak menyentuh inti domain.
