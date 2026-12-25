import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { db, field, box, jam, KATEGORI, type Row } from './lib'

const WAKTU = [['tanggal', 'Tanggal', 'date'], ['waktu_mulai', 'Waktu mulai', 'time'], ['waktu_selesai', 'Waktu selesai', 'time']]

function useFasilitas(t: Row) {
  const [semua, setSemua] = useState<Row[]>([]), [bebas, setBebas] = useState<Row[] | null>(null)
  const lengkap = Boolean(t.tanggal && t.waktu_mulai && t.waktu_selesai > t.waktu_mulai)
  useEffect(() => { db.from('fasilitas').select().order('nama_fasilitas').then(r => setSemua(r.data ?? [])) }, [])
  useEffect(() => {
    let aktif = true
    setBebas(null)
    if (lengkap) db.rpc('cari_tersedia', { p_tgl: t.tanggal, p_mulai: t.waktu_mulai, p_selesai: t.waktu_selesai }).then(r => { if (aktif) setBebas(r.data ?? []) })
    return () => { aktif = false }
  }, [t.tanggal, t.waktu_mulai, t.waktu_selesai])
  const info = (x: Row) => x.status_fasilitas !== 'Aktif' ? 'Tidak dapat dipakai' : !lengkap ? 'Isi tanggal dan waktu untuk cek' : !bebas ? 'Memeriksa…' : bebas.some(b => b.id_fasilitas === x.id_fasilitas) ? 'Tersedia' : 'Sudah terpakai'
  return { semua, info, lengkap }
}

export function Cari() {
  const ke = useNavigate()
  const [t, setT] = useState<Row>({ tanggal: '', waktu_mulai: '', waktu_selesai: '' }), [kat, setKat] = useState('')
  const { semua, info } = useFasilitas(t)
  return (
    <div className="space-y-3">
      <div className={box + ' grid gap-2 sm:grid-cols-4'}>
        {WAKTU.map(([k, label, tipe]) => <label key={k} className="text-sm">{label}<Input type={tipe} value={t[k]} onChange={e => setT({ ...t, [k]: e.target.value })} /></label>)}
        <label className="text-sm">Kategori<select value={kat} onChange={e => setKat(e.target.value)} className={field}><option value="">Semua</option>{KATEGORI.map(k => <option key={k}>{k}</option>)}</select></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {semua.filter(x => !kat || x.kategori === kat).map(x => {
          const i = info(x)
          return (
            <div key={x.id_fasilitas} data-fas={x.nama_fasilitas} className={box + ' space-y-1 text-sm'}>
              <b className="block text-base text-blue-950">{x.nama_fasilitas}</b>
              <p>{x.kategori}, kapasitas {x.kapasitas}</p>
              <p>Status: {x.status_fasilitas}</p>
              <p className={i === 'Tersedia' ? 'text-green-700' : 'text-slate-600'}>{i}</p>
              <Button size="sm" disabled={i === 'Tidak dapat dipakai' || i === 'Sudah terpakai'} onClick={() => ke('/buat', { state: { ...t, id_fasilitas: x.id_fasilitas } })}>Reservasi</Button>
            </div>)
        })}
      </div>
    </div>
  )
}

export function Form({ uid, kirim, awal }: { uid: string; awal?: Row | null; kirim: (v: Row) => Promise<boolean> }) {
  const kosong: Row = { id_fasilitas: '', tanggal: '', waktu_mulai: '', waktu_selesai: '', tujuan_kegiatan: '', jumlah_peserta: '', alat_tambahan: '' }
  const [v, setV] = useState<Row>(() => awal ? Object.fromEntries(Object.keys(kosong).map(k => [k, k.startsWith('waktu') ? jam(awal[k]) : awal[k] ?? ''])) : kosong)
  const [err, setErr] = useState('')
  const { semua, info, lengkap } = useFasilitas(v)
  const f = semua.find(x => x.id_fasilitas === Number(v.id_fasilitas))
  const isi = (k: string) => ({ name: k, value: v[k], onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }) })
  async function ajukan(e: FormEvent) {
    e.preventDefault()
    if (!lengkap) return setErr('Waktu selesai harus lebih besar daripada waktu mulai.')
    setErr('')
    if (await kirim({ ...v, id_pengguna: uid, id_fasilitas: Number(v.id_fasilitas), jumlah_peserta: Number(v.jumlah_peserta) })) setV(kosong)
  }
  return (
    <form onSubmit={ajukan} className="grid gap-2 sm:grid-cols-3">
      <label className="text-sm sm:col-span-3">Pilih fasilitas
        <select required {...isi('id_fasilitas')} className={field}>
          <option value="">Pilih…</option>
          {semua.map(x => <option key={x.id_fasilitas} value={x.id_fasilitas} disabled={x.status_fasilitas !== 'Aktif'}>{x.nama_fasilitas} ({x.kategori}){lengkap ? `: ${info(x)}` : ''}</option>)}
        </select>
      </label>
      {WAKTU.map(([k, label, tipe]) => <label key={k} className="text-sm">{label}<Input type={tipe} required {...isi(k)} /></label>)}
      <label className="text-sm sm:col-span-3">Tujuan kegiatan<Input required {...isi('tujuan_kegiatan')} /></label>
      <label className="text-sm">Jumlah peserta<Input type="number" required min={1} max={f && f.kategori !== 'Peralatan' ? f.kapasitas : undefined} {...isi('jumlah_peserta')} /></label>
      <label className="text-sm sm:col-span-2">Alat tambahan (opsional)<Input {...isi('alat_tambahan')} /></label>
      {err && <p role="alert" className="text-sm text-red-800 sm:col-span-3">{err}</p>}
      <Button type="submit" className="sm:col-span-3">{awal?.id_reservasi ? 'Simpan perubahan' : 'Ajukan reservasi'}</Button>
    </form>
  )
}
