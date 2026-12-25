import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal, Konfirmasi } from './ui'
import { db, field, box, KATEGORI, PERAN, type Row } from './lib'

type Kolom = [kunci: string, label: string, jenis?: string | string[]]
type Props = { judul: string; id: string; tabel: string; kolom: Kolom[]; simpan: (v: Row, lama: Row | null) => Promise<string | undefined>; hapus: (r: Row) => Promise<string | undefined> }

function Formulir({ kolom, lama, kirim }: { kolom: Kolom[]; lama: Row | null; kirim: (v: Row) => Promise<string | undefined> }) {
  const [err, setErr] = useState('')
  return (
    <form className="grid gap-2" onSubmit={async e => { e.preventDefault(); setErr((await kirim(Object.fromEntries(new FormData(e.currentTarget)))) ?? '') }}>
      {kolom.map(([k, label, jenis]) => <label key={k} className="text-sm">{label}
        {Array.isArray(jenis)
          ? <select name={k} defaultValue={lama?.[k]} className={field}>{jenis.map(o => <option key={o}>{o}</option>)}</select>
          : <Input name={k} type={jenis} min={1} minLength={k === 'password' ? 8 : undefined} required={k !== 'password' || !lama} defaultValue={lama?.[k]} />}
      </label>)}
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      <Button type="submit">Simpan</Button>
    </form>
  )
}

function Crud({ judul, id, tabel, kolom, simpan, hapus }: Props) {
  const [rows, setRows] = useState<Row[]>([]), [cari, setCari] = useState(''), [saring, setSaring] = useState(''), [msg, setMsg] = useState('')
  const muat = () => db.from(tabel).select().order(kolom[0][0]).then(r => setRows(r.data ?? []))
  useEffect(() => { muat() }, [])
  const [kf, , opsi] = kolom.find(k => Array.isArray(k[2]))!
  const tampil = rows.filter(r => (!saring || r[kf] === saring) && Object.values(r).join(' ').toLowerCase().includes(cari.toLowerCase()))
  const terlihat = kolom.filter(k => k[0] !== 'password')
  const formulir = (lama: Row | null, tutup: () => void) => <Formulir kolom={kolom} lama={lama} kirim={async v => {
    const err = await simpan(v, lama)
    if (!err) { setMsg('Data disimpan'); tutup(); muat() }
    return err
  }} />
  return (
    <div className="space-y-3">
      <div className="flex justify-between gap-2">
        <h1 className="text-xl font-bold text-blue-950">{judul}</h1>
        <Modal judul="Tambah data" tombol="Tambah">{tutup => formulir(null, tutup)}</Modal>
      </div>
      {msg && <p role="status" className={box}>{msg}</p>}
      <div className="flex gap-2">
        <input value={cari} onChange={e => setCari(e.target.value)} aria-label="Cari" placeholder="Cari" className={field} />
        <select value={saring} onChange={e => setSaring(e.target.value)} aria-label="Saring" className={field}>
          <option value="">Semua</option>{(opsi as string[]).map(o => <option key={o}>{o}</option>)}
        </select>
      </div>
      <div className={box + ' overflow-x-auto'}>
        <table className="w-full text-left text-sm">
          <thead><tr>{terlihat.map(([k, label]) => <th key={k} className="p-2">{label}</th>)}<th>Aksi</th></tr></thead>
          <tbody>{tampil.map(r => <tr key={r[id]} className="border-t [&>td]:p-2">
            {terlihat.map(([k]) => <td key={k}>{r[k]}</td>)}
            <td><div className="flex gap-2">
              <Modal judul="Edit data" tombol="Edit">{tutup => formulir(r, tutup)}</Modal>
              <Konfirmasi tombol="Hapus" pesan={`Hapus ${r[kolom[0][0]]}? Tindakan ini tidak bisa dibatalkan.`} ya={async () => { const err = await hapus(r); setMsg(err ?? 'Data dihapus'); muat() }} />
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}

export const Fasilitas = () => <Crud judul="Kelola fasilitas" id="id_fasilitas" tabel="fasilitas"
  kolom={[['nama_fasilitas', 'Nama'], ['kategori', 'Kategori', KATEGORI], ['kapasitas', 'Kapasitas', 'number'], ['status_fasilitas', 'Status', ['Aktif', 'Pemeliharaan']]]}
  simpan={async (v, lama) => {
    const { error } = await (lama ? db.from('fasilitas').update({ ...v, updated_at: new Date().toISOString() }).eq('id_fasilitas', lama.id_fasilitas) : db.from('fasilitas').insert(v))
    return error?.message
  }}
  hapus={async r => {
    const { error } = await db.from('fasilitas').delete().eq('id_fasilitas', r.id_fasilitas)
    return error ? (error.code === '23503' ? 'Fasilitas punya riwayat reservasi sehingga tidak bisa dihapus. Ubah statusnya ke Pemeliharaan.' : error.message) : undefined
  }} />

async function kelola(body: Row): Promise<string | undefined> {
  const { data, error } = await db.functions.invoke('kelola-pengguna', { body })
  return error?.message ?? data?.error
}
export const Pengguna = () => <Crud judul="Kelola pengguna" id="id" tabel="profiles"
  kolom={[['nama_lengkap', 'Nama lengkap'], ['email', 'Email', 'email'], ['peran', 'Peran', PERAN], ['password', 'Password', 'password']]}
  simpan={(v, lama) => kelola({ ...v, aksi: lama ? 'ubah' : 'tambah', id: lama?.id })}
  hapus={r => kelola({ aksi: 'hapus', id: r.id })} />
