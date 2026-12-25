import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Rincian } from './ui'
import { rincian } from './pdf'
import type { Row } from './lib'

export function HapusReservasi({ r, hapus }: { r: Row; hapus: () => void }) {
  if (!['Disetujui', 'Ditolak', 'Dibatalkan'].includes(r.status_reservasi))
    return <span title="Reservasi Pending tidak bisa dihapus"><Button size="sm" variant="destructive" disabled>Hapus</Button></span>
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button size="sm" variant="destructive">Hapus</Button></AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus permanen reservasi #{r.id_reservasi}?</AlertDialogTitle>
          <AlertDialogDescription>Data tidak bisa dikembalikan.{r.tiket_reservasi && ` E-Tiket ${r.tiket_reservasi.kode_tiket} ikut dihapus.`}</AlertDialogDescription>
        </AlertDialogHeader>
        <Rincian data={rincian(r)} />
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={hapus}>Hapus permanen</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
