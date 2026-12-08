import { applyTerms } from '@/domain/config'
import { ENTITY_ICON } from '../entityStyle'
import { UNIT_NAMES } from '../../records/text'
import { useResource } from '../../hooks/useResource'
import { useServices } from '../../hooks/useServices'
import { CardSkeleton } from '../../ui/States'
import { useSettings } from './context'
import { Changed, Panel, TextCell } from './parts'

type Key = 'name' | 'short' | 'sector'
const COLUMNS: ReadonlyArray<[Key, string]> = [
  ['name', 'Nama lengkap'],
  ['short', 'Nama pendek'],
  ['sector', 'Bidang'],
]

/** Business units (subsidiaries, plants, branches): their names in menus, charts, filters and print headers. */
export default function UnitsPage() {
  const { draft, update } = useSettings()
  const { erp } = useServices()
  const entities = useResource('erp.entities', () => erp.entities())
  const set = (id: string, key: Key, value: string) =>
    update((c) => {
      const next = { ...c.units[id], [key]: value }
      if (!value.trim()) delete next[key]
      const units = { ...c.units, [id]: next }
      if (!Object.keys(next).length) delete units[id]
      return { ...c, units }
    })

  return (
    <Panel title="Unit usaha" detail="Perusahaan anak, pabrik atau cabang yang memiliki data. Nama baru tampil di filter, grafik, kop dokumen dan laporan konsolidasi. Kosongkan untuk kembali ke nama bawaan.">
      {!entities.data ? (
        <CardSkeleton lines={4} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 pr-3 font-medium">Unit</th>
                {COLUMNS.map(([k, label]) => (
                  <th key={k} className="px-2 py-2 font-medium">
                    {label}
                  </th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {entities.data.map((e) => {
                const Icon = ENTITY_ICON[e.id]
                const o = draft.units[e.id] ?? {}
                const shipped = { name: applyTerms(UNIT_NAMES[e.id] ?? e.id), short: 'Sama dengan nama lengkap', sector: 'Bidang bawaan' }
                return (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-3">
                      <span className="flex items-center gap-2">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised">
                          <Icon aria-hidden className="size-4 text-muted" />
                        </span>
                        <span className="font-mono text-xs text-muted">{e.id}</span>
                      </span>
                    </td>
                    {COLUMNS.map(([k, label]) => (
                      <td key={k} className="px-2 py-2.5">
                        <TextCell label={`${label} ${e.id}`} value={o[k] ?? ''} placeholder={shipped[k]} onChange={(v) => set(e.id, k, v)} />
                      </td>
                    ))}
                    <td>
                      <Changed on={Object.keys(o).length > 0} label={`unit ${e.id}`} onReset={() => update((c) => ({ ...c, units: Object.fromEntries(Object.entries(c.units).filter(([id]) => id !== e.id)) }))} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">Menambah unit baru membutuhkan data awal (bagan akun, gudang, karyawan) sehingga dilakukan bersama tim implementasi saat backend tersambung.</p>
    </Panel>
  )
}
