create extension if not exists btree_gist;
create table profiles(
 id uuid primary key references auth.users on delete cascade,
 nama_lengkap text not null, email text not null unique,
 peran text not null check (peran in ('dosen','staf','mahasiswa','admin','pimpinan')),
 created_at timestamptz not null default now());
create table fasilitas(
 id_fasilitas bigint generated always as identity primary key,
 nama_fasilitas text not null unique,
 kategori text not null check (kategori in ('Ruang Rapat','Aula','Laboratorium','Peralatan')),
 kapasitas int not null check (kapasitas>0),
 status_fasilitas text not null default 'Aktif' check (status_fasilitas in ('Aktif','Pemeliharaan')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table reservasi(
 id_reservasi bigint generated always as identity primary key,
 id_pengguna uuid not null references profiles,
 id_fasilitas bigint not null references fasilitas,
 tanggal date not null, waktu_mulai time not null, waktu_selesai time not null,
 tujuan_kegiatan text not null, jumlah_peserta int not null check (jumlah_peserta>0),
 alat_tambahan text, catatan_keputusan text,
 status_reservasi text not null default 'Pending' check (status_reservasi in ('Pending','Disetujui','Ditolak','Dibatalkan')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (waktu_selesai>waktu_mulai),
 -- menjamin dua persetujuan bentrok mustahil, termasuk saat bersamaan
 exclude using gist (id_fasilitas with =, tsrange(tanggal+waktu_mulai, tanggal+waktu_selesai) with &&) where (status_reservasi='Disetujui'));
create index on reservasi(id_pengguna);
create index on reservasi(id_fasilitas,tanggal);
create table tiket_reservasi(
 id_tiket bigint generated always as identity primary key,
 id_reservasi bigint not null unique references reservasi,
 kode_tiket text not null unique default 'SRM-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
 tanggal_terbit timestamptz not null default now(), status_tiket text not null default 'Berlaku');
create table laporan_reservasi(
 id_laporan bigint generated always as identity primary key,
 periode_mulai date not null, periode_selesai date not null,
 total_reservasi int, total_disetujui int, total_ditolak int,
 dibuat_oleh uuid references profiles on delete set null);

create function peran_saya() returns text language sql stable security definer set search_path=public
as $$ select peran from profiles where id=auth.uid() $$;

create function cek_reservasi() returns trigger language plpgsql security definer set search_path=public as $$
declare f fasilitas;
begin
 if new.status_reservasi in ('Pending','Disetujui') then
  select * into f from fasilitas where id_fasilitas=new.id_fasilitas for share;
  if f.status_fasilitas<>'Aktif' then raise exception 'Fasilitas tidak aktif'; end if;
  if f.kategori<>'Peralatan' and new.jumlah_peserta>f.kapasitas then raise exception 'Peserta melebihi kapasitas'; end if;
  if new.tanggal<(now() at time zone 'Asia/Jakarta')::date then raise exception 'Tanggal sudah lewat'; end if;
  if exists(select 1 from reservasi where id_fasilitas=new.id_fasilitas and tanggal=new.tanggal and status_reservasi='Disetujui'
    and id_reservasi<>new.id_reservasi and new.waktu_mulai<waktu_selesai and new.waktu_selesai>waktu_mulai)
  then raise exception 'Jadwal bentrok'; end if;
 end if;
 new.updated_at=now(); return new;
end $$;
create trigger trg_cek before insert or update on reservasi for each row execute function cek_reservasi();

create function cari_tersedia(p_tgl date,p_mulai time,p_selesai time) returns setof fasilitas language sql stable security definer set search_path=public as $$
 select * from fasilitas f where status_fasilitas='Aktif' and not exists(select 1 from reservasi r where r.id_fasilitas=f.id_fasilitas
 and r.tanggal=p_tgl and r.status_reservasi='Disetujui' and p_mulai<r.waktu_selesai and p_selesai>r.waktu_mulai) order by nama_fasilitas $$;
revoke execute on function cari_tersedia(date,time,time) from public, anon;
grant execute on function cari_tersedia(date,time,time) to authenticated;

create function putuskan(p_id bigint,p_setuju boolean,p_catatan text default null) returns void language plpgsql security definer set search_path=public as $$
begin
 if peran_saya() is distinct from 'pimpinan' then raise exception 'Akses ditolak'; end if;
 if not p_setuju and coalesce(trim(p_catatan),'')='' then raise exception 'Alasan penolakan wajib diisi'; end if;
 update reservasi set status_reservasi=case when p_setuju then 'Disetujui' else 'Ditolak' end, catatan_keputusan=p_catatan
  where id_reservasi=p_id and status_reservasi='Pending';
 if not found then raise exception 'Reservasi sudah diproses'; end if;
 if p_setuju then insert into tiket_reservasi(id_reservasi) values(p_id); end if;
end $$;

alter table profiles enable row level security;
alter table fasilitas enable row level security;
alter table reservasi enable row level security;
alter table tiket_reservasi enable row level security;
alter table laporan_reservasi enable row level security;
create policy p_baca on profiles for select using (id=auth.uid() or peran_saya() in ('admin','pimpinan'));
create policy f_baca on fasilitas for select to authenticated using (true);
create policy f_admin on fasilitas for all using (peran_saya()='admin') with check (peran_saya()='admin');
create policy r_baca on reservasi for select using (id_pengguna=auth.uid() or peran_saya() in ('admin','pimpinan'));
create policy r_buat on reservasi for insert with check (id_pengguna=auth.uid() and status_reservasi='Pending' and peran_saya() in ('dosen','staf','mahasiswa'));
create policy r_ubah on reservasi for update using (id_pengguna=auth.uid() and status_reservasi='Pending')
 with check (id_pengguna=auth.uid() and status_reservasi in ('Pending','Dibatalkan'));
create policy t_baca on tiket_reservasi for select using (exists(select 1 from reservasi r where r.id_reservasi=tiket_reservasi.id_reservasi));
create policy l_kelola on laporan_reservasi for all using (peran_saya() in ('admin','pimpinan')) with check (dibuat_oleh=auth.uid() and peran_saya() in ('admin','pimpinan'));

insert into fasilitas(nama_fasilitas,kategori,kapasitas) values
('Ruang Rapat A','Ruang Rapat',20),('Ruang Rapat B','Ruang Rapat',30),('Aula Utama','Aula',100),
('Laboratorium Komputer 1','Laboratorium',35),('Proyektor','Peralatan',1),('Sound System','Peralatan',1);
