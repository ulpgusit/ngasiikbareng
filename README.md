# Inspeksi Asiik Gabungan · UP3 Nias

Situs statis (tanpa build). Unggah seluruh isi folder ini ke GitHub Pages atau hosting statis lain yang memakai https.

| File | Isi |
|---|---|
| `index.html`, `style.css`, `app.js` | Halaman depan |
| `tim.js`, `tim.css`, `assets/tim/` | Ilustrasi tim yang posenya berganti. Mode diatur lewat `data-mode` di `index.html`: `tim`, `solo`, atau `diam` |
| `admin.html`, `admin.css`, `admin.js` | Halaman admin dengan kode pengaman |
| `core.js` | Fungsi bersama: data, koordinat, sinkronisasi status |
| `data.js` | Data kegiatan, tim, dan titik (dipakai jika Firebase belum berisi data) |
| `config.js` | Alamat Firebase |
| `xlsx.js` | Pembaca dan penulis Excel |
| `sw.js`, `manifest.webmanifest` | Halaman tetap terbuka saat sinyal hilang, bisa dipasang di layar utama HP |

## Urutan memasang
1. Unggah folder ini ke repositori GitHub baru, lalu Settings → Pages → Deploy from a branch → `main` / root.
2. Buka `admin.html` di alamat situs, masuk, lalu buka tab **Terbitkan** dan ikuti langkah Firebase.
3. Ganti `config.js` di repositori dengan file yang diunduh dari tab itu.
4. Buka lagi admin, hapus data contoh, isi tim dan titik (ketik langsung atau lewat tab **Excel**), lalu klik **Terbitkan**.

Setelah Firebase terhubung, perubahan dari admin langsung tampil untuk semua orang. File tidak perlu diunggah lagi.

## Cara status bekerja
- Petugas memilih namanya, lalu mengisi status titik yang menjadi bagiannya: belum, proses, selesai, atau kendala, ditambah jumlah temuan dan catatan.
- Tanpa sinyal, status disimpan di HP dan dikirim otomatis saat tersambung lagi.
- Titik yang belum dibagi ke regu tampil untuk semua regu di ULP-nya. Tim pembantu bisa diatur membantu satu ULP atau semua ULP.

## Keamanan
- Nama dan nomor HP di situs dapat dilihat siapa pun yang punya alamatnya.
- Siapa pun yang membuka situs dapat mengisi status, karena petugas tidak perlu login. Pembatasan per regu hanya berlaku di tampilan.
- Perubahan data admin diperiksa oleh aturan Firebase memakai kode pengaman. Kode 6 angka yang mudah ditebak tetap lemah.

### Mengganti kode pengaman
1. Jalankan di PowerShell, lalu tempel hasilnya ke `PIN_HASH` di `admin.js`:

   ```powershell
   $s=[Security.Cryptography.SHA256]::Create(); ($s.ComputeHash([Text.Encoding]::UTF8.GetBytes('inspeksi-asiik:KODEBARU')) | % { $_.ToString('x2') }) -join ''
   ```
2. Masuk ke admin dengan kode baru, buka tab **Terbitkan** → **Aturan database** → **Salin aturan**, lalu tempel dan Publish di Firebase.

## Tautan berguna
- `index.html?nama=Nama%20Petugas` langsung membuka tugas orang itu.
- `index.html?titik=ID` langsung membuka satu titik (dibuat oleh tombol **Bagikan**).
- `index.html?waktu=2026-12-23T10:00` untuk mengecek tampilan pada jam tertentu.
