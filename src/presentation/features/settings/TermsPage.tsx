import { useMemo } from 'react'
import { ArrowRight, Plus, Trash2 } from 'lucide-react'
import { BASE_TYPES } from '@/domain/catalog'
import { applyTerms, DEFAULT_GROUPS, termHits, type Term } from '@/domain/config'
import { shippedModuleLabel } from '@/domain/uiLabels'
import { Button } from '../../ui/Button'
import { UNIT_NAMES } from '../../records/text'
import { useSettings } from './context'
import { Panel, TextCell } from './parts'

const SUGGESTIONS: readonly Term[] = [
  { from: 'Pabrik', to: 'Plant' },
  { from: 'Pelanggan', to: 'Klien' },
  { from: 'Pemasok', to: 'Vendor' },
  { from: 'Karyawan', to: 'Pegawai' },
  { from: 'Gudang', to: 'Depo' },
  { from: 'Perjalanan', to: 'Trip' },
]

/** Every label the terms can reach: modules, menu groups, units, record types, fields and statuses. */
function allLabels(): string[] {
  const out = new Set<string>()
  for (const [, label, ids] of DEFAULT_GROUPS) {
    out.add(label)
    for (const m of ids) out.add(shippedModuleLabel(m))
  }
  for (const name of Object.values(UNIT_NAMES)) out.add(name)
  for (const t of BASE_TYPES) {
    out.add(t.name)
    for (const f of t.fields) out.add(f.label)
    for (const s of t.workflow.states) out.add(s.label)
  }
  return [...out]
}

/** Terminology: swap the platform's words for the company's own, everywhere a label shows. */
export default function TermsPage() {
  const { draft, update } = useSettings()
  const labels = useMemo(allLabels, [])
  const terms = draft.terms
  const setTerms = (next: readonly Term[]) => update((c) => ({ ...c, terms: next }))
  const setAt = (i: number, patch: Partial<Term>) => setTerms(terms.map((t, j) => (j === i ? { ...t, ...patch } : t)))
  const examples = labels.filter((l) => applyTerms(l, terms) !== l).slice(0, 12)

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Panel
        title="Istilah"
        detail="Ganti kata bawaan dengan kata yang dipakai perusahaan. Berlaku untuk nama modul, grup menu, unit, jenis data, field dan status. Huruf besar di awal kata ikut dipertahankan. Label yang diubah langsung di Jenis data tetap menang."
        action={
          <Button size="sm" onClick={() => setTerms([...terms, { from: '', to: '' }])}>
            <Plus aria-hidden className="size-4" /> Tambah istilah
          </Button>
        }
      >
        {terms.length === 0 && <p className="rounded-panel bg-raised p-4 text-sm text-muted">Belum ada istilah. Tambah sendiri atau pakai salah satu saran di bawah.</p>}
        <ul className="space-y-2">
          {terms.map((t, i) => {
            const hits = termHits(t.from, labels)
            return (
              <li key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <TextCell label={`Kata bawaan baris ${i + 1}`} value={t.from} placeholder="Kata bawaan" onChange={(v) => setAt(i, { from: v })} className="sm:max-w-56" />
                <ArrowRight aria-hidden className="size-4 shrink-0 text-subtle" />
                <TextCell label={`Kata pengganti baris ${i + 1}`} value={t.to} placeholder="Kata pengganti" onChange={(v) => setAt(i, { to: v })} className="sm:max-w-56" />
                <span className="w-24 shrink-0 text-xs text-muted tabular">{t.from.trim() ? `${hits} label` : ''}</span>
                <Button size="icon-sm" variant="ghost" aria-label={`Hapus istilah ${t.from || i + 1}`} onClick={() => setTerms(terms.filter((_, j) => j !== i))}>
                  <Trash2 aria-hidden className="size-4" />
                </Button>
              </li>
            )
          })}
        </ul>
        <div>
          <p className="mb-2 eyebrow">Saran</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.filter((s) => !terms.some((t) => t.from.toLowerCase() === s.from.toLowerCase())).map((s) => (
              <button key={s.from} type="button" onClick={() => setTerms([...terms, s])} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-raised px-3 text-xs hover:bg-control">
                {s.from} <ArrowRight aria-hidden className="size-3 text-subtle" /> {s.to}
              </button>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="Contoh hasil" detail={`${labels.filter((l) => applyTerms(l, terms) !== l).length} label berubah.`} className="xl:sticky xl:top-0 xl:self-start">
        {examples.length === 0 ? (
          <p className="text-sm text-muted">Isi istilah untuk melihat contohnya.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {examples.map((l) => (
              <li key={l} className="rounded-panel bg-raised px-3 py-2">
                <span className="text-muted line-through">{l}</span>
                <span className="block font-medium">{applyTerms(l, terms)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
