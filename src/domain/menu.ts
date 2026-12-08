/**
 * SAP Easy Access style menu: Cockpit, then Entity > Module > Master data / Transactions / Reports / Configuration.
 * Every leaf carries a transaction code; the tree hides what the session role cannot reach.
 */
import { menuGroups } from './config'
import { can, type Access, type ErpModule, type Role } from './erp'
import { canCreate, type RecordType } from './records'
import { areasFor, EMPLOYEE_HOME } from './selfService'
import { subModuleOf, subModulesOf } from './subModules'
import { moduleLabel, recordLabel } from './uiLabels'

export type MenuKind = 'folder' | 'create' | 'master' | 'transaction' | 'approval' | 'report' | 'config' | 'page'

export interface MenuNode {
  id: string
  label: string
  kind: MenuKind
  tcode?: string
  to?: string
  /** Approval worklists show how many records wait; the sidebar fills the number. */
  approval?: { type: string; status: string }
  children?: MenuNode[]
}

interface MenuInput {
  modules: readonly Pick<ErpModule, 'id' | 'code' | 'name' | 'entity' | 'live'>[]
  types: readonly RecordType[]
  accessFor: (module: string) => Access
}

/** Extra operational screens filed under a module's reports, after its insight and live view. */
const VIEWS: Record<string, ReadonlyArray<{ label: string; to: string }>> = {
  tms: [
    { label: 'Fleet check-in (P2H & gate)', to: '/fleet/checkin' },
    { label: 'Safety ADAS & DSM', to: '/fleet/safety' },
  ],
  tfm: [{ label: 'Tank farm 3D', to: '/tank-farm?view=3d' }],
  mrp: [
    { label: 'Papan jadwal dan kapasitas', to: '/mrp/planning' },
    { label: 'MRP: kebutuhan bahan', to: '/mrp/run' },
  ],
  gtr: [{ label: 'Telusur lot', to: '/traceability/ledger' }],
  bi: [{ label: 'Group analytics', to: '/analytics' }],
  mes: [
    { label: 'SCADA pabrik', to: '/mes/scada' },
    { label: 'Plant line 3D', to: '/mes/cockpit?view=3d' },
  ],
  eam: [{ label: 'SCADA pabrik', to: '/mes/scada' }],
  fin: [
    { label: 'Bagan akun', to: '/finance/coa' },
    { label: 'Laporan keuangan', to: '/finance/reports' },
    { label: 'Rekonsiliasi bank', to: '/finance/bank' },
    { label: 'Payment run pemasok', to: '/finance/payment-run' },
  ],
  hrs: [
    { label: 'Kalkulator pesangon', to: '/hris/severance' },
    { label: 'Kalibrasi dan siklus 360', to: '/hris/performance' },
    { label: 'Papan rekrutmen', to: '/modules/hrs/candidates?view=board' },
    { label: 'Psikotes kandidat', to: '/hris/psikotes' },
  ],
  she: [
    { label: 'Permit to work board', to: '/she?view=permits' },
    { label: 'Health & environment', to: '/she?view=health' },
  ],
}

/** The sections of the platform configuration workspace, in menu order: id, menu label, path under /settings. */
export const SETTINGS: ReadonlyArray<[id: string, label: string, path: string]> = [
  ['overview', 'Ringkasan konfigurasi', ''],
  ['org', 'Organisasi dan merek', 'org'],
  ['industry', 'Template industri', 'industry'],
  ['units', 'Unit usaha', 'units'],
  ['modules', 'Modul dan menu', 'modules'],
  ['types', 'Jenis data dan field', 'types'],
  ['terms', 'Istilah', 'terms'],
  ['regional', 'Regional dan format', 'regional'],
  ['transfer', 'Impor, ekspor dan riwayat', 'transfer'],
]

const path = (t: RecordType) => `/modules/${t.module}/${t.key.split('.')[1]}`
const folder = (id: string, label: string, children: MenuNode[]): MenuNode | null => (children.length ? { id, label, kind: 'folder', children } : null)
const present = (xs: Array<MenuNode | null>) => xs.filter((x): x is MenuNode => x !== null)

function typeItems(t: RecordType, access: Access): MenuNode[] {
  const base = `${t.key}`
  const items: MenuNode[] = []
  if (canCreate(t, access)) items.push({ id: `${base}:create`, label: `Buat ${recordLabel(t.key, t.singular.toLowerCase())}`, kind: 'create', tcode: `${t.prefix}01`, to: t.createPage ?? `${path(t)}/new` })
  items.push({ id: `${base}:list`, label: `Daftar ${recordLabel(t.key, t.name.toLowerCase())}`, kind: t.area, tcode: `${t.prefix}02`, to: path(t) })
  if (can(access, 'approve')) {
    const waiting = [...new Set(t.workflow.transitions.filter((m) => m.needs === 'approve').map((m) => m.from))]
    waiting.forEach((status, i) => {
      const label = t.workflow.states.find((s) => s.id === status)?.label ?? status
      items.push({ id: `${base}:approve:${status}`, label: `Setujui ${recordLabel(t.key, t.name.toLowerCase())} · ${label.toLowerCase()}`, kind: 'approval', tcode: `${t.prefix}${String(5 + i).padStart(2, '0')}`, to: `${path(t)}?status=${status}`, approval: { type: t.key, status } })
    })
  }
  return items
}

function moduleNode(m: MenuInput['modules'][number], types: readonly RecordType[], access: Access): MenuNode | null {
  if (access === 'none') return null
  const mine = types.filter((t) => t.module === m.id)
  const typeFolder = (t: RecordType) => folder(`${t.key}:folder`, recordLabel(t.key, t.name).replace(/^\w/, (letter) => letter.toUpperCase()), typeItems(t, access)) as MenuNode
  const group = (area: RecordType['area']) => mine.filter((t) => t.area === area).map(typeFolder)
  // Modules with sub-modules list their record types per sub-module instead of master data and activities.
  const subs = subModulesOf(m.id)
  const records = subs.length
    ? subs.map((label, i) => folder(`${m.id}:sub${i}`, label, mine.filter((t) => subModuleOf(t.key) === label).map(typeFolder)))
    : [folder(`${m.id}:master`, 'Data utama', group('master')), folder(`${m.id}:transactions`, 'Aktivitas', group('transaction'))]
  const reports: MenuNode[] = [{ id: `${m.id}:insight`, label: `Ringkasan ${moduleLabel(m.id, m.name)}`, kind: 'report', tcode: `${m.code}R1`, to: `/modules/${m.id}` }]
  if (m.live) reports.push({ id: `${m.id}:live`, label: m.live.label.replace(/^Buka /, '').replace(/^\w/, (c) => c.toUpperCase()), kind: 'report', tcode: `${m.code}R2`, to: m.live.to })
  for (const [i, v] of (VIEWS[m.id] ?? []).entries()) reports.push({ id: `${m.id}:view${i}`, label: v.label, kind: 'report', tcode: `${m.code}R${i + 3}`, to: v.to })
  return folder(`${m.id}`, moduleLabel(m.id, m.name), present([
    ...records,
    folder(`${m.id}:reports`, 'Laporan', reports),
    folder(`${m.id}:config`, 'Pengaturan', [
      { id: `${m.id}:schema`, label: 'Jenis data dan alur kerja', kind: 'config', tcode: `${m.code}C1`, to: `/modules/${m.id}/config` },
      { id: `${m.id}:about`, label: 'Cakupan dan pengguna', kind: 'config', tcode: `${m.code}C2`, to: `/modules/${m.id}/about` },
    ]),
  ]))
}

export function buildMenu({ modules, types, accessFor }: MenuInput): MenuNode[] {
  const cockpit: MenuNode = {
    id: 'cockpit',
    label: 'Ringkasan grup',
    kind: 'folder',
    children: [
      { id: 'overview', label: 'Beranda grup', kind: 'page', tcode: 'ZOV', to: '/dashboard' },
      { id: 'approvals', label: 'Persetujuan saya', kind: 'page', tcode: 'ZAPP', to: '/approvals' },
      { id: 'catalogue', label: 'Semua modul', kind: 'page', tcode: 'ZMOD', to: '/modules' },
      { id: 'users', label: 'Pengguna dan akses', kind: 'page', tcode: 'ZUSR', to: '/users' },
      { id: 'monitoring', label: 'Monitoring sistem', kind: 'page', tcode: 'ZMON', to: '/monitoring' },
      { id: 'automation', label: 'Otomatisasi', kind: 'page', tcode: 'ZAUT', to: '/automation' },
      { id: 'scan', label: 'Pindai QR', kind: 'page', tcode: 'ZSCN', to: '/scan' },
      { id: 'profile', label: 'Profil saya', kind: 'page', tcode: 'ZPRF', to: '/profile' },
      { id: 'integration', label: 'Integrasi sistem', kind: 'page', tcode: 'ZINT', to: '/integration' },
      { id: 'coverage', label: 'Cakupan sistem', kind: 'page', tcode: 'ZGAP', to: '/coverage' },
    ],
  }
  // Only system administrators (approve rights on the system module) change the platform's configuration.
  const settings = !can(accessFor('sys'), 'approve') ? null : folder('settings', 'Konfigurasi platform', SETTINGS.map(([id, label, path], i) => ({ id: `settings:${id}`, label, kind: 'config', tcode: `ZCF${i}`, to: path ? `/settings/${path}` : '/settings' })))
  // One menu for the whole platform: modules sit under what they do, whichever unit runs them.
  const groups = menuGroups()
  const byFunction = groups.map(([id, label, ids]) => folder(`group:${id}`, label, present(ids.flatMap((mid) => modules.filter((m) => m.id === mid)).map((m) => moduleNode(m, types, accessFor(m.id))))))
  const rest = present(modules.filter((m) => !groups.some(([, , ids]) => ids.includes(m.id))).map((m) => moduleNode(m, types, accessFor(m.id))))
  return present([cockpit, settings, ...byFunction, rest.length ? folder('group:other', 'Lainnya', rest) : null])
}

export function* walk(nodes: readonly MenuNode[]): Generator<MenuNode> {
  for (const n of nodes) {
    yield n
    if (n.children) yield* walk(n.children)
  }
}

/** The landing page of a folder: one card per sub-feature. */
export const folderPath = (id: string) => `/menu/${encodeURIComponent(id)}`

/** The folders from the root down to the node with `id`, or empty when it is not in the tree. */
export function chainTo(tree: readonly MenuNode[], id: string): MenuNode[] {
  for (const n of tree) {
    if (n.id === id) return [n]
    const rest = n.children ? chainTo(n.children, id) : []
    if (rest.length) return [n, ...rest]
  }
  return []
}

/** Accepts `TRP01`, `trp01` or SAP's `/nTRP01`. */
export function findByTcode(tree: readonly MenuNode[], input: string): MenuNode | undefined {
  const code = input.trim().replace(/^\/[no]/i, '').toUpperCase()
  if (!code) return undefined
  for (const n of walk(tree)) if (n.tcode === code && n.to) return n
  return undefined
}

/** Leaves whose label or code contains every word of `q`. */
export function searchMenu(tree: readonly MenuNode[], q: string, limit = 12): MenuNode[] {
  const words = q.trim().toLowerCase().replace(/^\/[no]/, '').split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const out: MenuNode[] = []
  for (const n of walk(tree)) {
    if (!n.to) continue
    const hay = `${n.tcode ?? ''} ${n.label}`.toLowerCase()
    if (words.every((w) => hay.includes(w))) out.push(n)
    if (out.length >= limit) break
  }
  return out
}

/**
 * The folders down to the leaf that best matches the location: same path and query first, then same path,
 * then the longest leaf path the location sits under (a record page sits under its list).
 */
export function trail(tree: readonly MenuNode[], pathname: string, search = ''): MenuNode[] {
  if (pathname.startsWith('/menu/')) return chainTo(tree, decodeURIComponent(pathname.slice('/menu/'.length)))
  const leaf = (n: MenuNode) => {
    if (!n.to) return -1
    const [p, q = ''] = n.to.split('?')
    if (p === pathname) return q && search.includes(q) ? 3 : q ? 0 : 2
    return p && p !== '/' && pathname.startsWith(`${p}/`) ? 1 + p.length / 1000 : -1
  }
  let best: { score: number; chain: MenuNode[] } = { score: 0, chain: [] }
  const visit = (nodes: readonly MenuNode[], chain: MenuNode[]) => {
    for (const n of nodes) {
      const next = [...chain, n]
      const score = leaf(n)
      if (score > best.score) best = { score, chain: next }
      if (n.children) visit(n.children, next)
    }
  }
  visit(tree, [])
  return best.chain
}

const MODULE_HOME: Record<string, string> = {
  tms: '/fleet',
  mes: '/mes/cockpit',
  eam: '/eam/reliability',
  occ: '/occ',
  tfm: '/tank-farm',
  dms: '/distribution',
  gtr: '/traceability',
  she: '/she',
  hrs: '/hris',
  fin: '/finance',
}

/** Where a role lands after sign-in: executives on the overview, field roles on their working screen. */
export function homeFor(role: Pick<Role, 'id' | 'name' | 'module' | 'external'>): string {
  if (role.id === 'admin' || /cfo|direksi|business analyst|general manager/i.test(role.name)) return '/dashboard'
  if (/driver/i.test(role.name)) return '/fleet/checkin'
  if (!areasFor(role).includes('backoffice')) return EMPLOYEE_HOME
  // Other portal users land on the list they file into, not the module cockpit.
  if (/contractor/i.test(role.name)) return '/modules/she/permits'
  return MODULE_HOME[role.module] ?? `/modules/${role.module}`
}
