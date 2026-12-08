import { useState } from 'react'
import { AlertTriangle, Lock, Search } from 'lucide-react'
import { BASE_TYPES } from '@/domain/catalog'
import { CORE_MODULES, DEFAULT_GROUPS, isModuleOn, menuGroups, missingNeeds, type PlatformConfig } from '@/domain/config'
import { moduleLabel, shippedModuleLabel } from '@/domain/uiLabels'
import { cn } from '@/lib/cn'
import { Button } from '../../ui/Button'
import { Input, Select } from '../../ui/Field'
import { moduleIcon } from '../../ui/moduleIcons'
import { Switch } from '../../ui/Switch'
import { useSettings } from './context'
import { Changed, Panel, TextCell } from './parts'

type ModuleOverride = PlatformConfig['modules'][string]

/** Switch modules on and off, rename them and file them under a menu group; rename the groups too. */
export default function ModulesPage() {
  const { draft, update } = useSettings()
  const [q, setQ] = useState('')
  const groups = menuGroups(draft)
  const groupOptions = DEFAULT_GROUPS.map(([id]) => ({ value: id, label: groups.find(([g]) => g === id)?.[1] ?? id }))

  const setModule = (id: string, patch: ModuleOverride) =>
    update((c) => {
      const next: ModuleOverride = { ...c.modules[id], ...patch }
      for (const k of Object.keys(next) as Array<keyof ModuleOverride>) if (next[k] === undefined || next[k] === '') delete next[k]
      const modules = { ...c.modules, [id]: next }
      if (!Object.keys(next).length) delete modules[id]
      return { ...c, modules }
    })
  const setAll = (ids: readonly string[], enabled: boolean) => update((c) => ({ ...c, modules: { ...c.modules, ...Object.fromEntries(ids.filter((m) => !CORE_MODULES.includes(m)).map((m) => [m, { ...c.modules[m], enabled }])) } }))

  const needle = q.trim().toLowerCase()
  const matches = (id: string) => !needle || `${id} ${moduleLabel(id)} ${draft.modules[id]?.name ?? ''}`.toLowerCase().includes(needle)
  const total = groups.reduce((s, [, , ids]) => s + ids.length, 0)
  const on = groups.reduce((s, [, , ids]) => s + ids.filter((m) => isModuleOn(m, draft)).length, 0)

  return (
    <div className="space-y-4">
      <Panel
        title="Modul dan menu"
        detail="Modul yang dimatikan hilang dari menu, pencarian, hak akses dan beranda. Datanya tetap tersimpan dan muncul lagi saat modul dinyalakan."
        action={
          <span className="text-sm font-semibold tabular">
            {on} dari {total} aktif
          </span>
        }
      >
        <Input icon={<Search className="size-4" />} placeholder="Cari modul" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari modul" />
      </Panel>

      {groups.map(([gid, label, ids]) => {
        const shown = ids.filter(matches)
        if (!shown.length) return null
        const shippedLabel = DEFAULT_GROUPS.find(([g]) => g === gid)?.[1] ?? gid
        return (
          <Panel
            key={gid}
            title={label}
            action={
              <>
                <Button size="sm" variant="ghost" onClick={() => setAll(ids, true)}>
                  Nyalakan semua
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setAll(ids, false)}>
                  Matikan semua
                </Button>
              </>
            }
          >
            <div className="flex items-center gap-2">
              <TextCell label={`Nama grup ${shippedLabel}`} value={draft.groups[gid] ?? ''} placeholder={`Nama grup: ${shippedLabel}`} onChange={(v) => update((c) => ({ ...c, groups: v.trim() ? { ...c.groups, [gid]: v } : Object.fromEntries(Object.entries(c.groups).filter(([g]) => g !== gid)) }))} className="max-w-sm" />
            </div>
            <ul className="divide-y divide-line">
              {shown.map((id) => {
                const Icon = moduleIcon(id)
                const core = CORE_MODULES.includes(id)
                const enabled = isModuleOn(id, draft)
                const o = draft.modules[id] ?? {}
                const missing = enabled ? missingNeeds(id, draft) : []
                const types = BASE_TYPES.filter((t) => t.module === id).length
                return (
                  <li key={id} className={cn('flex flex-wrap items-center gap-3 py-3', !enabled && 'opacity-60')}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-raised">
                      <Icon aria-hidden className="size-5 text-muted" />
                    </span>
                    <div className="min-w-[180px] flex-1">
                      <TextCell label={`Nama modul ${id}`} value={o.name ?? ''} placeholder={shippedModuleLabel(id)} onChange={(v) => setModule(id, { name: v })} />
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 px-3 text-xs text-muted">
                        <span className="font-mono uppercase">{id}</span>
                        <span>{types} jenis data</span>
                        {missing.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-warning">
                            <AlertTriangle aria-hidden className="size-3" />
                            Butuh {missing.map((m) => moduleLabel(m)).join(', ')}
                          </span>
                        )}
                      </p>
                    </div>
                    <Select compact aria-label={`Grup menu ${id}`} value={o.group ?? gid} options={groupOptions} onChange={(e) => setModule(id, { group: e.target.value === DEFAULT_GROUPS.find(([, , m]) => m.includes(id))?.[0] ? undefined : e.target.value })} className="w-44" />
                    <Changed on={Boolean(o.name || o.group)} label={`modul ${id}`} onReset={() => setModule(id, { name: undefined, group: undefined })} />
                    {core ? (
                      <span title="Modul inti selalu aktif" className="inline-flex h-7 w-12 items-center justify-center rounded-full bg-control text-muted">
                        <Lock aria-label="Modul inti" className="size-3.5" />
                      </span>
                    ) : (
                      <Switch checked={enabled} onChange={(v) => setModule(id, { enabled: v ? undefined : false })} label={`${enabled ? 'Matikan' : 'Nyalakan'} ${moduleLabel(id)}`} />
                    )}
                  </li>
                )
              })}
            </ul>
          </Panel>
        )
      })}
    </div>
  )
}
