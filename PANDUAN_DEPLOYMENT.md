# ProduSys — Panduan Deployment Lengkap
## Sistem Laporan Produksi berbasis Google Sheets

---

## DAFTAR ISI
1. Persiapan Google Sheets
2. Setup Google Apps Script
3. Deploy sebagai Web App
4. Konfigurasi HTML Frontend
5. Hosting Aplikasi
6. Akun Login Default
7. Struktur Google Sheets
8. Cara Menambah Mesin/Produk
9. Troubleshooting
10. Keamanan

---

## 1. PERSIAPAN GOOGLE SHEETS

### Langkah-langkah:

1. Buka [sheets.google.com](https://sheets.google.com)
2. Buat spreadsheet baru → beri nama **"ProduSys Database"**
3. **Salin Spreadsheet ID** dari URL:
   ```
   https://docs.google.com/spreadsheets/d/[SPREADSHEET_ID_ADA_DI_SINI]/edit
   ```
4. Simpan ID tersebut, akan digunakan di langkah berikutnya.

---

## 2. SETUP GOOGLE APPS SCRIPT

### Langkah-langkah:

1. Dari spreadsheet, klik menu **Extensions → Apps Script**
2. Hapus semua kode yang ada
3. **Copy-paste seluruh isi file** `apps-script/Code.gs` ke editor
4. Ganti baris berikut dengan Spreadsheet ID Anda:
   ```javascript
   const SS_ID = 'GANTI_DENGAN_SPREADSHEET_ID_ANDA';
   // Contoh: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms'
   ```
5. Klik tombol **Save** (ikon disket / Ctrl+S)
6. Beri nama project: **"ProduSys Backend"**

### Inisialisasi Sheet:
1. Di dropdown fungsi atas, pilih fungsi **`setupSheets`**
2. Klik tombol **▶ Run**
3. Saat diminta izin, klik **Review Permissions → Allow**
4. Tunggu hingga eksekusi selesai
5. Kembali ke Google Sheets — akan ada 3 sheet baru: **PRODUKSI**, **USERS**, **LOG**

---

## 3. DEPLOY SEBAGAI WEB APP

### Langkah-langkah:

1. Di editor Apps Script, klik **Deploy → New Deployment**
2. Klik ikon roda gigi ⚙ di sebelah "Select type" → pilih **Web App**
3. Isi konfigurasi:
   - **Description:** ProduSys v1.0
   - **Execute as:** Me (your email)
   - **Who has access:** Anyone *(agar bisa diakses dari browser tanpa login Google)*
4. Klik **Deploy**
5. **Salin Web App URL** yang muncul:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```
6. Simpan URL ini.

> ⚠️ Setiap kali Anda mengubah kode GAS, buat **deployment baru** (bukan Edit).
> Deployment lama tidak akan terupdate otomatis.

---

## 4. KONFIGURASI HTML FRONTEND

### Edit file `js/app.js`:

Cari baris berikut (sekitar baris 15):
```javascript
const CONFIG = {
  GAS_URL: 'GANTI_DENGAN_URL_GOOGLE_APPS_SCRIPT_ANDA',
  USE_DEMO: true,   // ← Ganti menjadi false setelah live
  ...
};
```

Ganti dengan:
```javascript
const CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycb.../exec',
  USE_DEMO: false,  // ← false = pakai Google Sheets sungguhan
  ...
};
```

---

## 5. HOSTING APLIKASI

### Opsi A — GitHub Pages (Gratis, Direkomendasikan)
1. Buat akun di [github.com](https://github.com)
2. Buat repository baru (misal: `produsys`)
3. Upload semua file ke repository:
   - `index.html`
   - `css/style.css`
   - `js/app.js`
   - `js/admin.js`
4. Buka **Settings → Pages → Source: main branch**
5. Aplikasi akan tersedia di:
   ```
   https://username-github-anda.github.io/produsys/
   ```

### Opsi B — Hosting Biasa (cPanel/Shared Hosting)
1. Upload semua file ke folder `public_html/produsys/`
2. Akses via: `https://domain-anda.com/produsys/`

### Opsi C — Lokal/Intranet (Paling Sederhana)
1. Buka `index.html` langsung di browser
2. Untuk network internal, gunakan XAMPP/WAMP

> ⚠️ **Catatan CORS:** Google Apps Script mendukung CORS dari semua origin saat
> deployed sebagai "Anyone can access". Tidak perlu konfigurasi tambahan.

---

## 6. AKUN LOGIN DEFAULT

Akun ini dibuat otomatis saat `setupSheets()` dijalankan:

| Username   | Password | Role     |
|------------|----------|----------|
| admin      | admin123 | Admin    |
| operator1  | op123    | Operator |

> ⚠️ **PENTING:** Segera ganti password default setelah pertama login!
> Ubah langsung di sheet **USERS**, kolom Password.

---

## 7. STRUKTUR GOOGLE SHEETS

### Sheet: PRODUKSI
| Kolom | Tipe | Keterangan |
|-------|------|------------|
| ID | Text | ID unik laporan |
| Timestamp | DateTime | Waktu input |
| Tanggal | Date | Tanggal produksi |
| Shift | Text | Shift 1/2/3 |
| NamaOperator | Text | Nama operator |
| Mesin | Text | Nama mesin |
| Produk | Text | Nama produk |
| Target | Number | Target produksi (kg) |
| Roll | Number | Hasil roll |
| Pack | Number | Hasil pack |
| Tonase | Number | Hasil tonase (kg) |
| KertasMurni | Number | Reject PM |
| KertasLaminasi | Number | Reject PM |
| Bruck | Number | Reject PM |
| CurahPE | Number | Reject PM |
| SampahPM | Number | Reject PM |
| TotalRejectPM | Number | Total reject PM |
| BukaanRoll | Number | Reject CC |
| SampahCC | Number | Reject CC |
| BSTurunan | Number | Reject CC |
| Lipatan | Number | Reject CC |
| TotalRejectCC | Number | Total reject CC |
| Downtime | Number | Downtime (menit) |
| KeteranganDowntime | Text | Penyebab downtime |
| TotalReject | Number | Total semua reject |
| PersenReject | Number | % reject |
| Efisiensi | Number | % efisiensi |
| StatusApproval | Text | Pending/Approved/Rejected |
| UserID | Text | ID user penginput |

### Sheet: USERS
| Kolom | Keterangan |
|-------|------------|
| ID | ID unik user |
| Username | Username login |
| Password | Password (plain text — pertimbangkan enkripsi) |
| NamaLengkap | Nama tampil |
| Role | admin / user |
| Status | active / inactive |
| LastLogin | Tanggal terakhir login |

### Sheet: LOG
Mencatat semua aksi (tambah/edit/hapus/approval) beserta timestamp.

---

## 8. CARA MENAMBAH MESIN / PRODUK

### Tambah Mesin:
Edit bagian ini di `index.html`:
```html
<select class="form-select" id="fMesin" required>
  <option value="">— Pilih Mesin —</option>
  <option value="Mesin A">Mesin A</option>
  <option value="Mesin B">Mesin B</option>
  <!-- Tambahkan mesin baru di sini -->
  <option value="Mesin F">Mesin F</option>
</select>
```

### Tambah Produk (datalist):
```html
<datalist id="produkList">
  <option value="Kantong PE">
  <!-- Tambahkan produk baru di sini -->
  <option value="Produk Baru">
</datalist>
```

---

## 9. TROUBLESHOOTING

### ❌ Error: "Script function not found: doGet"
**Solusi:** Pastikan fungsi `doGet` ada di Code.gs. Deploy ulang setelah perubahan.

### ❌ Login gagal terus / "Username atau password salah"
**Solusi:**
1. Pastikan `setupSheets()` sudah dijalankan dan sheet USERS sudah ada
2. Cek SS_ID di Code.gs sudah benar
3. Pastikan `USE_DEMO: false` di app.js setelah live

### ❌ Data tidak tersimpan ke Sheets
**Solusi:**
1. Periksa Web App URL di CONFIG.GAS_URL
2. Buka URL GAS langsung di browser → harus muncul JSON
3. Deploy ulang dengan "New Deployment" (bukan edit)

### ❌ CORS Error di console browser
**Solusi:**
1. Pastikan deployment GAS: "Who has access: Anyone"
2. Gunakan `Content-Type: text/plain` di fetch (bukan application/json)
3. Kode sudah menggunakan ini: `headers: { 'Content-Type': 'text/plain' }`

### ❌ Chart tidak muncul
**Solusi:** Chart.js perlu koneksi internet. Pastikan device terhubung ke internet.

### ❌ Export Excel/PDF tidak berfungsi
**Solusi:** Library SheetJS dan jsPDF butuh internet. Jika offline, download library dan simpan lokal.

---

## 10. KEAMANAN

### Yang sudah diimplementasikan:
- ✅ Session login di sessionStorage
- ✅ Role-based access control (admin vs user)
- ✅ User hanya bisa lihat laporan sendiri
- ✅ Laporan user hanya bisa diedit jika status masih Pending
- ✅ Input validation di form
- ✅ Data disimpan di Google Sheets (bukan database publik)

### Rekomendasi tambahan untuk produksi:
- 🔒 Enkripsi password di sheet USERS (gunakan MD5/SHA di GAS)
- 🔒 Tambahkan rate limiting di GAS
- 🔒 Gunakan Google Cloud Secret Manager untuk SS_ID
- 🔒 Batasi akses spreadsheet hanya ke akun Google yang spesifik
- 🔒 Aktifkan 2FA di akun Google yang menjalankan GAS

---

## KONTAK & SUPPORT

Jika ada pertanyaan deployment, periksa:
- [Dokumentasi Apps Script](https://developers.google.com/apps-script)
- [Apps Script Web App Guide](https://developers.google.com/apps-script/guides/web)
- [Chart.js Docs](https://www.chartjs.org/docs/)
- [Bootstrap 5 Docs](https://getbootstrap.com/docs/5.3/)

---

**ProduSys v1.0** — Dibuat untuk kemudahan laporan produksi di lapangan
