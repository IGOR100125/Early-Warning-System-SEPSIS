from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
import tensorflow as tf
import joblib 
from tcn import TCN

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = tf.keras.models.load_model(
    "model_sepsis_tcn.keras", 
    custom_objects={'TCN': TCN}
)
scaler = joblib.load("scaler_sepsis.pkl") 

class PatientData(BaseModel):
    data_sekuens: list

@app.post("/api/predict")
async def predict_sepsis(payload: PatientData):
    try:
        data_mentah = np.array(payload.data_sekuens)
        
        # 1. PISAHKAN ANATOMI DATA
        fitur_kontinu_raw = data_mentah[:, :34]
        demografi = data_mentah[:, 34:37] # Kolom 34 (Umur), 35 (Gender), 36 (Tipe ICU)
        
        # 2. SCALING DATA DOKTER
        fitur_kontinu_transformed = scaler.transform(fitur_kontinu_raw)
        
        # 3. KUNCI UTAMA (ZERO IMPUTATION)
        # Kita buat 34 kolom yang isinya 0.0 murni (Rata-rata sempurna AI)
        fitur_kontinu_final = np.zeros((6, 34))
        
        # Kita buat 33 kolom masking yang isinya 0 (Tidak ada tes yang dilakukan)
        masking_final = np.zeros((6, 33))
        
        # 4. SUNTIKKAN HANYA 4 DATA YANG DIKETIK DOKTER DI LAYAR
        indeks_diukur = [0, 2, 4, 22] # 0:HR, 2:Temp, 4:MAP, 22:Laktat
        
        for idx in indeks_diukur:
            # Masukkan angka yang sudah discaling
            fitur_kontinu_final[:, idx] = fitur_kontinu_transformed[:, idx]
            # Nyalakan lampu indikator (Masking = 1) bahwa tes ini dilakukan
            masking_final[:, idx] = 1
            
        # 5. RAKIT KEMBALI DATA (34 Kontinu + 3 Demografi + 33 Masking = 70 Kolom)
        data_terskala = np.concatenate((fitur_kontinu_final, demografi, masking_final), axis=1)
        
        # 6. MASUKKAN KE OTAK AI TCN
        data_input = np.expand_dims(data_terskala, axis=0)
        prediksi = model.predict(data_input)
        probabilitas = float(prediksi[0][0])
        
        status = "KRITIS (Indikasi Sepsis)" if probabilitas >= 0.5 else "AMAN"
        
        return {
            "status": status,
            "persentase": f"{probabilitas * 100:.2f}%",
            "probabilitas_sepsis": probabilitas
        }
    except Exception as e:
        return {"status": f"Error Backend: {str(e)}", "persentase": "0.00%"}