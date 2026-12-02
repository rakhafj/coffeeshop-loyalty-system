# Header sheet yang berbeda dilaporkan, tidak pernah diperbaiki otomatis

Aplikasi memeriksa kelima sheet pada request pertama. Kalau sebuah sheet ada tetapi headernya berbeda dari skema, sistem **tidak** menimpanya. Ia melaporkan sheet itu sebagai `drifted`, menampilkannya di menu Tatido di spreadsheet, dan membiarkan pemilik kedai yang memutuskan.

Alasannya adalah kehilangan data. Versi sebelumnya menimpa baris pertama ketika header tidak cocok. Karena data di bawahnya tidak ikut berubah, menambahkan satu kolom secara manual — hal yang wajar dilakukan pemilik kedai pada sheet `Admins` atau `Members` — membuat seluruh isi kolom bergeser satu posisi tanpa pesan apa pun. Pemilik tidak akan menyadarinya sampai ada laporan yang salah.

**Considered Options**: menimpa header agar selalu sesuai skema (terlihat rapi, tapi menghapus kolom tambahan milik pemilik dan menggeser makna data di bawahnya); membiarkan kolom tambahan di akhir (aman untuk kolom tambahan, tapi tetap salah bila kolomnya disisipkan di tengah atau dihapus, dan menyembunyikan masalah alih-alih melaporkannya); melaporkan dan membiarkan (dipilih).

**Consequences**: Setelah header berbeda, `sheetsReady` bernilai false dan aplikasi melaporkan keadaan itu alih-alih diam-diam "membereskan". Pemilik harus memperbaiki sheet secara manual atau mengganti nama sheet agar dibuat ulang. Menambah kolom secara sengaja pada skema berarti mengubah `src/domain/schema.js` juga, dan itu memang seharusnya menjadi keputusan sadar, bukan sampingan.
