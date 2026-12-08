import { useRef, useState, type ChangeEvent } from 'react'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { BASE_TYPES } from '@/domain/catalog'
import { configProblems, DEFAULT_CONFIG, describeChanges, normalizeConfig, type PlatformConfig } from '@/domain/config'
import { Button } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/ConfirmDialog'
import { useToast } from '../../ui/useToast'
import { changeName, useSettings } from './context'
import { Panel } from './parts'

const when = (iso: string) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

/** Export the configuration as JSON, load one from a file, go back to the shipped setup, and read what changed when. */
export default function TransferPage() {
  const { saved, draft, update } = useSettings()
  const notify = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [incoming, setIncoming] = useState<PlatformConfig | null>(null)
  const [reset, setReset] = useState(false)

  function download() {
    const { history: _history, ...portable } = draft
    const blob = new Blob([JSON.stringify(portable, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `konfigurasi-${draft.org.company.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'platform'}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function load(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      setIncoming({ ...normalizeConfig(JSON.parse(await f.text())), history: saved.history })
    } catch {
      notify({ title: 'Berkas tidak bisa dibaca', description: 'Pilih berkas JSON hasil ekspor konfigurasi.', tone: 'danger' })
    }
  }

  const incomingChanges = incoming ? describeChanges(draft, incoming, changeName) : []
  const incomingProblems = incoming ? configProblems(incoming, BASE_TYPES) : []

  return (
    <div className="space-y-4">
      <Panel title="Ekspor dan impor" detail="Bawa konfigurasi dari lingkungan uji ke produksi, atau simpan cadangan sebelum perubahan besar. Impor masuk ke draf dulu.">
        <div className="flex flex-wrap gap-2">
          <Button onClick={download}>
            <Download aria-hidden className="size-4" /> Ekspor JSON
          </Button>
          <Button onClick={() => file.current?.click()}>
            <Upload aria-hidden className="size-4" /> Impor JSON
          </Button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={load} />
          <Button variant="ghost" onClick={() => setReset(true)}>
            <RotateCcw aria-hidden className="size-4" /> Kembali ke bawaan
          </Button>
        </div>
      </Panel>

      <Panel title="Riwayat perubahan" detail="Setiap kali konfigurasi diterapkan, platform mencatat siapa, kapan dan apa saja yang berubah.">
        {saved.history.length === 0 ? (
          <p className="rounded-panel bg-raised p-4 text-sm text-muted">Belum ada perubahan yang diterapkan. Platform berjalan dengan konfigurasi bawaan.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-line pl-5">
            {saved.history.map((h) => (
              <li key={h.at} className="relative">
                <span aria-hidden className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-accent ring-4 ring-card" />
                <p className="text-sm font-semibold">
                  {when(h.at)} <span className="font-normal text-muted">· {h.by}</span>
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-body">
                  {h.summary.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <ConfirmDialog
        open={Boolean(incoming)}
        title={`Impor ${incomingChanges.length} perubahan?`}
        confirm="Masukkan ke draf"
        onConfirm={() => {
          if (incoming) update(() => incoming)
          setIncoming(null)
        }}
        onClose={() => setIncoming(null)}
      >
        {incomingProblems.length > 0 && <p className="mb-2 rounded-panel bg-warning-soft p-2 text-xs text-warning">{incomingProblems.length} masalah perlu dibereskan sebelum diterapkan.</p>}
        <ul className="max-h-60 list-disc space-y-1 overflow-y-auto pl-4">
          {incomingChanges.length ? incomingChanges.map((c) => <li key={c}>{c}</li>) : <li>Sama dengan draf sekarang.</li>}
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={reset}
        title="Kembali ke konfigurasi bawaan?"
        confirm="Masukkan ke draf"
        onConfirm={() => {
          update(() => ({ ...DEFAULT_CONFIG, history: saved.history }))
          setReset(false)
        }}
        onClose={() => setReset(false)}
      >
        Semua nama, modul, field tambahan dan istilah kembali seperti saat platform dipasang. Perubahan masuk draf; terapkan dari bilah di bawah. Field tambahan yang sudah berisi data tetap tersimpan di datanya.
      </ConfirmDialog>
    </div>
  )
}
