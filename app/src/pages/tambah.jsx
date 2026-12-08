import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useKoleksi from '../hooks/useKoleksi.js'
import './tambah.css'

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export default function Tambah() {
  const { tambah, kategoriList } = useKoleksi()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    judul: '',
    kategoriId: '',
    namaLatin: '',
    frekuensiSiram: '2',
    kebutuhanCahaya: 'Sedang',
  })
  const [galat, setGalat] = useState('')
  const [loadingAI, setLoadingAI] = useState(false)
  const [galatAI, setGalatAI] = useState('')
  const [hasilAI, setHasilAI] = useState('')
  const [adaLabelAI, setAdaLabelAI] = useState(false)
  const abortRef = useRef(null)

  useEffect(() => {
    if (kategoriList.length > 0 && !form.kategoriId) {
      setForm((prev) => ({ ...prev, kategoriId: String(kategoriList[0].id) }))
    }
  }, [kategoriList, form.kategoriId])

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const mintaSaranAI = async () => {
    setGalatAI('')
    if (form.judul.trim().length < 3) {
      setGalatAI('Isi Judul tanaman minimal 3 karakter terlebih dahulu sebelum meminta saran AI.')
      return
    }

    setLoadingAI(true)
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch(`${API_BASE}/ai/saran-tanaman`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          judul: form.judul.trim(),
          nama_latin: form.namaLatin.trim(),
          frekuensi_siram: Number(form.frekuensiSiram),
          kebutuhan_cahaya: form.kebutuhanCahaya,
        }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Gagal meminta saran AI (${res.status})`)
      }

      const data = await res.json()
      setForm((prev) => ({
        ...prev,
        kategoriId: String(data.kategori_id),
        namaLatin: prev.namaLatin.trim() ? prev.namaLatin : data.nama_latin_saran,
      }))
      setHasilAI(data.ringkasan_perawatan)
      setAdaLabelAI(true)
    } catch (err) {
      if (err.name === 'AbortError') {
        return
      }
      setGalatAI(err.message || 'Gagal terhubung ke layanan AI.')
    } finally {
      setLoadingAI(false)
      abortRef.current = null
    }
  }

  const batalSaranAI = () => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
  }

  const simpan = async (e) => {
    e.preventDefault()
    if (form.judul.trim().length < 3) {
      setGalat('Judul wajib diisi, minimal 3 karakter.')
      return
    }
    if (!form.namaLatin.trim()) {
      setGalat('Nama Latin wajib diisi.')
      return
    }
    try {
      await tambah({
        ...form,
        judul: form.judul.trim(),
        namaLatin: form.namaLatin.trim(),
      })
      navigate('/koleksi')
    } catch (err) {
      setGalat(err.message)
    }
  }

  return (
    <form className="formulir" onSubmit={simpan} noValidate>
      <h1>Tambah Tanaman</h1>

      {galat && <p role="alert">{galat}</p>}

      <label htmlFor="judul">Judul</label>
      <input id="judul" name="judul" value={form.judul} onChange={ubah} disabled={loadingAI} />

      <div style={{ display: 'flex', gap: '8px', margin: '8px 0', alignItems: 'center' }}>
        <button type="button" onClick={mintaSaranAI} disabled={loadingAI}>
          {loadingAI ? 'Memuat saran AI...' : 'Minta Saran Kategori & Perawatan (AI)'}
        </button>
        {loadingAI && (
          <button type="button" onClick={batalSaranAI}>
            Batal
          </button>
        )}
      </div>

      {galatAI && (
        <p role="alert" style={{ color: '#b91c1c' }}>
          {galatAI}
        </p>
      )}

      {adaLabelAI && (
        <div
          style={{
            border: '1px solid #86efac',
            backgroundColor: '#f0fdf4',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '12px',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              fontSize: '12px',
              fontWeight: 'bold',
              backgroundColor: '#dcfce7',
              color: '#166534',
              padding: '2px 8px',
              borderRadius: '4px',
              marginBottom: '6px',
            }}
          >
            Dihasilkan oleh AI — silakan tinjau atau edit sebelum menyimpan
          </span>
          <label htmlFor="ringkasanAI" style={{ display: 'block', marginTop: '4px' }}>
            Ringkasan Saran Perawatan (Dapat Diedit)
          </label>
          <textarea
            id="ringkasanAI"
            rows={3}
            value={hasilAI}
            onChange={(e) => setHasilAI(e.target.value)}
            style={{ width: '100%', padding: '8px', marginTop: '4px' }}
          />
        </div>
      )}

      <label htmlFor="kategoriId">Kategori</label>
      <select id="kategoriId" name="kategoriId" value={form.kategoriId} onChange={ubah}>
        {kategoriList.map((k) => (
          <option key={k.id} value={k.id}>
            {k.nama}
          </option>
        ))}
      </select>

      <label htmlFor="namaLatin">Nama Latin</label>
      <input id="namaLatin" name="namaLatin" value={form.namaLatin} onChange={ubah} />

      <label htmlFor="frekuensiSiram">Frekuensi Siram (kali/minggu)</label>
      <select id="frekuensiSiram" name="frekuensiSiram" value={form.frekuensiSiram} onChange={ubah}>
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="3">3</option>
        <option value="4">4</option>
      </select>

      <label htmlFor="kebutuhanCahaya">Kebutuhan Cahaya</label>
      <select id="kebutuhanCahaya" name="kebutuhanCahaya" value={form.kebutuhanCahaya} onChange={ubah}>
        <option value="Teduh">Teduh</option>
        <option value="Sedang">Sedang</option>
        <option value="Sedang hingga Penuh">Sedang hingga Penuh</option>
        <option value="Penuh">Penuh</option>
      </select>

      <button type="submit">Simpan</button>
    </form>
  )
}