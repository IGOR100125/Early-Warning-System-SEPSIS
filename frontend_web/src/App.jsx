import { useState } from 'react'
import axios from 'axios'
import './App.css'

function App() {
  const [inputMedis, setInputMedis] = useState({
    detakJantung: 80, 
    tekananDarah: 90, 
    suhuTubuh: 36.5,  
    laktat: 1.0       
  })

  const [hasilPrediksi, setHasilPrediksi] = useState({
    probabilitas_sepsis: 0,
    persentase: "0.00%",
    status: "MENUNGGU DATA..."
  })
  
  const [loading, setLoading] = useState(false)

  const handleInput = (e) => {
    setInputMedis({
      ...inputMedis,
      [e.target.name]: parseFloat(e.target.value) || 0
    })
  }

  const cekRisikoSepsis = async () => {
    setLoading(true)
    try {
      // 1. DATA VITAL MEDIS YANG BENAR-BENAR NORMAL (Angka Mentah Nyata)
      const baselineNormal = [
        80.0, 98.0, 36.5, 120.0, 90.0, 70.0, 16.0, 35.0, 0.0, 24.0, 
        0.21, 7.4, 40.0, 98.0, 30.0, 15.0, 70.0, 8.5, 100.0, 1.0, 
        0.5, 100.0, 1.0, 2.0, 3.0, 4.0, 1.0, 0.01, 35.0, 12.0, 
        35.0, 10.0, 300.0, 250.0 
      ];

      const dataPasien = Array(70).fill(0);
      
      for (let i = 0; i < 34; i++) {
        dataPasien[i] = baselineNormal[i];
      }

      // 2. DEMOGRAFI PASIEN
      // KITA UBAH UMUR JADI 0 UNTUK MENGUJI APAKAH INI PENYEBAB 54%
      dataPasien[34] = 0;  // Index 34: Umur 
      dataPasien[35] = 1;  // Index 35: Gender (1 = Laki-laki)
      dataPasien[36] = 0;  // Index 36: Tipe ICU

      // 3. MASKING REALISTIS
      for (let i = 37; i < 70; i++) {
        dataPasien[i] = 0;
      }
      // Hanya monitor detak jantung, tensi, dan suhu yang menyala
      for (let i = 37; i <= 43; i++) {
        dataPasien[i] = 1;
      }

      // 4. MAPPING KE INDEKS YANG TEPAT SESUAI PHYSIONET
      dataPasien[0] = inputMedis.detakJantung; // Index 0: Heart Rate (HR)
      dataPasien[2] = inputMedis.suhuTubuh;    // Index 2: Temperature
      dataPasien[4] = inputMedis.tekananDarah; // Index 4: MAP
      dataPasien[22] = inputMedis.laktat;      // Index 22: Laktat

      const dataSimulasi6Jam = [
        dataPasien, dataPasien, dataPasien, dataPasien, dataPasien, dataPasien
      ];

      const response = await axios.post('http://localhost:8000/api/predict', {
        data_sekuens: dataSimulasi6Jam
      })

      setHasilPrediksi(response.data)
    } catch (error) {
      console.error("Gagal:", error)
      alert("Gagal koneksi! Pastikan terminal backend uvicorn sedang menyala.")
    } finally {
      setLoading(false)
    }
  }

  const isKritis = hasilPrediksi.status.includes("KRITIS")

  return (
    <div className="dashboard-container">
      <header style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, fontSize: '2.5rem' }}>EWS ICU Monitor</h1>
        <p style={{ opacity: 0.7, margin: '5px 0' }}>Sistem Interaktif Deteksi Sepsis</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', maxWidth: '900px', margin: '0 auto' }}>
        
        <div className="glass-card" style={{ padding: '25px' }}>
          <h3 style={{ marginTop: 0, borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '10px' }}>
            Panel Input Manual (Simulasi)
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div>
              <label>Detak Jantung (HR):</label>
              <input 
                type="number" name="detakJantung" value={inputMedis.detakJantung} onChange={handleInput}
                style={inputStyle}
              />
            </div>
            <div>
              <label>Suhu Tubuh (°C):</label>
              <input 
                type="number" name="suhuTubuh" value={inputMedis.suhuTubuh} onChange={handleInput}
                style={inputStyle}
              />
            </div>
            <div>
              <label>Tekanan Darah (MAP):</label>
              <input 
                type="number" name="tekananDarah" value={inputMedis.tekananDarah} onChange={handleInput}
                style={inputStyle}
              />
            </div>
            <div>
              <label>Kadar Laktat:</label>
              <input 
                type="number" name="laktat" value={inputMedis.laktat} onChange={handleInput}
                style={inputStyle}
              />
            </div>

            <button onClick={cekRisikoSepsis} disabled={loading} style={btnStyle(loading)}>
              {loading ? 'Menganalisis...' : 'Kirim Data ke AI Model'}
            </button>
          </div>
        </div>

        <div className={`glass-card ${isKritis ? 'kritis' : ''}`} style={{ textAlign: 'center', padding: '30px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h2 style={{ fontSize: '1.2rem', textTransform: 'uppercase', opacity: 0.8 }}>
            Status Pasien
          </h2>
          
          <div className={`status-text ${isKritis ? 'kritis-text' : 'aman-text'}`} style={{ fontSize: '2.2rem', margin: '20px 0' }}>
            {hasilPrediksi.status}
          </div>
          
          <div style={{ fontSize: '1.2rem' }}>
            Probabilitas Sepsis: <strong>{hasilPrediksi.persentase}</strong>
          </div>
        </div>

      </div>
    </div>
  )
}

const inputStyle = {
  width: '100%', padding: '10px', marginTop: '5px', 
  borderRadius: '5px', border: 'none', backgroundColor: 'rgba(255,255,255,0.9)',
  fontSize: '1rem', fontWeight: 'bold', color: '#333'
}

const btnStyle = (loading) => ({
  padding: '12px', marginTop: '10px', fontSize: '1.1rem', fontWeight: 'bold',
  backgroundColor: loading ? 'gray' : '#3b82f6', color: 'white',
  border: 'none', borderRadius: '8px', cursor: loading ? 'not-allowed' : 'pointer'
})

export default App