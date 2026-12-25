import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { LayoutDashboard, CalendarPlus, History, Building2, Users, FileText, CheckSquare, UserRound, LogOut, Search } from 'lucide-react'
import { db, field, btn, box, type Row } from './lib'
import { Reservasi } from './reservasi'
import { Cari } from './form'
import { Fasilitas, Pengguna } from './admin'
import { Grafik } from './grafik'

export function Shell({ me }: { me: Row }) {
  const admin = me.peran === 'admin'
  const data = ['/data', 'Data reservasi', History] as const, lap = ['/laporan', 'Laporan', FileText] as const
  const menu = [['/', 'Dashboard', LayoutDashboard] as const,
    ...(admin ? [['/fasilitas', 'Kelola fasilitas', Building2] as const, ['/pengguna', 'Kelola pengguna', Users] as const, data, lap]
      : me.peran === 'pimpinan' ? [['/verifikasi', 'Verifikasi', CheckSquare] as const, data, lap]
      : [['/cari', 'Cari fasilitas', Search] as const, ['/buat', 'Buat reservasi', CalendarPlus] as const, ['/riwayat', 'Riwayat', History] as const]),
    ['/profil', 'Profil', UserRound] as const]
  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <nav className="flex gap-1 overflow-x-auto bg-blue-950 p-3 text-white md:w-56 md:shrink-0 md:flex-col">
        <b className="p-2 text-xl">SIRAM</b>
        {menu.map(([ke, label, Ikon]) => <NavLink key={ke} to={ke} end className={({ isActive }) => 'flex items-center gap-2 whitespace-nowrap rounded-md p-2 ' + (isActive ? 'bg-red-900' : '')}><Ikon size={18} />{label}</NavLink>)}
        <button onClick={() => { history.replaceState(null, '', '/'); db.auth.signOut() }} className="flex items-center gap-2 p-2"><LogOut size={18} />Logout</button>
      </nav>
      <div className="min-w-0 flex-1">
        <header className="border-b-4 border-red-900 bg-white p-3 text-right text-sm print:hidden">{me.nama_lengkap} ({me.peran})</header>
        <main className="mx-auto max-w-6xl p-4">
          <Routes>
            <Route path="/" element={<Beranda me={me} />} />
            {!admin && me.peran !== 'pimpinan' && <Route path="/cari" element={<Cari />} />}
            <Route path="/profil" element={<Profil me={me} />} />
            {admin && <Route path="/fasilitas" element={<Fasilitas />} />}
            {admin && <Route path="/pengguna" element={<Pengguna />} />}
            {menu.filter(m => ['/buat', '/riwayat', '/verifikasi', '/data', '/laporan'].includes(m[0])).map(([p]) =>
              <Route key={p} path={p} element={<Reservasi key={p} me={me} mode={p.slice(1)} />} />)}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function Beranda({ me }: { me: Row }) {
  const [r, setR] = useState<Row[]>([]), [fas, setFas] = useState<Row[]>([]), [orang, setOrang] = useState(0)
  useEffect(() => {
    db.from('reservasi').select('*, fasilitas(nama_fasilitas), profiles(nama_lengkap)').order('updated_at', { ascending: false }).then(x => setR(x.data ?? []))
    db.from('fasilitas').select().then(x => setFas(x.data ?? []))
    db.from('profiles').select('*', { count: 'exact', head: true }).then(x => setOrang(x.count ?? 0))
  }, [])
  const n = (s: string) => r.filter(x => x.status_reservasi === s).length
  const pemohon = !['admin', 'pimpinan'].includes(me.peran)
  const kartu = me.peran === 'admin'
    ? [['Total fasilitas', fas.length], ['Fasilitas aktif', fas.filter(f => f.status_fasilitas === 'Aktif').length], ['Pemeliharaan', fas.filter(f => f.status_fasilitas === 'Pemeliharaan').length], ['Pengguna', orang], ['Total reservasi', r.length], ['Pending', n('Pending')]]
    : [['Total reservasi', r.length], ['Pending', n('Pending')], ['Disetujui', n('Disetujui')], ['Ditolak', n('Ditolak')]]
  const hariIni = new Date().toLocaleDateString('en-CA')
  const akan = r.filter(x => x.status_reservasi === 'Disetujui' && x.tanggal >= hariIni).sort((a, b) => (a.tanggal + a.waktu_mulai).localeCompare(b.tanggal + b.waktu_mulai))
  const daftar = (judul: string, isi: Row[]) => <section className={box}>
    <h2 className="font-bold text-blue-950">{judul}</h2>
    {isi.map(x => <p key={x.id_reservasi} className="border-t border-slate-200 py-1 text-sm">{x.fasilitas?.nama_fasilitas}, {x.tanggal} pukul {x.waktu_mulai.slice(0, 5)}, {x.profiles?.nama_lengkap} ({x.status_reservasi})</p>)}
    {!isi.length && <p className="text-sm text-slate-600">Belum ada data.</p>}
  </section>
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{kartu.map(([k, v]) => <div key={k} className={box}><b className="block text-2xl">{v}</b>{k}</div>)}</div>
      {pemohon ? <><Link to="/buat" className={btn + ' inline-block'}>Reservasi baru</Link>{daftar('Jadwal mendatang', akan)}</>
        : <div className={box}><Grafik data={['Pending', 'Disetujui', 'Ditolak', 'Dibatalkan'].map(s => [s, n(s)])} /></div>}
      {daftar('Aktivitas terbaru', r.slice(0, 5))}
    </div>
  )
}

function Profil({ me }: { me: Row }) {
  const [msg, setMsg] = useState('')
  return (
    <form className={box + ' max-w-md space-y-2'} onSubmit={async e => {
      e.preventDefault()
      const form = e.currentTarget
      const { error } = await db.auth.updateUser({ password: String(new FormData(form).get('p')) })
      setMsg(error ? error.message : 'Password diperbarui'); form.reset()
    }}>
      <h1 className="text-xl font-bold text-blue-950">Profil</h1>
      <p>{me.nama_lengkap}<br />{me.email}<br />{me.peran}</p>
      <input name="p" type="password" minLength={8} required aria-label="Password baru" placeholder="Password baru (min. 8)" className={field} />
      <button className={btn}>Ganti password</button>
      {msg && <p role="status">{msg}</p>}
    </form>
  )
}
