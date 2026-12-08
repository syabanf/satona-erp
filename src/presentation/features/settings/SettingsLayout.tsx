import { useMemo, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { AlertTriangle, Blocks, Building2, CheckCircle2, Coins, Database, Factory, History, LayoutDashboard, Palette, Type, type LucideIcon } from 'lucide-react'
import { BASE_TYPES } from '@/domain/catalog'
import { configProblems, describeChanges, type PlatformConfig } from '@/domain/config'
import { can } from '@/domain/erp'
import { SETTINGS } from '@/domain/menu'
import { cn } from '@/lib/cn'
import { useAccess } from '../../hooks/useRecords'
import { useServices } from '../../hooks/useServices'
import { useSession } from '../../hooks/useSession'
import { useStored } from '../../hooks/useStored'
import { Button } from '../../ui/Button'
import { ConfirmDialog } from '../../ui/ConfirmDialog'
import { EmptyState } from '../../ui/States'
import { changeName, SettingsCtx, type SettingsContext } from './context'

const ICON: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  org: Palette,
  industry: Factory,
  units: Building2,
  modules: Blocks,
  types: Database,
  terms: Type,
  regional: Coins,
  transfer: History,
}

const APPLIED = 'wit-config-applied'

/**
 * Platform configuration workspace. Edits gather in a draft kept in this browser; the bar at the bottom counts them,
 * lists them for review and applies them all at once, which reloads the app so every screen picks them up.
 */
export default function SettingsLayout() {
  const services = useServices()
  const { role } = useSession()
  const accessFor = useAccess()
  const saved = useMemo(() => services.config.load(), [services])
  const [stored, setStored] = useStored<PlatformConfig | null>('wit-config-draft', null)
  const draft = stored ?? saved
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [applied, setApplied] = useState(() => {
    try {
      const flag = sessionStorage.getItem(APPLIED)
      sessionStorage.removeItem(APPLIED)
      return flag
    } catch {
      return null
    }
  })

  const changes = useMemo(() => describeChanges(saved, draft, changeName), [saved, draft])
  const problems = useMemo(() => configProblems(draft, BASE_TYPES), [draft])
  const ctx: SettingsContext = useMemo(
    () => ({ saved, draft, changes, problems, update: (change) => setStored(change(stored ?? saved)) }),
    [saved, draft, changes, problems, stored, setStored],
  )

  if (role.id !== 'admin' && !can(accessFor('sys'), 'approve')) {
    return <EmptyState title="Hanya administrator sistem">Konfigurasi platform hanya bisa diubah oleh peran yang menyetujui di modul Administrasi sistem.</EmptyState>
  }

  function apply() {
    setBusy(true)
    const entry = { at: new Date().toISOString(), by: role.name, summary: changes }
    services.config.save({ ...draft, history: [entry, ...saved.history].slice(0, 20) })
    setStored(null)
    try {
      sessionStorage.setItem(APPLIED, String(changes.length))
    } catch {
      // Blocked storage: the reload happens without the confirmation line.
    }
    window.location.reload()
  }

  return (
    <SettingsCtx.Provider value={ctx}>
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Bagian konfigurasi" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:sticky lg:top-0 lg:mx-0 lg:flex-col lg:rounded-card lg:border lg:border-line lg:bg-card lg:p-2 lg:shadow-card">
          {SETTINGS.map(([id, label, path]) => {
            const Icon = ICON[id] ?? LayoutDashboard
            const flagged = problems.some((p) => p.section === id)
            return (
              <NavLink
                key={id}
                to={path ? `/settings/${path}` : '/settings'}
                end={!path}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-10 shrink-0 items-center gap-2.5 rounded-full px-3.5 text-sm whitespace-nowrap transition-colors lg:rounded-xl',
                    isActive ? 'bg-accent-soft font-semibold text-accent-text' : 'border border-line bg-card text-body hover:bg-raised lg:border-0 lg:bg-transparent',
                  )
                }
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{label.replace(' konfigurasi', '')}</span>
                {flagged && <AlertTriangle aria-label="Ada masalah" className="ml-auto size-3.5 text-danger" />}
              </NavLink>
            )
          })}
        </nav>

        <div className="min-w-0 space-y-4 pb-28">
          {applied && (
            <p role="status" className="flex items-center gap-2 rounded-card bg-success-soft px-4 py-3 text-sm font-medium text-success">
              <CheckCircle2 aria-hidden className="size-4" />
              {applied} perubahan diterapkan ke seluruh platform.
              <button type="button" onClick={() => setApplied(null)} className="ml-auto cursor-pointer text-xs underline">
                Tutup
              </button>
            </p>
          )}
          <Outlet />
        </div>
      </div>

      {changes.length > 0 && (
        <div role="region" aria-label="Perubahan belum diterapkan" className="sticky bottom-4 z-30 mt-4 flex flex-wrap items-center gap-3 rounded-card border border-line bg-invert px-4 py-3 text-on-invert shadow-float lg:ml-[256px]">
          <span className="grid size-8 place-items-center rounded-full bg-accent-strong text-sm font-semibold text-white tabular">{changes.length}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Perubahan belum diterapkan</p>
            <p className="truncate text-xs opacity-75">{problems.length ? `${problems.length} masalah harus dibereskan dulu` : changes.slice(0, 2).join(' · ')}</p>
          </div>
          <Button size="sm" variant="ghost" className="text-on-invert hover:bg-white/10 hover:text-on-invert" onClick={() => setStored(null)}>
            Buang
          </Button>
          <Button size="sm" variant="onPop" onClick={() => setReview(true)}>
            Tinjau dan terapkan
          </Button>
        </div>
      )}

      <ConfirmDialog open={review} title={`Terapkan ${changes.length} perubahan?`} confirm="Terapkan sekarang" busy={busy} disabled={problems.length > 0} onConfirm={apply} onClose={() => setReview(false)}>
        {problems.length > 0 && (
          <ul className="mb-3 space-y-1 rounded-panel bg-danger-soft p-3 text-xs text-danger">
            {problems.map((p) => (
              <li key={p.message}>{p.message}</li>
            ))}
          </ul>
        )}
        <ul className="max-h-64 list-disc space-y-1 overflow-y-auto pl-4">
          {changes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Aplikasi dimuat ulang supaya menu, formulir dan laporan memakai pengaturan baru. Data yang sudah ada tidak berubah.</p>
      </ConfirmDialog>
    </SettingsCtx.Provider>
  )
}
