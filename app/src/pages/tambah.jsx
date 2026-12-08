import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useKoleksi from '../hooks/useKoleksi.js'
import './tambah.css'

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

  useEffect(() => {
    if (kategoriList.length > 0 && !form.kategoriId) {
      setForm((prev) => ({ ...prev, kategoriId: String(kategoriList[0].id) }))
    }
  }, [kategoriList, form.kategoriId])

  const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value })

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
      <input id="judul" name="judul" value={form.judul} onChange={ubah} />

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