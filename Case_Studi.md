**Judul:**  
Aplikasi Penyewaan Buku (User & Admin)

**Deskripsi Singkat:**  
Buat aplikasi penyewaan buku di mana:

- User harus **login** untuk mengajukan sewa buku
- Admin mengelola **master data buku, user, dan transaksi sewa**
- Sistem mencatat status sewa (dipinjam, dikembalikan, telat)

---

## **Requirement Fungsional**

### **Authentication**

- Login (email \+ password)
- Role: `ADMIN` & `USER`

---

### **User Side**

User bisa:

- Melihat daftar buku
- Melihat detail buku
- Mengajukan sewa buku
- Melihat riwayat sewa sendiri
- Melihat status sewa (aktif / selesai / telat)

---

###

###

###

###

### **Admin Panel**

Admin bisa:

- CRUD **Master Buku**
  - Judul
  - Penulis
  - Stok
  - Kategori
- Melihat daftar user
- Melihat & mengelola transaksi sewa
- Update status pengembalian buku
- Lihat laporan sederhana (opsional)
