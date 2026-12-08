import { useEffect, useState } from 'react'
import { KoleksiContext } from './koleksiContext.js'

const API_URL = 'http://127.0.0.1:8000'

const formatItem = (t) => ({
  id: String(t.id),
  judul: t.judul,
  kategori: t.kategori_nama,
  kategoriId: t.kategori_id,
  namaLatin: t.nama_latin,
  frekuensiSiram: t.frekuensi_siram,
  kebutuhanCahaya: t.kebutuhan_cahaya,
})

export function KoleksiProvider({ children }) {
  const [items, setItems] = useState([])
  const [kategoriList, setKategoriList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const muatSemua = async () => {
    try {
      setLoading(true)
      const [resKat, resTan] = await Promise.all([
        fetch(`${API_URL}/kategori`),
        fetch(`${API_URL}/tanaman`),
      ])
      if (!resKat.ok || !resTan.ok) throw new Error('Gagal mengambil data dari server')
      const dataKat = await resKat.json()
      const dataTan = await resTan.json()
      setKategoriList(dataKat)
      setItems(dataTan.map(formatItem))
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    muatSemua()
  }, [])

  const tambah = async (dataBaru) => {
    const res = await fetch(`${API_URL}/tanaman`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        judul: dataBaru.judul,
        nama_latin: dataBaru.namaLatin,
        frekuensi_siram: Number(dataBaru.frekuensiSiram),
        kebutuhan_cahaya: dataBaru.kebutuhanCahaya,
        kategori_id: Number(dataBaru.kategoriId),
      }),
    })
    if (!res.ok) throw new Error('Gagal menambah tanaman')
    const created = await res.json()
    setItems((prev) => [...prev, formatItem(created)])
  }

  const edit = async (id, dataUpdate) => {
    const res = await fetch(`${API_URL}/tanaman/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        judul: dataUpdate.judul,
        nama_latin: dataUpdate.namaLatin,
        frekuensi_siram: Number(dataUpdate.frekuensiSiram),
        kebutuhan_cahaya: dataUpdate.kebutuhanCahaya,
        kategori_id: Number(dataUpdate.kategoriId),
      }),
    })
    if (!res.ok) throw new Error('Gagal memperbarui tanaman')
    const updated = await res.json()
    setItems((prev) => prev.map((item) => (item.id === String(id) ? formatItem(updated) : item)))
  }

  const hapus = async (id) => {
    const res = await fetch(`${API_URL}/tanaman/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Gagal menghapus tanaman')
    setItems((prev) => prev.filter((item) => item.id !== String(id)))
  }

  return (
    <KoleksiContext.Provider
      value={{ items, kategoriList, loading, error, tambah, edit, hapus, muatSemua }}
    >
      {children}
    </KoleksiContext.Provider>
  )
}