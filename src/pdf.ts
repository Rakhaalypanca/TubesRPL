import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { jam, type Row } from './lib'

export const rincian = (r: Row): [string, unknown][] => [['ID reservasi', r.id_reservasi], ['Pemohon', r.profiles?.nama_lengkap], ['Fasilitas', r.fasilitas?.nama_fasilitas], ['Kategori', r.fasilitas?.kategori], ['Tanggal', r.tanggal], ['Waktu', `${jam(r.waktu_mulai)} - ${jam(r.waktu_selesai)}`], ['Tujuan', r.tujuan_kegiatan], ['Peserta', r.jumlah_peserta], ['Alat tambahan', r.alat_tambahan], ['Status', r.status_reservasi], ['Catatan keputusan', r.catatan_keputusan]]
export const dataTiket = (r: Row): [string, unknown][] => [['Kode tiket', r.tiket_reservasi.kode_tiket], ...rincian(r).slice(0, 9), ['Diterbitkan', new Date(r.tiket_reservasi.tanggal_terbit).toLocaleString('id-ID')], ['Status tiket', r.tiket_reservasi.status_tiket]]

export function pdfTiket(r: Row) {
  const d = new jsPDF()
  d.setFontSize(18); d.text('SIRAM - E-Tiket Reservasi', 14, 18)
  d.setFontSize(10); d.text('Sistem Informasi Reservasi Ruang Rapat dan Fasilitas Kampus', 14, 25)
  autoTable(d, { startY: 30, theme: 'grid', body: dataTiket(r).map(([k, v]) => [k, String(v || '-')]) })
  d.save(`e-tiket-${r.tiket_reservasi.kode_tiket}.pdf`)
}

export function pdfLaporan(judul: string, [head, ...body]: string[][]) {
  const d = new jsPDF({ orientation: 'landscape' })
  d.setFontSize(11); d.text(judul, 14, 14)
  autoTable(d, { startY: 20, head: [head], body, styles: { fontSize: 8 }, headStyles: { fillColor: [23, 37, 84] } })
  d.save('laporan-siram.pdf')
}
