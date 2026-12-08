/**
 * Platform configuration: what an implementer changes so one product fits a different company without code.
 * Organisation and brand, business units, modules and their menu groups, record types (labels, fields, numbering,
 * statuses), terminology and money format. Pure functions here; storage lives in infrastructure.
 */
import type { Field, FieldType, RecordType, StateTone } from './records'

export type IndustryId = 'process' | 'discrete' | 'distribution' | 'logistics' | 'services' | 'custom'

export interface FieldOverride {
  label?: string
  hidden?: boolean
  required?: boolean
  list?: boolean
  help?: string
}

export type CustomFieldType = Extract<FieldType, 'text' | 'textarea' | 'number' | 'money' | 'date' | 'select'>

export interface CustomField {
  key: string
  label: string
  type: CustomFieldType
  required?: boolean
  list?: boolean
  options?: readonly string[]
  unit?: string
  help?: string
}

export interface TypeOverride {
  name?: string
  singular?: string
  prefix?: string
  fields?: Readonly<Record<string, FieldOverride>>
  /** Field keys in display order; keys left out keep their place after these. */
  order?: readonly string[]
  custom?: readonly CustomField[]
  states?: Readonly<Record<string, { label?: string; tone?: StateTone }>>
}

export interface Term {
  from: string
  to: string
}

export interface ConfigChange {
  at: string
  by: string
  summary: readonly string[]
}

export interface PlatformConfig {
  org: { company: string; product: string; tagline: string; accent: string; industry: IndustryId }
  units: Readonly<Record<string, { name?: string; short?: string; sector?: string }>>
  modules: Readonly<Record<string, { enabled?: boolean; name?: string; group?: string }>>
  groups: Readonly<Record<string, string>>
  types: Readonly<Record<string, TypeOverride>>
  terms: readonly Term[]
  regional: { locale: string; currency: string }
  history: readonly ConfigChange[]
}

/** Modules the platform cannot run without: master data and system administration hold users, roles and the matrix. */
export const CORE_MODULES: readonly string[] = ['mdm', 'sys']

/** The menu's function groups and the modules each holds by default. */
export const DEFAULT_GROUPS: ReadonlyArray<[id: string, label: string, modules: readonly string[]]> = [
  ['production', 'Produksi', ['mes', 'mrp', 'bpf', 'qc', 'cfp', 'gtr']],
  ['maintenance', 'Perawatan dan perangkat', ['eam', 'dvm', 'occ']],
  ['supply', 'Rantai pasok', ['vms', 'inv', 'wms', 'tms', 'fbl', 'haz', 'dms', 'tfm']],
  ['finance', 'Keuangan', ['fin', 'epm', 'bi']],
  ['people', 'SDM dan K3', ['hrs', 'she', 'ehs', 'gas']],
  ['governance', 'Tata kelola dan sistem', ['mdm', 'grc', 'sys']],
]

/** A module that feeds another: turning the first on without the second leaves its postings nowhere to go. */
export const MODULE_NEEDS: Readonly<Record<string, readonly string[]>> = {
  vms: ['inv', 'fin'],
  wms: ['inv'],
  dms: ['inv', 'fin'],
  fbl: ['tms', 'fin'],
  haz: ['tms'],
  bpf: ['mrp', 'inv'],
  mrp: ['inv'],
  mes: ['mrp'],
  qc: ['inv'],
  gtr: ['inv'],
  cfp: ['inv'],
  tfm: ['inv'],
  eam: ['inv'],
  epm: ['fin'],
  hrs: ['fin'],
  ehs: ['she'],
}

export const DEFAULT_CONFIG: PlatformConfig = {
  org: { company: 'Grup Industri Nusantara', product: 'Red Manufacturing', tagline: 'Produksi, perawatan, rantai pasok, keuangan dan SDM dalam satu platform.', accent: '#ed1c24', industry: 'process' },
  units: {},
  modules: {},
  groups: {},
  types: {},
  terms: [],
  regional: { locale: 'id-ID', currency: 'IDR' },
  history: [],
}

export interface Industry {
  id: IndustryId
  label: string
  detail: string
  examples: string
  /** Modules switched on; every other one goes off. Empty means keep the current choice. */
  modules: readonly string[]
  terms: readonly Term[]
  product: string
}

const ALL = DEFAULT_GROUPS.flatMap(([, , ids]) => ids)

export const INDUSTRIES: readonly Industry[] = [
  { id: 'process', label: 'Manufaktur proses', detail: 'Bahan diolah dalam batch atau aliran kontinu, dengan lot, mutu lab dan tangki.', examples: 'Pupuk, kimia, makanan, farmasi, semen', modules: ALL, terms: [], product: 'Red Manufacturing' },
  {
    id: 'discrete',
    label: 'Manufaktur diskrit',
    detail: 'Produk dirakit dari komponen per unit, dengan BOM bertingkat dan work order.',
    examples: 'Otomotif, elektronik, mebel, mesin',
    modules: ['mes', 'mrp', 'qc', 'gtr', 'eam', 'dvm', 'vms', 'inv', 'wms', 'dms', 'fin', 'epm', 'bi', 'hrs', 'she', 'gas', 'mdm', 'grc', 'sys'],
    terms: [{ from: 'Batch', to: 'Lot produksi' }],
    product: 'Red Manufacturing',
  },
  {
    id: 'distribution',
    label: 'Distribusi dan grosir',
    detail: 'Beli, simpan, jual dan kirim barang jadi lewat gudang dan cabang.',
    examples: 'FMCG, bahan bangunan, alat kesehatan',
    modules: ['vms', 'inv', 'wms', 'tms', 'dms', 'fin', 'epm', 'bi', 'hrs', 'she', 'gas', 'mdm', 'grc', 'sys'],
    terms: [{ from: 'Pabrik', to: 'Cabang' }],
    product: 'Red Distribution',
  },
  {
    id: 'logistics',
    label: 'Logistik dan transportasi',
    detail: 'Armada, perjalanan, tagihan pengiriman dan depo, dengan telemetri kendaraan.',
    examples: 'Trucking, kurir, freight forwarder',
    modules: ['tms', 'fbl', 'haz', 'wms', 'inv', 'eam', 'dvm', 'occ', 'fin', 'bi', 'hrs', 'she', 'gas', 'mdm', 'grc', 'sys'],
    terms: [{ from: 'Pabrik', to: 'Depo' }],
    product: 'Red Logistics',
  },
  {
    id: 'services',
    label: 'Jasa dan proyek',
    detail: 'Pengadaan, keuangan dan SDM tanpa lantai produksi.',
    examples: 'Konsultan, kontraktor, layanan facility',
    modules: ['vms', 'inv', 'fin', 'epm', 'bi', 'hrs', 'gas', 'she', 'mdm', 'grc', 'sys'],
    terms: [{ from: 'Pelanggan', to: 'Klien' }],
    product: 'Red Business',
  },
  { id: 'custom', label: 'Kustom', detail: 'Pilih sendiri modul dan istilahnya.', examples: 'Gabungan beberapa bidang', modules: [], terms: [], product: '' },
]

export const CURRENCIES: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'IDR', label: 'Rupiah (IDR)' },
  { code: 'USD', label: 'Dolar AS (USD)' },
  { code: 'SGD', label: 'Dolar Singapura (SGD)' },
  { code: 'MYR', label: 'Ringgit (MYR)' },
  { code: 'EUR', label: 'Euro (EUR)' },
]

export const LOCALES: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'id-ID', label: 'Indonesia (1.234.567,89)' },
  { code: 'en-US', label: 'Inggris AS (1,234,567.89)' },
  { code: 'en-GB', label: 'Inggris UK (1,234,567.89)' },
  { code: 'de-DE', label: 'Eropa (1.234.567,89)' },
]

// ——— Reading a stored config ———

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const obj = <T>(v: unknown, fallback: T): T => (isObject(v) ? (v as T) : fallback)

/** A stored or imported config with every section present; unknown shapes fall back to the defaults. */
export function normalizeConfig(raw: unknown): PlatformConfig {
  const r = obj<Partial<PlatformConfig>>(raw, {})
  return {
    org: { ...DEFAULT_CONFIG.org, ...obj(r.org, {}) },
    units: obj(r.units, {}),
    modules: obj(r.modules, {}),
    groups: obj(r.groups, {}),
    types: obj(r.types, {}),
    terms: Array.isArray(r.terms) ? r.terms.filter((t): t is Term => isObject(t) && typeof t.from === 'string' && typeof t.to === 'string') : [],
    regional: { ...DEFAULT_CONFIG.regional, ...obj(r.regional, {}) },
    history: Array.isArray(r.history) ? r.history.slice(0, 20) : [],
  }
}

// ——— The config in force ———

let active: PlatformConfig = DEFAULT_CONFIG

/** Set once at start-up by the composition root; screens read it through the helpers below. */
export function activateConfig(config: PlatformConfig) {
  active = config
}
export const activeConfig = () => active

// ——— Terminology ———

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Swaps whole words, keeping a leading capital: "Pabrik Pupuk" and "pabrik" both follow "Pabrik → Cabang". */
export function applyTerms(text: string, terms: readonly Term[] = active.terms): string {
  let out = text
  for (const { from, to } of terms) {
    if (!from.trim() || !to.trim()) continue
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escape(from.trim())}(?![\\p{L}\\p{N}])`, 'giu'), (hit) => {
      const target = to.trim()
      return hit[0] === hit[0]!.toUpperCase() ? target[0]!.toUpperCase() + target.slice(1) : target[0]!.toLowerCase() + target.slice(1)
    })
  }
  return out
}

/** How many labels a term would change, for the terminology editor. */
export const termHits = (from: string, labels: readonly string[]) => (from.trim() ? labels.filter((l) => applyTerms(l, [{ from, to: '\u0000' }]) !== l).length : 0)

// ——— Modules, groups and units ———

export const isModuleOn = (id: string, config: PlatformConfig = active) => CORE_MODULES.includes(id) || config.modules[id]?.enabled !== false

/** The menu groups with their labels and modules after the config's renames and moves. */
export function menuGroups(config: PlatformConfig = active): Array<[id: string, label: string, modules: string[]]> {
  const home = new Map(DEFAULT_GROUPS.flatMap(([gid, , ids]) => ids.map((m) => [m, gid] as const)))
  for (const [m, o] of Object.entries(config.modules)) if (o.group) home.set(m, o.group)
  return DEFAULT_GROUPS.map(([gid, label]) => [gid, applyTerms(config.groups[gid] || label, config.terms), [...home].filter(([, g]) => g === gid).map(([m]) => m)])
}

/** A business unit's configured name, short name or sector, else the shipped one. */
export const unitText = (id: string, key: 'name' | 'short' | 'sector', fallback: string, config: PlatformConfig = active) => config.units[id]?.[key]?.trim() || (key === 'short' && config.units[id]?.name?.trim()) || fallback

/** Modules that the given one feeds into but that are switched off. */
export const missingNeeds = (id: string, config: PlatformConfig = active) => (MODULE_NEEDS[id] ?? []).filter((n) => !isModuleOn(n, config))

export function applyIndustry(config: PlatformConfig, id: IndustryId): PlatformConfig {
  const industry = INDUSTRIES.find((i) => i.id === id)
  if (!industry) return config
  const modules = industry.modules.length ? Object.fromEntries(ALL.map((m) => [m, { ...config.modules[m], enabled: industry.modules.includes(m) }])) : config.modules
  return { ...config, org: { ...config.org, industry: id, product: industry.product || config.org.product }, modules, terms: industry.modules.length ? industry.terms : config.terms }
}

// ——— Record types ———

const tidy = (s: string | undefined) => (s?.trim() ? s.trim() : undefined)

function customToField(c: CustomField): Field {
  return { key: c.key, label: c.label, type: c.type, required: c.required, list: c.list, options: c.type === 'select' ? c.options?.map((x) => x.trim()).filter(Boolean) : undefined, unit: c.unit, custom: true, help: c.help }
}

/** One record type after terminology and its own overrides; explicit labels win over terms. */
export function applyToType(type: RecordType, override: TypeOverride | undefined, terms: readonly Term[] = []): RecordType {
  const o = override ?? {}
  const base = [...type.fields, ...(o.custom ?? []).map(customToField)]
  const rank = new Map((o.order ?? []).map((k, i) => [k, i]))
  const fields = base
    .map((f, i) => ({ f, i }))
    .sort((a, b) => (rank.get(a.f.key) ?? rank.size + a.i) - (rank.get(b.f.key) ?? rank.size + b.i))
    .map(({ f }) => {
      const fo = o.fields?.[f.key] ?? {}
      const hidden = Boolean(fo.hidden) && !f.required
      return {
        ...f,
        label: tidy(fo.label) ?? applyTerms(f.label, terms),
        required: f.custom ? f.required : f.required || Boolean(fo.required),
        list: hidden ? false : (fo.list ?? f.list),
        hidden: hidden || undefined,
        help: tidy(fo.help) ?? f.help,
      }
    })
  return {
    ...type,
    name: tidy(o.name) ?? applyTerms(type.name, terms),
    singular: tidy(o.singular) ?? applyTerms(type.singular, terms),
    prefix: tidy(o.prefix)?.toUpperCase() ?? type.prefix,
    fields,
    workflow: {
      ...type.workflow,
      states: type.workflow.states.map((s) => ({ ...s, label: tidy(o.states?.[s.id]?.label) ?? applyTerms(s.label, terms), tone: o.states?.[s.id]?.tone ?? s.tone })),
    },
  }
}

export const applyToTypes = (types: readonly RecordType[], config: PlatformConfig) => types.map((t) => applyToType(t, config.types[t.key], config.terms))

/** A field key for a new custom field: x_ plus the label in snake case, unique within the type. */
export function customKey(label: string, taken: readonly string[]): string {
  const stem = `x_${label.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field'}`
  let key = stem
  for (let n = 2; taken.includes(key); n++) key = `${stem}_${n}`
  return key
}

// ——— Checking a draft ———

export interface ConfigProblem {
  section: 'org' | 'modules' | 'types' | 'terms' | 'regional'
  message: string
}

const HEX = /^#[0-9a-f]{6}$/i
const PREFIX = /^[A-Z][A-Z0-9]{1,5}$/

/** What blocks applying a draft. `types` is the base catalog, for prefix clashes and required fields. */
export function configProblems(config: PlatformConfig, types: readonly RecordType[]): ConfigProblem[] {
  const out: ConfigProblem[] = []
  if (!config.org.company.trim()) out.push({ section: 'org', message: 'Nama perusahaan wajib diisi.' })
  if (!config.org.product.trim()) out.push({ section: 'org', message: 'Nama produk wajib diisi.' })
  if (!HEX.test(config.org.accent)) out.push({ section: 'org', message: 'Warna aksen harus berupa kode hex seperti #ED1C24.' })

  const prefixes = new Map<string, string>()
  for (const t of types) {
    const o = config.types[t.key]
    const prefix = (tidy(o?.prefix) ?? t.prefix).toUpperCase()
    if (o?.prefix !== undefined && !PREFIX.test(prefix)) out.push({ section: 'types', message: `${t.name}: prefix "${prefix}" harus 2 sampai 6 huruf atau angka, diawali huruf.` })
    const clash = prefixes.get(prefix)
    if (clash && o?.prefix !== undefined) out.push({ section: 'types', message: `${t.name}: prefix ${prefix} sudah dipakai ${clash}.` })
    prefixes.set(prefix, t.name)
    const keys = new Set(t.fields.map((f) => f.key))
    for (const c of o?.custom ?? []) {
      if (!c.label.trim()) out.push({ section: 'types', message: `${t.name}: field tambahan tanpa nama.` })
      if (keys.has(c.key)) out.push({ section: 'types', message: `${t.name}: kunci ${c.key} dipakai dua kali.` })
      keys.add(c.key)
      if (c.type === 'select' && !(c.options ?? []).filter((x) => x.trim()).length) out.push({ section: 'types', message: `${t.name}: pilihan "${c.label}" belum punya isi.` })
    }
  }
  config.terms.forEach((term, i) => {
    if (!term.from.trim() || !term.to.trim()) out.push({ section: 'terms', message: `Istilah baris ${i + 1} belum lengkap.` })
  })
  return out
}

// ——— Describing a change ———

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {})

/** One line per change between two configs, in the words the review panel shows. */
export function describeChanges(from: PlatformConfig, to: PlatformConfig, name: (kind: 'module' | 'type' | 'unit' | 'group', id: string) => string): string[] {
  const out: string[] = []
  const ORG: Record<keyof PlatformConfig['org'], string> = { company: 'Nama perusahaan', product: 'Nama produk', tagline: 'Tagline', accent: 'Warna aksen', industry: 'Industri' }
  for (const k of Object.keys(ORG) as Array<keyof typeof ORG>) {
    if (from.org[k] !== to.org[k]) out.push(`${ORG[k]}: ${k === 'industry' ? (INDUSTRIES.find((i) => i.id === to.org[k])?.label ?? to.org[k]) : to.org[k]}`)
  }
  for (const id of new Set([...Object.keys(from.units), ...Object.keys(to.units)])) if (!same(from.units[id], to.units[id])) out.push(`Unit ${name('unit', id)} diubah`)
  const ids = new Set([...Object.keys(from.modules), ...Object.keys(to.modules)])
  const on = [...ids].filter((m) => !isModuleOn(m, from) && isModuleOn(m, to))
  const off = [...ids].filter((m) => isModuleOn(m, from) && !isModuleOn(m, to))
  if (on.length) out.push(`Modul dinyalakan: ${on.map((m) => name('module', m)).join(', ')}`)
  if (off.length) out.push(`Modul dimatikan: ${off.map((m) => name('module', m)).join(', ')}`)
  for (const m of ids) {
    if ((from.modules[m]?.name ?? '') !== (to.modules[m]?.name ?? '')) out.push(`Nama modul ${name('module', m)} diubah`)
    if ((from.modules[m]?.group ?? '') !== (to.modules[m]?.group ?? '')) out.push(`Modul ${name('module', m)} pindah ke ${name('group', to.modules[m]?.group ?? '')}`)
  }
  for (const g of new Set([...Object.keys(from.groups), ...Object.keys(to.groups)])) if ((from.groups[g] ?? '') !== (to.groups[g] ?? '')) out.push(`Grup menu ${name('group', g)} diganti nama`)
  for (const t of new Set([...Object.keys(from.types), ...Object.keys(to.types)])) {
    const a = from.types[t] ?? {}
    const b = to.types[t] ?? {}
    if (same(a, b)) continue
    const parts: string[] = []
    if ((a.name ?? '') !== (b.name ?? '') || (a.singular ?? '') !== (b.singular ?? '')) parts.push('nama')
    if ((a.prefix ?? '') !== (b.prefix ?? '')) parts.push(`prefix ${b.prefix || 'bawaan'}`)
    const fieldKeys = new Set([...Object.keys(a.fields ?? {}), ...Object.keys(b.fields ?? {})])
    const changedFields = [...fieldKeys].filter((k) => !same(a.fields?.[k], b.fields?.[k])).length
    if (changedFields) parts.push(`${changedFields} field diubah`)
    const added = (b.custom ?? []).filter((c) => !(a.custom ?? []).some((x) => x.key === c.key)).length
    const removed = (a.custom ?? []).filter((c) => !(b.custom ?? []).some((x) => x.key === c.key)).length
    if (added) parts.push(`${added} field baru`)
    if (removed) parts.push(`${removed} field dihapus`)
    if ((a.custom ?? []).length === (b.custom ?? []).length && !added && !same(a.custom, b.custom)) parts.push('field tambahan diubah')
    if (!same(a.order, b.order)) parts.push('urutan field')
    if (!same(a.states, b.states)) parts.push('status')
    out.push(`${name('type', t)}: ${parts.join(', ') || 'diubah'}`)
  }
  if (!same(from.terms, to.terms)) out.push(`Istilah: ${to.terms.length ? to.terms.map((x) => `${x.from} → ${x.to}`).join(', ') : 'semua dihapus'}`)
  if (from.regional.currency !== to.regional.currency) out.push(`Mata uang: ${to.regional.currency}`)
  if (from.regional.locale !== to.regional.locale) out.push(`Format angka: ${to.regional.locale}`)
  return out
}
