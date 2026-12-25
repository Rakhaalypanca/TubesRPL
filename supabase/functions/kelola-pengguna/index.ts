import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders as cors } from 'npm:@supabase/supabase-js@2/cors'
const balas = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const db = createClient(Deno.env.get('SUPABASE_URL')!, JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: { user } } = await db.auth.getUser(req.headers.get('Authorization')?.replace('Bearer ', '') ?? '')
  if (!user) return balas({ error: 'Belum login' }, 401)
  const { data: me } = await db.from('profiles').select('peran').eq('id', user.id).single()
  if (me?.peran !== 'admin') return balas({ error: 'Akses ditolak' }, 403)

  const { aksi, id, nama_lengkap, email, peran, password } = await req.json()
  if ((aksi === 'tambah' || password) && !(password?.length >= 8)) return balas({ error: 'Password minimal 8 karakter' })
  let gagal: { message: string } | null = null
  if (aksi === 'tambah') {
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true })
    if (error) return balas({ error: error.message })
    gagal = (await db.from('profiles').insert({ id: data.user.id, nama_lengkap, email, peran })).error
    if (gagal) await db.auth.admin.deleteUser(data.user.id)
  } else if (aksi === 'ubah') {
    if (id === user.id && peran !== 'admin') return balas({ error: 'Peran akun sendiri tidak bisa diubah' })
    gagal = (await db.auth.admin.updateUserById(id, { email, email_confirm: true, ...(password && { password }) })).error
    if (!gagal) gagal = (await db.from('profiles').update({ nama_lengkap, email, peran }).eq('id', id)).error
  } else if (aksi === 'hapus') {
    if (id === user.id) return balas({ error: 'Akun yang sedang dipakai tidak bisa dihapus' })
    const { count } = await db.from('reservasi').select('*', { count: 'exact', head: true }).eq('id_pengguna', id)
    if (count) return balas({ error: 'Pengguna punya riwayat reservasi sehingga tidak bisa dihapus' })
    gagal = (await db.auth.admin.deleteUser(id)).error
  } else return balas({ error: 'Aksi tidak dikenal' })
  return balas(gagal ? { error: gagal.message } : { ok: true })
})
