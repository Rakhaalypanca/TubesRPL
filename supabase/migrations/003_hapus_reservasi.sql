-- Hapus permanen riwayat reservasi, khusus admin. Struktur tabel tidak diubah.
create or replace function hapus_reservasi(p_id bigint) returns void
language plpgsql security definer set search_path=public as $$
declare s text;
begin
 if peran_saya() is distinct from 'admin' then raise exception 'Akses ditolak: hanya admin yang boleh menghapus reservasi'; end if;
 select status_reservasi into s from reservasi where id_reservasi=p_id for update;
 if not found then raise exception 'Reservasi tidak ditemukan atau sudah dihapus'; end if;
 if s not in ('Disetujui','Ditolak','Dibatalkan') then raise exception 'Reservasi berstatus % tidak boleh dihapus', s; end if;
 delete from tiket_reservasi where id_reservasi=p_id; -- E-Tiket dulu, karena foreign key
 delete from reservasi where id_reservasi=p_id;
end $$;
revoke execute on function hapus_reservasi(bigint) from public, anon;
grant execute on function hapus_reservasi(bigint) to authenticated;
-- hapus langsung lewat API tetap tertutup untuk semua peran
revoke delete, truncate on reservasi, tiket_reservasi from anon, authenticated;
notify pgrst, 'reload schema';
