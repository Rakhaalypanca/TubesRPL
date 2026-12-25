export function Grafik({ data }: { data: (string | number)[][] }) {
  const max = Math.max(1, ...data.map(d => Number(d[1])))
  return <div className="space-y-1">{data.map(([k, v]) => <div key={k} className="flex items-center gap-2 text-sm">
    <span className="w-24">{k}</span><div className="h-4 rounded-sm bg-blue-950" style={{ width: `${Number(v) / max * 60}%` }} /><b>{v}</b></div>)}</div>
}
