grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on profiles, fasilitas, reservasi, tiket_reservasi, laporan_reservasi to authenticated;
grant insert, update, delete on fasilitas to authenticated;
grant insert, update on reservasi to authenticated;
grant insert on laporan_reservasi to authenticated;
grant execute on function peran_saya(), putuskan(bigint,boolean,text) to authenticated;
