import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { db, field, box, warna, jam, KATEGORI, type Row } from './lib'
import { Form } from './form'
import { Grafik } from './grafik'
import { Modal, Konfirmasi, Rincian } from './ui'
import { rincian, dataTiket, pdfTiket, pdfLaporan } from './pdf'
import { HapusReservasi } from './hapus'

const STATUS = ['Pending', 'Disetujui', 'Ditolak', 'Dibatalkan']

export function Reservasi({ me, mode }: { me: Row; mode: string }) {
  const pemohon = !['admin', 'pimpinan'].includes(me.peran)
  const awal = useLocation().state as Row | null
  const [list, setList] = useState<Row[]>([]), [msg, setMsg] = useState('')
  const [saring, setSaring] = useState(mode === 'verifikasi' ? 'Pending' : ''), [f, setF] = useState({ dari: '', sampai: '', kat: '' })
  async function muat() {
    const { data, error } = await db.from('reservasi')
      .select('*, fasilitas(nama_fasilitas,kategori), profiles(nama_lengkap,peran), tiket_reservasi(*)')
      .order('created_at', { ascending: false })
    if (error) setMsg(error.message)
    setList(data ?? [])
  }
  useEffect(() => { muat() }, [])
  async function aksi(p: PromiseLike<{ error: { message: string } | null }>, sukses: string) {
    const { error } = await p
    setMsg(!error ? sukses : error.message.includes('exclusion') ? 'Jadwal bentrok' : error.message)
    await muat()
    return !error
  }
  async function hapus(id: number) {
    const { error } = await db.rpc('hapus_reservasi', { p_id: id })
    setMsg(!error ? `Reservasi #${id} berhasil dihapus permanen` : `Gagal menghapus: ${error.code === 'PGRST202' ? 'jalankan 003_hapus_reservasi.sql di Supabase terlebih dahulu.' : error.message}`)
    await muat()
  }
  const toast = msg && <button onClick={() => setMsg('')} className="fixed bottom-4 right-4 z-[100] rounded-md bg-slate-900 p-3 text-white">{msg}</button>
  if (mode === 'buat') return (
    <div className={box + ' space-y-3'}>
      {toast}
      <h1 className="text-xl font-bold text-blue-950">Buat reservasi</h1>
      <Form uid={me.id} awal={awal} kirim={v => aksi(db.from('reservasi').insert(v), 'Reservasi diajukan, menunggu persetujuan')} />
    </div>
  )

  const dasar = list.filter(r => (!f.dari || r.tanggal >= f.dari) && (!f.sampai || r.tanggal <= f.sampai) && (!f.kat || r.fasilitas?.kategori === f.kat))
  const hitung = (s: string) => dasar.filter(r => r.status_reservasi === s).length
  const tampil = saring ? dasar.filter(r => r.status_reservasi === saring) : dasar
  const baris = () => [['ID', 'Pemohon', 'Fasilitas', 'Tanggal', 'Mulai', 'Selesai', 'Peserta', 'Status'],
    ...tampil.map(r => [r.id_reservasi, r.profiles?.nama_lengkap, r.fasilitas?.nama_fasilitas, r.tanggal, jam(r.waktu_mulai), jam(r.waktu_selesai), r.jumlah_peserta, r.status_reservasi].map(x => String(x ?? '')))]
  const judul = `Laporan SIRAM ${f.dari || 'awal'} s.d. ${f.sampai || 'akhir'} ${f.kat} | Total ${dasar.length}, ` + STATUS.map(s => `${s} ${hitung(s)}`).join(', ')
  async function rekap() {
    if (f.dari && f.sampai) await db.from('laporan_reservasi').insert({ periode_mulai: f.dari, periode_selesai: f.sampai, total_reservasi: dasar.length, total_disetujui: hitung('Disetujui'), total_ditolak: hitung('Ditolak'), dibuat_oleh: me.id })
  }
  function csv() {
    const teks = baris().map(b => b.map(v => `"${v.replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([teks], { type: 'text/csv' }))
    a.download = 'laporan-siram.csv'; a.click()
  }
  const keputusan = (r: Row, setuju: boolean) => (
    <Modal judul={setuju ? 'Setujui reservasi' : 'Tolak reservasi'} tombol={setuju ? 'Approve' : 'Reject'} varian={setuju ? 'default' : 'destructive'}>{tutup =>
      <form className="space-y-3" onSubmit={async e => {
        e.preventDefault()
        const c = String(new FormData(e.currentTarget).get('c'))
        if (await aksi(db.rpc('putuskan', { p_id: r.id_reservasi, p_setuju: setuju, p_catatan: c }), 'Keputusan disimpan')) tutup()
      }}>
        <Rincian data={rincian(r).slice(1, 8)} />
        <textarea name="c" required={!setuju} placeholder={setuju ? 'Catatan (opsional)' : 'Alasan penolakan (wajib)'} className={field} />
        <Button type="submit">Konfirmasi</Button>
      </form>}
    </Modal>)

  return (
    <div className="space-y-4">
      {toast}
      {mode === 'laporan' && <div className={box + ' space-y-2'}>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <label>Dari <input type="date" value={f.dari} onChange={e => setF({ ...f, dari: e.target.value })} /></label>
          <label>Sampai <input type="date" value={f.sampai} onChange={e => setF({ ...f, sampai: e.target.value })} /></label>
          <select aria-label="Kategori" value={f.kat} onChange={e => setF({ ...f, kat: e.target.value })}><option value="">Semua kategori</option>{KATEGORI.map(k => <option key={k}>{k}</option>)}</select>
          <Button size="sm" onClick={() => { rekap(); pdfLaporan(judul, baris()) }}>Unduh PDF</Button>
          <Button size="sm" variant="outline" onClick={() => { rekap(); print() }}>Cetak</Button>
          <Button size="sm" variant="outline" onClick={csv}>Unduh CSV</Button>
        </div>
        <p>Laporan SIRAM, periode {f.dari || 'awal'} s.d. {f.sampai || 'akhir'} {f.kat}. Total {dasar.length} reservasi.</p>
        <Grafik data={STATUS.map(s => [s, hitung(s)])} />
      </div>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {['', ...STATUS].map(s => (
          <div key={s} role="button" tabIndex={0} onClick={() => setSaring(s)} onKeyDown={e => e.key === 'Enter' && setSaring(s)} aria-pressed={saring === s} className={box + ' cursor-pointer' + (saring === s ? ' !border-blue-950' : '')}>
            <span className="block text-2xl font-bold">{s ? hitung(s) : dasar.length}</span>{s || 'Total'}
          </div>))}
      </div>
      <section className={box}>
        <h2 className="mb-2 text-lg font-bold text-blue-950">{pemohon ? 'Riwayat reservasi' : mode === 'verifikasi' ? 'Verifikasi reservasi' : 'Data reservasi'}</h2>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead><tr>{['ID', 'Pemohon', 'Fasilitas', 'Tanggal', 'Waktu', 'Tujuan', 'Peserta', 'Status', 'Aksi'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
            <tbody>{tampil.map(r => (
              <tr key={r.id_reservasi} className="border-t [&>td]:p-2">
                <td>{r.id_reservasi}</td><td>{r.profiles?.nama_lengkap} ({r.profiles?.peran})</td><td>{r.fasilitas?.nama_fasilitas}</td>
                <td>{r.tanggal}</td><td>{jam(r.waktu_mulai)} - {jam(r.waktu_selesai)}</td><td>{r.tujuan_kegiatan}</td><td>{r.jumlah_peserta}</td>
                <td><span className={'rounded px-2 py-1 ' + warna[r.status_reservasi]}>{r.status_reservasi}</span></td>
                <td><div className="flex gap-2">
                  <Modal judul={`Reservasi #${r.id_reservasi}`} tombol={r.status_reservasi === 'Ditolak' ? 'Lihat Alasan' : 'Detail'} varian="outline">{() => <Rincian data={rincian(r)} />}</Modal>
                  {pemohon && r.status_reservasi === 'Pending' && <>
                    <Modal judul="Edit reservasi" tombol="Edit">{tutup => <Form uid={me.id} awal={r} kirim={async v => { const ok = await aksi(db.from('reservasi').update(v).eq('id_reservasi', r.id_reservasi), 'Reservasi diperbarui'); if (ok) tutup(); return ok }} />}</Modal>
                    <Konfirmasi tombol="Batalkan" pesan="Reservasi ini akan dibatalkan." ya={() => aksi(db.from('reservasi').update({ status_reservasi: 'Dibatalkan' }).eq('id_reservasi', r.id_reservasi), 'Reservasi dibatalkan')} />
                  </>}
                  {me.peran === 'pimpinan' && r.status_reservasi === 'Pending' && <>{keputusan(r, true)}{keputusan(r, false)}</>}
                  {r.tiket_reservasi && <Modal judul="E-Tiket SIRAM" tombol="E-Tiket">{() => <>
                    <Rincian data={dataTiket(r)} />
                    <div className="flex gap-2 print:hidden"><Button onClick={() => pdfTiket(r)}>Unduh PDF</Button><Button variant="outline" onClick={() => print()}>Cetak</Button></div>
                  </>}</Modal>}
                  {me.peran === 'admin' && mode === 'data' && <HapusReservasi r={r} hapus={() => hapus(r.id_reservasi)} />}
                </div></td>
              </tr>))}
            </tbody>
          </table>
        </div>
        {!tampil.length && <p className="p-2 text-slate-600">Belum ada reservasi.</p>}
      </section>
    </div>
  )
}
