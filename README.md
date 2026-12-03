# EWS Sepsis ICU Monitor (Early Warning System)

Aplikasi *full-stack* prototipe **Early Warning System (EWS)** untuk deteksi dini risiko sepsis pada pasien ICU berbasis *deep learning* dengan arsitektur **Temporal Convolutional Network (TCN)**. Sistem ini mengintegrasikan antarmuka interaktif berbasis **React (Vite)** dengan *backend* **FastAPI** yang menangani *preprocessing*, normalisasi data, dan inferensi model secara *real-time*.

---

## Latar Belakang & Tujuan Sistem

Sepsis merupakan kondisi medis darurat yang memerlukan deteksi dini sebelum terjadi kegagalan organ ganda. Model *deep learning* yang dilatih pada dataset **PhysioNet Sepsis Prediction** membutuhkan 70 fitur klinis per jam dalam bentuk sekuens waktu (*time-series*). Namun, dalam praktik triase cepat di ruang ICU, tidak semua hasil laboratorium tersedia secara instan.

Sistem ini dirancang untuk menjembatani kebutuhan arsitektur model kompleks dengan kepraktisan penggunaan di lapangan melalui pendekatan **Surgical Zero-Imputation**:
- Pengguna hanya perlu memasukkan **4 parameter vital & biomarker utama** yang cepat diperoleh.
- Sisa **66 fitur lainnya** otomatis dipetakan ke nilai *baseline* normal (`0.0` setelah standardisasi) di sisi *backend*, sehingga model tetap dapat melakukan inferensi temporal secara akurat dan responsif.

---

## Fitur Utama

1. **Prediksi Risiko Sepsis Real-Time**
   Menghitung probabilitas risiko sepsis berdasarkan 4 parameter utama:
   - **Detak Jantung / Heart Rate (HR)** (`bpm`)
   - **Suhu Tubuh / Temperature** (`°C`)
   - **Tekanan Darah / Mean Arterial Pressure (MAP)** (`mmHg`)
   - **Kadar Laktat / Lactate** (`mmol/L`)

2. **Penyesuaian Dimensi Sekuensial (6 Timesteps)**
   Mereplikasi input tunggal pengguna menjadi jendela pemantauan 6 jam (`shape: (1, 6, 70)`) untuk memenuhi kebutuhan input 3D pada arsitektur TCN.

3. **Standardisasi & Zero-Imputation Otomatis**
   - Melakukan transformasi skala pada 34 fitur kontinu menggunakan objek `StandardScaler` (`scaler_sepsis.pkl`) hasil pelatihan.
   - Mengatur fitur demografi (Usia, Jenis Kelamin, Tipe ICU) dan *masking indicator* secara presisi agar tidak terjadi distorsi nilai pada model.

4. **Status Triase & Rekomendasi Protokol Klinis**
   - **AMAN (`Probabilitas < 50%`):** Menampilkan indikator hijau beserta saran pemantauan EWS berkala.
   - **KRITIS / Indikasi Sepsis (`Probabilitas >= 50%`):** Menampilkan indikator merah beserta protokol tindakan cepat (resusitasi cairan IV, pengambilan sampel kultur darah, dan pemberian antibiotik spektrum luas).

---

## Arsitektur & Struktur Proyek

    EWS_Sepsis_Project/
    ├── backend_api/
    │   ├── main.py                  # Server FastAPI, preprocessing, zero-imputation, & inferensi
    │   ├── model_sepsis_tcn.keras   # Model utama Temporal Convolutional Network (TCN)
    │   ├── model_sepsis_gru.keras   # Model pembanding Gated Recurrent Unit (GRU)
    │   └── scaler_sepsis.pkl        # Objek StandardScaler dari tahap training
    ├── frontend_web/
    │   ├── src/
    │   │   ├── App.jsx              # Komponen utama antarmuka, state, & integrasi Axios
    │   │   ├── App.css              # Styling tampilan glassmorphism & indikator status
    │   │   └── main.jsx             # Entry point React
    │   ├── index.html
    │   └── package.json
    └── README.md

---

## Teknologi yang Digunakan

- **Frontend:** React, Vite, Axios, CSS3 (Glassmorphism UI)
- **Backend:** Python, FastAPI, Uvicorn, Pydantic
- **Machine Learning & Data Processing:** TensorFlow / Keras, `keras-tcn`, NumPy, Scikit-learn, Joblib

---

## Prasyarat Sistem

Pastikan perangkat sudah terpasang:
- **Python 3.10 – 3.13** beserta `pip`
- **Node.js (v18+)** beserta `npm`

---

## Cara Instalasi & Menjalankan Sistem

### 1. Menjalankan Backend (FastAPI)

Buka terminal dan arahkan ke direktori `backend_api`:

    cd backend_api

Instal seluruh dependensi Python yang diperlukan:

    pip install fastapi uvicorn numpy tensorflow keras-tcn scikit-learn joblib

Jalankan server API menggunakan Uvicorn:

    python -m uvicorn main:app --reload

Server akan aktif pada `http://127.0.0.1:8000` dengan dokumentasi interaktif Swagger UI di `http://127.0.0.1:8000/docs`. Biarkan terminal ini tetap berjalan.

### 2. Menjalankan Frontend (React + Vite)

Buka **terminal baru** dan arahkan ke direktori `frontend_web`:

    cd frontend_web

Instal dependensi Node.js:

    npm install

Jalankan server pengembangan *frontend*:

    npm run dev

Buka alamat URL lokal yang tampil di terminal (umumnya `http://localhost:5173`) melalui *browser*.

---

## Panduan Skenario Pengujian (Simulasi)

Gunakan nilai berikut pada panel input antarmuka untuk menguji respons model:

| Skenario Uji | HR (bpm) | Suhu (°C) | MAP (mmHg) | Laktat (mmol/L) | Output yang Diharapkan |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Kondisi Normal (Baseline)** | `80` | `36.5` | `90` | `1.0` | **AMAN** (~44.96% - Hijau) |
| **Indikasi Sepsis Kritis** | `130` | `39.5` | `60` | `4.5` | **KRITIS** (~87.93% - Merah) |
| **Hipertensi Non-Sepsis** | `80` | `36.5` | `300` | `1.0` | **AMAN** (~4.61% - Hijau) |

---

## Spesifikasi Endpoint API

### `POST /api/predict`

Menerima array sekuens 6 jam pasien dengan 70 fitur per langkah waktu dan mengembalikan hasil prediksi risiko sepsis.

**Contoh Request Body (`JSON`):**

    {
      "data_sekuens": [
        [80.0, 98.0, 36.5, ...],
        [80.0, 98.0, 36.5, ...],
        [80.0, 98.0, 36.5, ...],
        [80.0, 98.0, 36.5, ...],
        [80.0, 98.0, 36.5, ...],
        [80.0, 98.0, 36.5, ...]
      ]
    }

**Contoh Response (`JSON`):**

    {
      "status": "KRITIS (Indikasi Sepsis)",
      "persentase": "87.93%",
      "probabilitas_sepsis": 0.8793
    }

---

## Catatan Akademis & Penafian (Disclaimer)

- Proyek ini dikembangkan sebagai **purwarupa (*prototype*) penelitian tugas akhir / skripsi** untuk mendemonstrasikan implementasi model *deep learning* (TCN) dalam sistem pendukung keputusan klinis (*Clinical Decision Support System*).
- Sistem ini **bukan** perangkat medis berlisensi dan tidak ditujukan untuk menggantikan evaluasi maupun diagnosis langsung oleh tenaga medis profesional di ruang perawatan intensif.

## Cara Menjalankan Kode 🚀
1. *Clone* repository ini ke komputer lokal Anda:
   ```bash
   git clone [https://github.com/IGOR100125/Early-Warning-System-SEPSIS.git](https://github.com/IGOR100125/Early-Warning-System-SEPSIS.git)
