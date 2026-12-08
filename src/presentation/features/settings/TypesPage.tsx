import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowDown, ArrowRight, ArrowUp, ExternalLink, Plus, Search, Trash2 } from 'lucide-react'
import { BASE_TYPES } from '@/domain/catalog'
import { applyToType, customKey, DEFAULT_GROUPS, isModuleOn, type CustomField, type CustomFieldType, type FieldOverride, type PlatformConfig, type TypeOverride } from '@/domain/config'
import type { Field, RecordType, StateTone } from '@/domain/records'
import { moduleLabel } from '@/domain/uiLabels'
import { cn } from '@/lib/cn'
import { recordPath } from '../../records/text'
import { Dot, Tag } from '../../ui/Badge'
import { Button } from '../../ui/Button'
import { buttonStyles } from '../../ui/buttonStyles'
import { Input, Select } from '../../ui/Field'
import { Switch } from '../../ui/Switch'
import { Tabs } from '../../ui/Tabs'
import { useSettings } from './context'
import { Changed, Panel, Setting, TextCell } from './parts'

const TYPE_LABEL: Record<Field['type'], string> = { text: 'Teks', textarea: 'Teks panjang', number: 'Angka', money: 'Nominal', date: 'Tanggal', select: 'Pilihan', ref: 'Referensi', entity: 'Unit usaha', computed: 'Hitungan' }
const CUSTOM_TYPES: ReadonlyArray<{ value: CustomFieldType; label: string }> = [
  { value: 'text', label: 'Teks' },
  { value: 'textarea', label: 'Teks panjang' },
  { value: 'number', label: 'Angka' },
  { value: 'money', label: 'Nominal' },
  { value: 'date', label: 'Tanggal' },
  { value: 'select', label: 'Pilihan' },
]
const TONES: ReadonlyArray<{ value: StateTone; label: string }> = [
  { value: 'neutral', label: 'Abu-abu' },
  { value: 'info', label: 'Biru' },
  { value: 'warning', label: 'Kuning' },
  { value: 'success', label: 'Hijau' },
  { value: 'danger', label: 'Merah' },
  { value: 'accent', label: 'Aksen' },
]
const MODULES = DEFAULT_GROUPS.flatMap(([, , ids]) => ids)

/** Drops empty strings and empty objects, so an override that matches the shipped type disappears from the config. */
function prune<T extends object>(o: T): T | undefined {
  const out = Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(typeof v === 'object' && !Array.isArray(v) && v !== null && !Object.keys(v).length) && !(Array.isArray(v) && !v.length)),
  ) as T
  return Object.keys(out).length ? out : undefined
}

function withType(c: PlatformConfig, key: string, change: (o: TypeOverride) => TypeOverride): PlatformConfig {
  const next = prune(change(c.types[key] ?? {}))
  const types = { ...c.types }
  if (next) types[key] = next
  else delete types[key]
  return { ...c, types }
}

/** Record types: names, numbering, fields (labels, visibility, required, list columns, order, extra fields) and status labels. */
export default function TypesPage() {
  const { draft } = useSettings()
  const [params, setParams] = useSearchParams()
  const [module, setModule] = useState(() => BASE_TYPES.find((t) => t.key === params.get('type'))?.module ?? params.get('module') ?? 'vms')
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = BASE_TYPES.filter((t) => (needle ? `${t.name} ${t.key} ${t.prefix}`.toLowerCase().includes(needle) : t.module === module))
  const selected = BASE_TYPES.find((t) => t.key === params.get('type')) ?? list[0]
  const pick = (key: string) => setParams((p) => ({ ...Object.fromEntries(p), type: key }), { replace: true })

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)] xl:items-start">
      <Panel title="Jenis data" className="xl:sticky xl:top-0">
        <Input icon={<Search className="size-4" />} placeholder="Cari di semua modul" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari jenis data" />
        {!needle && (
          <Select
            aria-label="Modul"
            className="w-full"
            value={module}
            onChange={(e) => setModule(e.target.value)}
            options={MODULES.map((m) => ({ value: m, label: `${moduleLabel(m)}${isModuleOn(m, draft) ? '' : ' (mati)'} · ${BASE_TYPES.filter((t) => t.module === m).length}` }))}
          />
        )}
        <ul className="-mx-2 max-h-[55dvh] space-y-0.5 overflow-y-auto">
          {list.map((t) => {
            const on = t.key === selected?.key
            const touched = Boolean(draft.types[t.key])
            return (
              <li key={t.key}>
                <button type="button" onClick={() => pick(t.key)} aria-current={on || undefined} className={cn('flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm', on ? 'bg-accent-soft font-semibold text-accent-text' : 'hover:bg-raised')}>
                  <span className="min-w-0 flex-1 truncate">{applyToType(t, draft.types[t.key], draft.terms).name}</span>
                  {touched && <Dot tone="accent" />}
                  <span className="font-mono text-[11px] text-muted">{t.prefix}</span>
                </button>
              </li>
            )
          })}
          {!list.length && <li className="px-3 py-2 text-sm text-muted">Tidak ada yang cocok.</li>}
        </ul>
      </Panel>
      {selected ? <TypeEditor key={selected.key} base={selected} /> : null}
    </div>
  )
}

type Tab = 'fields' | 'states' | 'preview'

function TypeEditor({ base }: { base: RecordType }) {
  const { draft, update } = useSettings()
  const [tab, setTab] = useState<Tab>('fields')
  const o = draft.types[base.key] ?? {}
  const type = useMemo(() => applyToType(base, o, draft.terms), [base, o, draft.terms])
  const set = (change: (o: TypeOverride) => TypeOverride) => update((c) => withType(c, base.key, change))
  const termsOnly = applyToType(base, undefined, draft.terms)

  return (
    <div className="min-w-0 space-y-4">
      <Panel
        title={type.name}
        detail={
          <>
            {moduleLabel(base.module)} · {base.area === 'master' ? 'Data utama' : 'Transaksi'} · <span className="font-mono">{base.key}</span>
          </>
        }
        action={
          <>
            {draft.types[base.key] && (
              <Button size="sm" variant="ghost" onClick={() => update((c) => withType(c, base.key, () => ({})))}>
                Kembalikan semua
              </Button>
            )}
            <Link to={recordPath(base)} className={buttonStyles({ size: 'sm' })}>
              Buka data <ExternalLink aria-hidden className="size-3.5" />
            </Link>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Setting label="Nama (daftar dan menu)">
            <TextCell label="Nama jenis data" value={o.name ?? ''} placeholder={termsOnly.name} onChange={(v) => set((x) => ({ ...x, name: v }))} />
          </Setting>
          <Setting label="Nama satuan (tombol Buat ...)">
            <TextCell label="Nama satuan" value={o.singular ?? ''} placeholder={termsOnly.singular} onChange={(v) => set((x) => ({ ...x, singular: v }))} />
          </Setting>
          <Setting label="Prefix nomor" hint={`Nomor berikutnya: ${type.prefix}-0001 · kode transaksi ${type.prefix}01`}>
            <TextCell label="Prefix nomor" mono invalid={Boolean(o.prefix) && !/^[A-Z][A-Z0-9]{1,5}$/.test(o.prefix ?? '')} value={o.prefix ?? ''} placeholder={base.prefix} onChange={(v) => set((x) => ({ ...x, prefix: v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) }))} />
          </Setting>
        </div>
      </Panel>

      <Tabs
        label="Bagian jenis data"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'fields', label: `Field (${type.fields.length})` },
          { value: 'states', label: `Status (${type.workflow.states.length})` },
          { value: 'preview', label: 'Pratinjau' },
        ]}
      />

      {tab === 'fields' && <FieldsEditor base={base} type={type} override={o} set={set} />}
      {tab === 'states' && <StatesEditor base={base} type={type} override={o} set={set} />}
      {tab === 'preview' && <Preview type={type} />}
    </div>
  )
}

interface EditorProps {
  base: RecordType
  type: RecordType
  override: TypeOverride
  set: (change: (o: TypeOverride) => TypeOverride) => void
}

function FieldsEditor({ base, type, override: o, set }: EditorProps) {
  const { draft } = useSettings()
  const termsOnly = applyToType(base, undefined, draft.terms)
  const keys = type.fields.map((f) => f.key)

  const setField = (key: string, patch: FieldOverride) =>
    set((x) => {
      const fo = prune({ ...x.fields?.[key], ...patch })
      const fields = { ...x.fields }
      if (fo) fields[key] = fo
      else delete fields[key]
      return { ...x, fields }
    })
  const setCustom = (key: string, patch: Partial<CustomField>) => set((x) => ({ ...x, custom: (x.custom ?? []).map((c) => (c.key === key ? { ...c, ...patch } : c)) }))
  const move = (i: number, step: -1 | 1) => {
    const next = [...keys]
    const j = i + step
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j]!, next[i]!]
    const shipped = [...base.fields.map((f) => f.key), ...(o.custom ?? []).map((c) => c.key)]
    set((x) => ({ ...x, order: next.join() === shipped.join() ? undefined : next }))
  }

  return (
    <div className="space-y-4">
      <Panel title="Field" detail="Ubah label, sembunyikan field yang tidak dipakai, wajibkan field tambahan, pilih kolom tabel dan urutannya. Field wajib bawaan tidak bisa disembunyikan atau dilonggarkan karena alur dan jurnal membutuhkannya.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="w-16 py-2 font-medium">Urutan</th>
                <th className="px-2 py-2 font-medium">Label</th>
                <th className="px-2 py-2 font-medium">Jenis</th>
                <th className="px-2 py-2 text-center font-medium">Tampil</th>
                <th className="px-2 py-2 text-center font-medium">Wajib</th>
                <th className="px-2 py-2 text-center font-medium">Kolom tabel</th>
                <th className="w-16" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {type.fields.map((f, i) => {
                const shipped = base.fields.find((x) => x.key === f.key)
                const custom = o.custom?.find((c) => c.key === f.key)
                const fo = o.fields?.[f.key] ?? {}
                const lockedRequired = Boolean(shipped?.required)
                return (
                  <tr key={f.key} className={cn(f.hidden && 'opacity-55')}>
                    <td className="py-2">
                      <span className="flex">
                        <Button size="icon-sm" variant="ghost" aria-label={`Naikkan ${f.label}`} disabled={i === 0} onClick={() => move(i, -1)}>
                          <ArrowUp aria-hidden className="size-3.5" />
                        </Button>
                        <Button size="icon-sm" variant="ghost" aria-label={`Turunkan ${f.label}`} disabled={i === keys.length - 1} onClick={() => move(i, 1)}>
                          <ArrowDown aria-hidden className="size-3.5" />
                        </Button>
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      {custom ? (
                        <TextCell label={`Label ${f.key}`} value={custom.label} onChange={(v) => setCustom(f.key, { label: v })} />
                      ) : (
                        <TextCell label={`Label ${f.key}`} value={fo.label ?? ''} placeholder={termsOnly.fields.find((x) => x.key === f.key)?.label} onChange={(v) => setField(f.key, { label: v })} />
                      )}
                      <p className="mt-0.5 px-3 font-mono text-[11px] text-muted">{f.key}</p>
                    </td>
                    <td className="px-2 py-2 text-xs">
                      <span className="flex flex-wrap items-center gap-1">
                        {TYPE_LABEL[f.type]}
                        {f.unit && <span className="text-muted">({f.unit})</span>}
                        {custom && <Tag tone="info">Tambahan</Tag>}
                      </span>
                      {custom?.type === 'select' && (
                        <TextCell className="mt-1" label={`Pilihan ${f.key}`} value={(custom.options ?? []).join(', ')} placeholder="Pisahkan dengan koma" onChange={(v) => setCustom(f.key, { options: v.split(',').map((x) => x.trimStart()) })} />
                      )}
                    </td>
                    <td className="px-2 py-2 text-center">
                      <Switch className="mx-auto" checked={!f.hidden} disabled={lockedRequired || Boolean(custom)} onChange={(v) => setField(f.key, { hidden: v ? undefined : true })} label={`Tampilkan ${f.label}`} />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <Switch
                        className="mx-auto"
                        checked={Boolean(f.required)}
                        disabled={lockedRequired || f.type === 'computed' || Boolean(f.hidden)}
                        onChange={(v) => (custom ? setCustom(f.key, { required: v || undefined }) : setField(f.key, { required: v || undefined }))}
                        label={`Wajibkan ${f.label}`}
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <Switch
                        className="mx-auto"
                        checked={Boolean(f.list)}
                        disabled={Boolean(f.hidden)}
                        onChange={(v) => (custom ? setCustom(f.key, { list: v || undefined }) : setField(f.key, { list: v === Boolean(shipped?.list) ? undefined : v }))}
                        label={`Jadikan ${f.label} kolom tabel`}
                      />
                    </td>
                    <td className="py-2">
                      <span className="flex justify-end">
                        {custom ? (
                          <Button size="icon-sm" variant="ghost" aria-label={`Hapus ${f.label}`} onClick={() => set((x) => ({ ...x, custom: (x.custom ?? []).filter((c) => c.key !== f.key), order: x.order?.filter((k) => k !== f.key) }))}>
                            <Trash2 aria-hidden className="size-4" />
                          </Button>
                        ) : (
                          <Changed on={Object.keys(fo).length > 0} label={f.label} onReset={() => setField(f.key, { label: undefined, hidden: undefined, required: undefined, list: undefined, help: undefined })} />
                        )}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">Tabel daftar menampilkan sampai lima kolom pertama yang dipilih, sesuai urutan di atas.</p>
      </Panel>
      <AddField taken={keys} onAdd={(field) => set((x) => ({ ...x, custom: [...(x.custom ?? []), field] }))} />
    </div>
  )
}

function AddField({ taken, onAdd }: { taken: readonly string[]; onAdd: (field: CustomField) => void }) {
  const [label, setLabel] = useState('')
  const [type, setType] = useState<CustomFieldType>('text')
  const [options, setOptions] = useState('')
  const [unit, setUnit] = useState('')
  const [required, setRequired] = useState(false)
  const [list, setList] = useState(false)
  const choices = options.split(',').map((x) => x.trim()).filter(Boolean)
  const ready = label.trim() && (type !== 'select' || choices.length > 0)

  function add() {
    if (!ready) return
    onAdd({ key: customKey(label, taken), label: label.trim(), type, required: required || undefined, list: list || undefined, options: type === 'select' ? choices : undefined, unit: type === 'number' && unit.trim() ? unit.trim() : undefined })
    setLabel('')
    setOptions('')
    setUnit('')
    setRequired(false)
    setList(false)
  }

  return (
    <Panel title="Tambah field" detail="Field tambahan tampil di formulir, halaman rincian, impor CSV dan ekspor, sama seperti field bawaan.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Setting label="Nama field" htmlFor="new-field-label" className="lg:col-span-2">
          <Input id="new-field-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Contoh: Nomor kontrak pelanggan" onKeyDown={(e) => e.key === 'Enter' && add()} />
        </Setting>
        <Setting label="Jenis" htmlFor="new-field-type">
          <Select id="new-field-type" className="w-full" value={type} onChange={(e) => setType(e.target.value as CustomFieldType)} options={CUSTOM_TYPES} />
        </Setting>
        {type === 'select' ? (
          <Setting label="Pilihan (pisahkan dengan koma)" htmlFor="new-field-options">
            <Input id="new-field-options" value={options} onChange={(e) => setOptions(e.target.value)} placeholder="Rendah, Sedang, Tinggi" />
          </Setting>
        ) : type === 'number' ? (
          <Setting label="Satuan" htmlFor="new-field-unit">
            <Input id="new-field-unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, jam, %" />
          </Setting>
        ) : (
          <div />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={required} onChange={setRequired} label="Wajib diisi" /> Wajib diisi
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={list} onChange={setList} label="Kolom tabel" /> Kolom tabel
        </label>
        <Button variant="solid" className="ml-auto" disabled={!ready} onClick={add}>
          <Plus aria-hidden className="size-4" /> Tambah field
        </Button>
      </div>
      {label.trim() && <p className="text-xs text-muted">Kunci data: <span className="font-mono">{customKey(label, taken)}</span></p>}
    </Panel>
  )
}

function StatesEditor({ base, type, override: o, set }: EditorProps) {
  const { draft } = useSettings()
  const termsOnly = applyToType(base, undefined, draft.terms)
  const setState = (id: string, patch: { label?: string; tone?: StateTone }) =>
    set((x) => {
      const so = prune({ ...x.states?.[id], ...patch })
      const states = { ...x.states }
      if (so) states[id] = so
      else delete states[id]
      return { ...x, states }
    })
  const label = (id: string) => type.workflow.states.find((s) => s.id === id)?.label ?? id

  return (
    <div className="space-y-4">
      <Panel title="Status" detail="Nama dan warna setiap status di daftar, papan dan grafik. Urutan langkah dan siapa yang boleh menyetujui diatur di Matriks persetujuan.">
        <ul className="divide-y divide-line">
          {type.workflow.states.map((s) => {
            const so = o.states?.[s.id] ?? {}
            const shipped = base.workflow.states.find((x) => x.id === s.id)!
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <Dot tone={s.tone} className="size-3" />
                <TextCell label={`Nama status ${s.id}`} value={so.label ?? ''} placeholder={termsOnly.workflow.states.find((x) => x.id === s.id)?.label} onChange={(v) => setState(s.id, { label: v })} className="min-w-40 flex-1" />
                <span className="w-24 font-mono text-[11px] text-muted">{s.id}</span>
                <Select compact aria-label={`Warna ${s.id}`} value={s.tone} options={TONES} onChange={(e) => setState(s.id, { tone: e.target.value === shipped.tone ? undefined : (e.target.value as StateTone) })} className="w-32" />
                {s.id === type.workflow.initial && <Tag tone="neutral">Awal</Tag>}
                <Changed on={Object.keys(so).length > 0} label={s.label} onReset={() => setState(s.id, { label: undefined, tone: undefined })} />
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel title="Langkah alur" detail="Tombol yang muncul di setiap status. Langkah berlabel Persetujuan mengikuti jenjang di matriks persetujuan.">
        <ul className="flex flex-wrap gap-2 text-xs">
          {type.workflow.transitions.map((t) => (
            <li key={`${t.from}-${t.to}-${t.label}`} className="inline-flex items-center gap-1.5 rounded-full bg-raised px-3 py-1.5">
              <span className="text-muted">{label(t.from)}</span>
              <ArrowRight aria-hidden className="size-3 text-subtle" />
              <span className="font-medium">{label(t.to)}</span>
              <span className="text-subtle">· {t.label}</span>
              {t.needs === 'approve' && <Tag tone="accent">Persetujuan</Tag>}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

/** The create form and the list columns as they will look, from the draft. */
function Preview({ type }: { type: RecordType }) {
  const visible = type.fields.filter((f) => !f.hidden)
  const columns = type.fields.filter((f) => f.list).slice(0, 5)
  return (
    <div className="space-y-4">
      <Panel title={`Buat ${type.singular.toLowerCase()}`} detail="Formulir pembuatan, hanya tampilan.">
        <div className="grid gap-4 sm:grid-cols-2">
          {visible.map((f) => (
            <div key={f.key} className={cn('min-w-0', (f.type === 'textarea' || f.key === type.titleField) && 'sm:col-span-2')}>
              <p className="mb-1.5 text-xs font-medium text-muted">
                {f.label}
                {f.required && <span className="text-accent-text"> *</span>}
                {f.custom && <span className="ml-1 text-info-text">· tambahan</span>}
              </p>
              <div className={cn('flex items-center rounded-full border border-line-strong bg-raised px-4 text-sm text-subtle', f.type === 'textarea' ? 'h-20 rounded-panel' : 'h-11')}>
                {f.type === 'computed' ? 'dihitung otomatis' : f.type === 'select' || f.type === 'ref' || f.type === 'entity' ? `Pilih ${f.label.toLowerCase()}` : f.type === 'date' ? 'hh/bb/tttt' : f.unit ?? ''}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Kolom tabel daftar">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 pr-3 font-medium">Nomor</th>
                {columns.map((f) => (
                  <th key={f.key} className="px-3 py-2 font-medium">
                    {f.label}
                  </th>
                ))}
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <td className="py-2.5 pr-3 font-mono text-xs">{type.prefix}-0001</td>
                {columns.map((f) => (
                  <td key={f.key} className="px-3 py-2.5 text-muted">
                    ·
                  </td>
                ))}
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    <Dot tone={type.workflow.states[0]?.tone ?? 'neutral'} /> {type.workflow.states[0]?.label}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
