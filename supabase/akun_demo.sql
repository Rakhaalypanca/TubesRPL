insert into profiles(id,nama_lengkap,email,peran)
select id, initcap(split_part(email,'@',1))||' Demo', email, split_part(email,'@',1) from auth.users
where email in ('dosen@siram.test','staf@siram.test','mahasiswa@siram.test','admin@siram.test','pimpinan@siram.test')
on conflict do nothing;
