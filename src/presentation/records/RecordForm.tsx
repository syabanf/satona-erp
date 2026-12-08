import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, ArrowRight } from 'lucide-react'
import { typeOf } from '@/domain/catalog'
import { ValidationError } from '@/domain/errors'
import { computeValues, display, validate, type Field, type RecordType, type Values } from '@/domain/records'
import { cn } from '@/lib/cn'
import { currencySymbol, money } from '@/lib/format'
import { Button } from '../ui/Button'
import { areaClass, Input, Select } from '../ui/Field'
import { FormFooter } from '../ui/FormFooter'
import { useToast } from '../ui/useToast'
import { ENTITY_NAME, inSentence, recordPath, refTitle, type AllRecords } from './text'

interface RecordFormProps {
  type: RecordType
  initial?: Values
  all?: AllRecords
  submitLabel: string
  onSubmit: (values: Values) => Promise<unknown>
  onCancel: () => void
}

const filled = (v: Values[string]) => v !== undefined && v !== ''
const inputType = (f: Field) => (f.type === 'number' || f.type === 'money' ? 'number' : f.type === 'date' ? 'date' : 'text')
const fieldId = (f: Field) => `field-${f.key}`

/**
 * One form for every record type, in three groups: what the record needs, the optional details, and the values the
 * platform works out. The form checks itself before saving, lists what is missing at the top, and keeps a sticky
 * footer with how many required fields are filled. A reference with nothing to pick links to the screen that creates it.
 */
export function RecordForm({ type, initial = {}, all, submitLabel, onSubmit, onCancel }: RecordFormProps) {
  const toast = useToast()
  const top = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<Values>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const preview = computeValues(type, values)

  const shown = type.fields.filter((f) => !f.hidden)
  const required = shown.filter((f) => f.required && f.type !== 'computed')
  const optional = shown.filter((f) => !f.required && f.type !== 'computed')
  const computed = shown.filter((f) => f.type === 'computed')

  const set = (key: string, value: string) => {
    setValues((v) => ({ ...v, [key]: value }))
    if (errors[key])
      setErrors((current) => {
        const next = { ...current }
        delete next[key]
        return next
      })
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found)
    top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const first = shown.find((f) => found[f.key])
    if (first) document.getElementById(fieldId(first))?.focus({ preventScroll: true })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = validate(type, values)
    if (Object.keys(found).length) return showErrors(found)
    setBusy(true)
    try {
      await onSubmit(values)
    } catch (err) {
      if (err instanceof ValidationError) showErrors(err.fields)
      toast({ tone: 'danger', title: 'Belum tersimpan', description: err instanceof Error ? err.message : String(err) })
    } finally {
      setBusy(false)
    }
  }

  const problems = shown.filter((f) => errors[f.key])
  const control = (f: Field) => <Control field={f} type={type} value={values[f.key]} error={errors[f.key]} all={all} onChange={(v) => set(f.key, v)} onLeave={onCancel} />

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div ref={top} className="scroll-mt-4">
        {problems.length > 0 && (
          <div role="alert" className="flex gap-3 rounded-panel bg-danger-soft p-4 text-sm text-danger">
            <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">{problems.length} isian perlu diperbaiki</p>
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {problems.map((f) => (
                  <li key={f.key}>
                    <button type="button" className="cursor-pointer underline underline-offset-2" onClick={() => document.getElementById(fieldId(f))?.focus()}>
                      {f.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {required.length > 0 && (
        <Group title="Informasi utama" note="Wajib diisi">
          {required.map(control)}
        </Group>
      )}
      {optional.length > 0 && (
        <Group title="Rincian lain" note="Opsional">
          {optional.map(control)}
        </Group>
      )}
      {computed.length > 0 && (
        <Group title="Dihitung otomatis" note="Terisi dari isian di atas">
          {computed.map((f) => (
            <div key={f.key} className="rounded-panel bg-raised px-4 py-3">
              <p className="text-xs text-muted">{f.label}</p>
              <p className="mt-0.5 text-lg font-semibold tabular">{display(f, preview[f.key])}</p>
            </div>
          ))}
        </Group>
      )}

      <FormFooter variant="inset" noun="isian wajib terisi" checks={required.map((f) => ({ label: f.label, done: filled(values[f.key]) }))} className="-bottom-5 -mx-5 px-5 pb-5">
        <Button variant="ghost" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" variant="accent" loading={busy}>
          {submitLabel}
        </Button>
      </FormFooter>
    </form>
  )
}

function Group({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 flex w-full items-baseline gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted">{note}</span>
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

interface ControlProps {
  field: Field
  type: RecordType
  value: Values[string]
  error?: string
  all?: AllRecords
  onChange: (value: string) => void
  /** Called when the user follows a link out of the form, so a drawer can close. */
  onLeave: () => void
}

function Control({ field: f, type, value: raw, error, all, onChange, onLeave }: ControlProps) {
  const id = fieldId(f)
  const value = raw === undefined ? '' : String(raw)
  const wide = f.type === 'textarea' || f.key === type.titleField
  const invalid = Boolean(error)
  let control: ReactNode
  let hint: ReactNode = f.help

  if (f.type === 'textarea') {
    control = (
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        className={areaClass}
      />
    )
  } else if (f.type === 'select' || f.type === 'entity' || f.type === 'ref') {
    const target = f.type === 'ref' && f.ref ? typeOf(f.ref) : undefined
    const options =
      f.type === 'ref'
        ? (all?.[f.ref ?? ''] ?? []).map((r) => ({ value: r.id, label: refTitle(f.ref ?? '', r.id, all) }))
        : (f.options ?? []).map((o) => ({ value: o, label: f.type === 'entity' ? (ENTITY_NAME[o] ?? o) : o }))
    control = <Select id={id} className="w-full [&_select]:h-12" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid} options={[{ value: '', label: `Pilih ${f.label.toLowerCase()}` }, ...options]} />
    // A reference with nothing to pick yet sends the user to create one first.
    if (target && all && !options.length)
      hint = (
        <Link to={`${recordPath(target)}/new`} onClick={onLeave} className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline">
          Belum ada {inSentence(target.singular)}. Buat dulu <ArrowRight aria-hidden className="size-3" />
        </Link>
      )
  } else {
    const isMoney = f.type === 'money' || f.unit === 'Rp'
    control = (
      <Input
        id={id}
        type={inputType(f)}
        inputMode={inputType(f) === 'number' ? 'decimal' : undefined}
        step="any"
        value={value}
        placeholder={isMoney ? '0' : undefined}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        className="h-12"
        icon={isMoney ? <span className="text-xs font-semibold">{currencySymbol()}</span> : undefined}
        trailing={f.unit && !isMoney ? <span className="pr-3 text-xs text-muted">{f.unit}</span> : undefined}
      />
    )
    // Large amounts are easy to mistype; the formatted value confirms the number of zeros.
    if (isMoney && value && Number.isFinite(Number(value))) hint = <span className="tabular">{money(Number(value))}</span>
  }

  return (
    <div className={cn('min-w-0', wide && 'sm:col-span-2')}>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-xs font-medium text-body">
        {f.label}
        {f.required && (
          <span aria-hidden className="text-accent-text">
            *
          </span>
        )}
        {f.custom && <span className="ml-1 rounded-full bg-info-soft px-1.5 text-[10px] text-info-text">tambahan</span>}
      </label>
      {control}
      {error ? (
        <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-danger">
          <AlertCircle aria-hidden className="size-3.5" />
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>
      )}
    </div>
  )
}
