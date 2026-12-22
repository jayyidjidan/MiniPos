# MiniPos

Aplikasi toko online mini untuk tahap development, demo deployment, dan observability. Seluruh alur belanja tersedia dari registrasi, login, katalog dengan pencarian, keranjang persisten, checkout dengan pembayaran tiruan (sukses, gagal, lambat), riwayat pesanan, hingga manajemen produk dan pemantauan seluruh pesanan oleh admin.

## Struktur Folder

- `frontend/` : React, Vite, Tailwind CSS, React Router (port `5173`)
- `api/` : Node.js, Express, `pg` (tanpa ORM), `pino` (port `3000`)
- `payment/` : Node.js, Express, `pino` (port `4000`)
- `db/init.sql` : skema tabel PostgreSQL dan data awal (1 admin, 1 user, 12 produk)

## Prasyarat

- Node.js 20 atau lebih baru
- PostgreSQL 14 atau lebih baru (port `5432`)

## Akun Awal

Setelah menjalankan `db/init.sql`, akun berikut langsung tersedia:

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@minipos.local` | `Admin1234!` |
| User | `user@minipos.local` | `User1234!` |

## Cara Menjalankan dari Nol

### 1. Siapkan database PostgreSQL

Buat database bernama `minipos`, lalu jalankan `db/init.sql`:

```bash
createdb -U postgres minipos
psql -U postgres -d minipos -f db/init.sql
```

Jika menggunakan Windows PowerShell dan `psql` meminta password:

```powershell
psql -U postgres -c "CREATE DATABASE minipos;"
psql -U postgres -d minipos -f db/init.sql
```

### 2. Jalankan layanan payment (port 4000)

```bash
cd payment
cp .env.example .env
npm install
npm run start
```

Di Windows PowerShell, gunakan `Copy-Item .env.example .env` sebagai pengganti `cp`.

### 3. Jalankan layanan API (port 3000)

Buka terminal baru:

```bash
cd api
cp .env.example .env
```

Ubah nilai `DATABASE_URL` dan `JWT_SECRET` di `api/.env` sesuai environment lokal Anda (jangan gunakan secret default di produksi), lalu jalankan:

```bash
npm install
npm run start
```

Cek kesehatan API:

```bash
curl http://localhost:3000/health
```

Respons normal: `{"status":"ok"}` (status HTTP `200`). Jika database mati, endpoint mengembalikan status `503`.

### 4. Jalankan frontend (port 5173)

Buka terminal baru:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173` di browser. Semua panggilan ke `/api` diteruskan ke `http://localhost:3000` melalui proxy Vite.

## Ringkasan Endpoint API

Semua respons error menggunakan format seragam:

```json
{ "error": { "code": "...", "message": "..." } }
```

- `POST /api/auth/register` : daftar akun baru (peran selalu `user`, password minimal 8 karakter)
- `POST /api/auth/login` : login dan memperoleh JWT berlaku 1 hari
- `GET /api/products?search=&page=1` : daftar produk aktif (12 per halaman)
- `POST /api/products` : tambah produk (khusus admin)
- `PUT /api/products/:id` : ubah produk (khusus admin)
- `DELETE /api/products/:id` : nonaktifkan produk (`is_active = false`, khusus admin)
- `POST /api/orders` : buat pesanan dan panggil layanan pembayaran dengan timeout 10 detik
- `GET /api/orders` : riwayat pesanan sendiri untuk user, atau semua pesanan beserta nama pembeli untuk admin
- `GET /health` : status API dan koneksi PostgreSQL
- `POST http://localhost:4000/pay` : layanan pembayaran tiruan (`mode`: `success`, `failed`, `slow`)

## Cara Tes F1 sampai F8

1. **F1 (Register)**: buka `/register`, buat akun baru dengan password minimal 8 karakter. Pastikan email duplikat ditolak (`409`).
2. **F2 (Login)**: buka `/login`, uji password salah (harus muncul pesan umum `"Email atau password salah."`), lalu masuk dengan akun valid.
3. **F3 (Katalog)**: buka `/`, cari produk berdasarkan nama (contoh: `Kopi`). Pastikan produk `Cokelat Panas` (stok 0) tidak bisa ditambahkan ke keranjang.
4. **F4 (Keranjang)**: tambahkan item ke keranjang, refresh halaman, pastikan isi keranjang tetap ada. Tekan `+` hingga mencapai batas stok dan pastikan tombol `+` nonaktif.
5. **F5 (Checkout tiga mode)**:
   - Mode `Sukses`: pesanan menjadi `Lunas` (`paid`) dan stok produk berkurang.
   - Mode `Gagal`: pesanan menjadi `Gagal` (`failed`) dan stok produk tidak berubah.
   - Mode `Lambat`: tombol bayar nonaktif selama sekitar 3 detik, lalu pesanan menjadi `Lunas` (`paid`).
   - Matikan layanan `payment` sementara lalu checkout: API tidak crash dan pesanan ditandai `Gagal`.
6. **F6 (Riwayat)**: buka `/orders`, pastikan pesanan terbaru berada di bagian atas dengan item, total, dan status yang benar.
7. **F7 (Kelola produk)**: masuk sebagai admin, buka `/admin/products` untuk menambah, mengubah, dan menghapus produk. Uji memanggil `POST /api/products` memakai token `user` dan pastikan API mengembalikan `403`.
8. **F8 (Semua pesanan)**: masuk sebagai admin, buka `/admin/orders` dan pastikan nama serta email pembeli tampil pada setiap pesanan.

## Log JSON

Kedua layanan backend (`api` dan `payment`) menulis log JSON terstruktur ke `stdout` menggunakan `pino` berisi waktu, level, nama layanan, metode HTTP, path, status, dan durasi. Password, token JWT, dan header `Authorization` tidak dicatat.
