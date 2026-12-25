# SIRAM
1. Buat proyek Supabase, lalu jalankan `supabase/migrations/001_siram.sql` di SQL Editor.
2. Authentication: matikan pendaftaran publik (Allow new users to sign up). Tambah user (Auto Confirm) dengan email dosen@, staf@, mahasiswa@, admin@, pimpinan@siram.test, masing-masing dengan password kuat pilihan Anda.
3. Jalankan `supabase/akun_demo.sql`.
4. `cp .env.example .env`, isi Project URL dan anon atau publishable key (jangan pernah secret atau service_role), lalu `npm install && npm run dev`.
5. Vercel: import repositori (preset Vite), isi kedua variabel env, Deploy.

## Wajib tambahan
- Jalankan `supabase/migrations/002_grants.sql` di SQL Editor (setelah 001).
- Deploy Edge Function untuk Kelola Pengguna: `npx supabase login`, lalu `npx supabase functions deploy kelola-pengguna --project-ref <ref-proyek>`.

## Hapus permanen riwayat (admin)
Jalankan `supabase/migrations/003_hapus_reservasi.sql` di SQL Editor, lalu deploy ulang aplikasi.
