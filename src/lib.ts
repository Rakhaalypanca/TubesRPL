import { createClient } from '@supabase/supabase-js'
export const siap = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
export const db = createClient(import.meta.env.VITE_SUPABASE_URL || 'http://belum-diisi', import.meta.env.VITE_SUPABASE_ANON_KEY || 'belum-diisi')
export type Row = Record<string, any>
export const field = 'w-full rounded-md border border-slate-300 bg-white p-2'
export const btn = 'rounded-md bg-blue-950 px-3 py-2 text-white disabled:opacity-40'
export const red = 'rounded-md bg-red-900 px-3 py-2 text-white'
export const box = 'rounded-lg border border-slate-200 bg-white p-4'
export const warna: Row = { Pending: 'bg-amber-100', Disetujui: 'bg-green-100', Ditolak: 'bg-red-100', Dibatalkan: 'bg-slate-200' }

export const KATEGORI = ['Ruang Rapat', 'Aula', 'Laboratorium', 'Peralatan']
export const PERAN = ['dosen', 'staf', 'mahasiswa', 'admin', 'pimpinan']
export const jam = (s?: string) => (s ?? '').slice(0, 5)
