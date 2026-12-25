import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { db, siap, field, btn, type Row } from './lib'
import { Shell } from './shell'
import './index.css'

function Login() {
  const [err, setErr] = useState(''), [show, setShow] = useState(false)
  async function masuk(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const { error } = await db.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setErr(error ? 'Login gagal. Periksa email dan password Anda.' : '')
  }
  return (
    <main className="grid min-h-screen place-items-center bg-blue-950 p-4">
      <form onSubmit={masuk} className="w-full max-w-sm space-y-3 rounded-lg border-t-8 border-red-900 bg-white p-6">
        <h1 className="text-3xl font-bold text-blue-950">SIRAM</h1>
        <p className="text-sm text-slate-600">Reservasi ruang rapat dan fasilitas kampus</p>
        <input name="email" type="email" required aria-label="Email" placeholder="Email" className={field} />
        <input name="password" type={show ? 'text' : 'password'} required aria-label="Password" placeholder="Password" className={field} />
        <label className="flex gap-2 text-sm"><input type="checkbox" onChange={() => setShow(!show)} />Tampilkan password</label>
        {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
        <button className={btn + ' w-full'}>Login</button>
      </form>
    </main>
  )
}

function App() {
  const [me, setMe] = useState<Row | null | undefined>(undefined), [err, setErr] = useState('')
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_e, s) => {
      setTimeout(async () => {
        if (!s) return setMe(null)
        const r = await db.from('profiles').select().eq('id', s.user.id).single()
        setMe(r.data); setErr(r.data ? '' : 'Profil akun belum dibuat (jalankan akun_demo.sql).')
      })
    })
    return () => data.subscription.unsubscribe()
  }, [])
  if (!siap) return <p className="p-6">Konfigurasi belum diisi: lengkapi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env atau di Vercel.</p>
  if (me === undefined) return <p className="p-6">Memuat…</p>
  return me ? <BrowserRouter><Shell key={me.id} me={me} /></BrowserRouter> : <>{err && <p role="alert" className="bg-red-100 p-3">{err}</p>}<Login /></>
}
createRoot(document.getElementById('root')!).render(<App />)
