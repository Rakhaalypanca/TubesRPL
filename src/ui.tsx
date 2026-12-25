import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'

export function Modal({ judul, tombol, varian, children }: { judul: string; tombol: string; varian?: 'default' | 'outline' | 'destructive'; children: (tutup: () => void) => ReactNode }) {
  const [buka, setBuka] = useState(false)
  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogTrigger asChild><Button size="sm" variant={varian}>{tombol}</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{judul}</DialogTitle><DialogDescription className="sr-only">{judul}</DialogDescription></DialogHeader>
        {children(() => setBuka(false))}
      </DialogContent>
    </Dialog>
  )
}

export const Konfirmasi = ({ tombol, pesan, ya }: { tombol: string; pesan: string; ya: () => void }) => (
  <AlertDialog>
    <AlertDialogTrigger asChild><Button size="sm" variant="destructive">{tombol}</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{tombol}?</AlertDialogTitle><AlertDialogDescription>{pesan}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Kembali</AlertDialogCancel><AlertDialogAction onClick={ya}>Ya, lanjutkan</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)

export const Rincian = ({ data }: { data: [string, unknown][] }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-left text-sm">
    {data.map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-600">{k}</dt><dd className="font-semibold break-words">{String(v || '-')}</dd></div>)}
  </dl>
)
