import { useState } from 'react'
import { Check } from 'lucide-react'
import { applyIndustry, DEFAULT_GROUPS, describeChanges, INDUSTRIES, isModuleOn, type Industry } from '@/domain/config'
import { moduleLabel } from '@/domain/uiLabels'
import { cn } from '@/lib/cn'
import { Tag } from '../../ui/Badge'
import { ConfirmDialog } from '../../ui/ConfirmDialog'
import { moduleIcon } from '../../ui/moduleIcons'
import { changeName, useSettings } from './context'
import { Panel } from './parts'

const ALL = DEFAULT_GROUPS.flatMap(([, , ids]) => ids)

/** Industry templates: one click sets the modules and terms a kind of business usually starts with. */
export default function IndustryPage() {
  const { draft, update } = useSettings()
  const [pick, setPick] = useState<Industry | null>(null)
  const preview = pick ? describeChanges(draft, applyIndustry(draft, pick.id), changeName) : []

  return (
    <div className="space-y-4">
      <Panel title="Template industri" detail="Template mengatur modul yang menyala, nama produk dan istilah awal. Setelah itu semuanya tetap bisa diubah satu per satu. Data yang ada tidak tersentuh.">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {INDUSTRIES.map((i) => {
            const current = draft.org.industry === i.id
            const mods = i.modules.length ? i.modules : ALL.filter((m) => isModuleOn(m, draft))
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => (current ? undefined : setPick(i))}
                aria-pressed={current}
                className={cn('flex cursor-pointer flex-col gap-3 rounded-panel border p-4 text-left transition-colors', current ? 'border-accent bg-accent-soft' : 'border-line bg-raised hover:border-line-strong')}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold">{i.label}</span>
                  {current && (
                    <Tag tone="accent">
                      <Check aria-hidden className="mr-1 inline size-3" />
                      Dipakai
                    </Tag>
                  )}
                </span>
                <span className="text-sm text-body">{i.detail}</span>
                <span className="text-xs text-muted">Contoh: {i.examples}</span>
                <span className="mt-auto flex flex-wrap gap-1" aria-label={`${mods.length} modul`}>
                  {mods.slice(0, 9).map((m) => {
                    const Icon = moduleIcon(m)
                    return (
                      <span key={m} title={moduleLabel(m)} className="grid size-7 place-items-center rounded-full bg-card text-muted">
                        <Icon aria-hidden className="size-3.5" />
                      </span>
                    )
                  })}
                  {mods.length > 9 && <span className="grid h-7 place-items-center rounded-full bg-card px-2 text-xs text-muted">+{mods.length - 9}</span>}
                </span>
                {i.terms.length > 0 && <span className="text-xs text-muted">Istilah: {i.terms.map((t) => `${t.from} → ${t.to}`).join(', ')}</span>}
              </button>
            )
          })}
        </div>
      </Panel>

      <ConfirmDialog
        open={Boolean(pick)}
        title={`Pakai template ${pick?.label ?? ''}?`}
        confirm="Pakai template"
        onConfirm={() => {
          if (pick) update((c) => applyIndustry(c, pick.id))
          setPick(null)
        }}
        onClose={() => setPick(null)}
      >
        {preview.length ? (
          <ul className="max-h-60 list-disc space-y-1 overflow-y-auto pl-4">
            {preview.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : (
          <p>Template ini tidak mengubah apa pun dari draf sekarang.</p>
        )}
        <p className="mt-3 text-xs text-muted">Masuk ke draf dulu. Anda masih bisa membuangnya sebelum diterapkan.</p>
      </ConfirmDialog>
    </div>
  )
}
