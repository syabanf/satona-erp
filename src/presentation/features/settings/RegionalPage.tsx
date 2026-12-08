import { CURRENCIES, LOCALES } from '@/domain/config'
import { Select } from '../../ui/Field'
import { useSettings } from './context'
import { Panel, Setting } from './parts'

const SAMPLES: ReadonlyArray<[string, number]> = [
  ['Harga satuan', 12_500],
  ['Nilai pesanan', 48_750_000],
  ['Pendapatan grup', 31_400_000_000],
]

function preview(locale: string, currency: string, value: number, compact = false) {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: compact ? 1 : currency === 'IDR' ? 0 : 2, notation: compact ? 'compact' : 'standard' }).format(value)
  } catch {
    return '·'
  }
}

/** Currency and number style for every amount on screen, in tables, charts, print and CSV. */
export default function RegionalPage() {
  const { draft, update } = useSettings()
  const { locale, currency } = draft.regional
  const set = (patch: Partial<typeof draft.regional>) => update((c) => ({ ...c, regional: { ...c.regional, ...patch } }))

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Panel title="Mata uang dan angka" detail="Mengatur cara nilai uang tampil. Nilainya sendiri tidak dikonversi: platform menyimpan angka dalam mata uang yang dipakai saat transaksi dicatat.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Setting label="Mata uang" htmlFor="reg-currency">
            <Select id="reg-currency" className="w-full" value={currency} onChange={(e) => set({ currency: e.target.value })} options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))} />
          </Setting>
          <Setting label="Format angka" htmlFor="reg-locale">
            <Select id="reg-locale" className="w-full" value={locale} onChange={(e) => set({ locale: e.target.value })} options={LOCALES.map((l) => ({ value: l.code, label: l.label }))} />
          </Setting>
        </div>
        <p className="text-xs text-muted">Bahasa tampilan tetap Bahasa Indonesia. Tanggal, zona waktu dan awal tahun buku mengikuti pengaturan server saat backend tersambung.</p>
      </Panel>

      <Panel title="Pratinjau" className="xl:sticky xl:top-0 xl:self-start">
        <dl className="space-y-2">
          {SAMPLES.map(([label, value]) => (
            <div key={label} className="rounded-panel bg-raised p-3">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-0.5 font-semibold tabular">{preview(locale, currency, value)}</dd>
              <dd className="text-xs text-muted tabular">Ringkas: {preview(locale, currency, value, true)}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  )
}
