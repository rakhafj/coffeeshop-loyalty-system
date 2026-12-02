# 04: Admin masuk dengan Google Sign-In

**What to build:** Seorang **Admin** membuka panel admin dan masuk dengan Google Account. Server memverifikasi ID token Google yang dikirim (signature terhadap JWKS, `aud`, dan `exp`), lalu mencocokkan emailnya dengan sheet `Admins`. Email yang terdaftar bisa masuk dan melihat nama serta perannya. Email yang tidak terdaftar ditolak dengan pesan bahwa akunnya tidak punya akses, bukan dengan pesan yang membocorkan apakah email itu ada di sistem.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] ID token Google diverifikasi terhadap JWKS; token dengan signature salah, `aud` salah, atau kedaluwarsa ditolak
- [ ] Email yang tidak ada di sheet `Admins` (atau berstatus tidak aktif) ditolak aksesnya
- [ ] Admin yang sah bisa memanggil aksi admin; member biasa tidak bisa
- [ ] Setiap permintaan admin membawa ID token sendiri; tidak ada sesi admin terpisah
- [ ] Verifikasi token berada di adaptor, bukan di inti domain; inti domain hanya menerima email Admin yang sudah terverifikasi
- [ ] Mengubah sheet `Admins` langsung berlaku tanpa deploy ulang
- [ ] Tes mencakup penolakan token tidak sah dan penolakan email tidak terdaftar
