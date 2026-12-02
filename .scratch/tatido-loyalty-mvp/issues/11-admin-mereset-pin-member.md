# 11: Admin mereset PIN member

**What to build:** Seorang **Member** datang ke kedai karena lupa PIN-nya. **Admin** membuka detail member itu di panel dan mereset PIN-nya. Sistem membuat PIN baru dan menampilkannya sekali di layar Admin untuk diserahkan langsung kepada member. Setelah itu layar tidak lagi menampilkan PIN tersebut, sehingga PIN tidak tersimpan di tempat yang bisa dibaca orang lain.

**Blocked by:** 02, 04

**Status:** ready-for-agent

- [ ] Admin dapat mereset PIN seorang member dari detail member
- [ ] Sistem membuat PIN baru yang acak dan sah
- [ ] PIN baru ditampilkan sekali, dan tidak bisa ditampilkan lagi setelah Admin meninggalkan layar itu
- [ ] Setelah reset, member dapat masuk dengan PIN baru; PIN lama tidak berlaku
- [ ] Reset PIN tidak mengubah progres, saldo, maupun voucher member
- [ ] Reset PIN hanya bisa dilakukan Admin yang terverifikasi
- [ ] Tes memastikan PIN baru tidak tersimpan dalam bentuk mentah
