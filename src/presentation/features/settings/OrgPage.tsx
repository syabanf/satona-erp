import { Check, LayoutGrid, Search } from 'lucide-react'
import { DEFAULT_CONFIG } from '@/domain/config'
import { contrast, hexToRgb, strongFor } from '@/lib/color'
import { cn } from '@/lib/cn'
import { Input } from '../../ui/Field'
import { useSettings } from './context'
import { Panel, Setting } from './parts'

/** The WIT.id palette's accent-strength colours: red first, then its deeper reds, the blue text tone and ink. */
const SWATCHES: ReadonlyArray<[hex: string, name: string]> = [
  ['#ed1c24', 'WIT red'],
  ['#d7141c', 'WIT pop red'],
  ['#a3171d', 'WIT deep red'],
  ['#2f6db5', 'WIT blue'],
  ['#101112', 'WIT ink'],
]

/** Company name, product name, tagline and the accent colour, with a live preview of the console chrome. */
export default function OrgPage() {
  const { draft, update } = useSettings()
  const org = draft.org
  const set = (patch: Partial<typeof org>) => update((c) => ({ ...c, org: { ...c.org, ...patch } }))
  const valid = Boolean(hexToRgb(org.accent))
  const strong = valid ? strongFor(org.accent) : DEFAULT_CONFIG.org.accent
  const ratio = valid ? contrast(strong, '#ffffff') : 0

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <Panel title="Identitas" detail="Tampil di menu kiri, halaman masuk, judul tab browser, kop dokumen cetak dan situs profil.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Setting label="Nama perusahaan" htmlFor="org-company" hint="Dipakai di kop surat jalan, PO, slip gaji dan laporan.">
              <Input id="org-company" aria-invalid={!org.company.trim() || undefined} value={org.company} onChange={(e) => set({ company: e.target.value })} />
            </Setting>
            <Setting label="Nama produk" htmlFor="org-product" hint="Tampil di judul tab browser, halaman masuk dan kop dokumen.">
              <Input id="org-product" aria-invalid={!org.product.trim() || undefined} value={org.product} onChange={(e) => set({ product: e.target.value })} />
            </Setting>
            <Setting label="Tagline" htmlFor="org-tagline" className="sm:col-span-2" hint="Satu kalimat di halaman masuk dan situs profil.">
              <Input id="org-tagline" value={org.tagline} onChange={(e) => set({ tagline: e.target.value })} />
            </Setting>
          </div>
        </Panel>

        <Panel title="Warna aksen" detail="Satu warna untuk tombol utama, titik status, tautan dan kolom terpilih, diambil dari palet WIT.id. Merah WIT adalah bawaan.">
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Pilihan warna">
            {SWATCHES.map(([hex, name]) => {
              const on = org.accent.toLowerCase() === hex
              return (
                <button key={hex} type="button" role="radio" aria-checked={on} aria-label={name} title={name} onClick={() => set({ accent: hex })} className={cn('grid size-10 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-card', on && 'ring-2 ring-fg')} style={{ background: hex }}>
                  {on && <Check aria-hidden className="size-4 text-white" />}
                </button>
              )
            })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Setting label="Kode hex" htmlFor="org-accent" hint={valid && !SWATCHES.some(([hex]) => hex === org.accent.toLowerCase()) ? 'Warna ini di luar palet WIT.id.' : undefined}>
              <Input id="org-accent" value={org.accent} onChange={(e) => set({ accent: e.target.value.trim() })} aria-invalid={!valid || undefined} className="font-mono" />
            </Setting>
            <div className="rounded-panel bg-raised p-3 text-sm">
              <p className="text-xs text-muted">Kontras teks putih di tombol</p>
              <p className="mt-1 font-semibold tabular">
                {ratio.toFixed(2)} : 1 <span className={cn('ml-1 text-xs', ratio >= 4.5 ? 'text-success' : 'text-danger')}>{ratio >= 4.5 ? 'lolos WCAG AA' : 'belum lolos'}</span>
              </p>
              {valid && strong.toLowerCase() !== org.accent.toLowerCase() && <p className="mt-1 text-xs text-muted">Tombol memakai {strong} agar terbaca.</p>}
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Pratinjau" detail="Begini menu dan tombol tampil setelah diterapkan." className="xl:sticky xl:top-0 xl:self-start">
        <div className="overflow-hidden rounded-panel border border-line bg-canvas">
          <div className="flex items-center gap-2.5 border-b border-line bg-card px-4 py-3">
            <span aria-hidden className="grid size-7 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: strong }}>
              W
            </span>
            <span className="truncate text-sm font-bold">
              {org.product || 'Nama produk'}
              <span style={{ color: org.accent }}>.</span>
            </span>
          </div>
          <div className="space-y-1 bg-card p-2 text-sm">
            {['Beranda', 'Persetujuan saya', 'Semua modul'].map((label, i) => (
              <div key={label} className={cn('flex items-center gap-2 rounded-lg px-3 py-2', i === 0 ? 'font-semibold' : 'text-muted')} style={i === 0 ? { background: `${org.accent}1a`, color: strong } : undefined}>
                <LayoutGrid aria-hidden className="size-4" />
                {label}
              </div>
            ))}
          </div>
          <div className="space-y-3 p-4">
            <p className="text-lg font-bold tracking-tight">
              {org.company || 'Nama perusahaan'}
              <span style={{ color: org.accent }}>.</span>
            </p>
            <p className="text-xs text-muted">{org.tagline}</p>
            <div className="flex items-center gap-2 rounded-full border border-line bg-card px-3 py-2 text-xs text-muted">
              <Search aria-hidden className="size-3.5" /> Cari data atau menu
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex h-8 items-center rounded-full px-3 text-xs font-medium text-white" style={{ background: strong }}>
                Buat pesanan
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line-strong bg-raised px-3 text-xs">
                <span className="size-2 rounded-full" style={{ background: org.accent }} /> Menunggu
              </span>
            </div>
          </div>
        </div>
      </Panel>
    </div>
  )
}
