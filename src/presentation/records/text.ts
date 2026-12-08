import { typeOf } from '@/domain/catalog'
import { applyTerms, unitText } from '@/domain/config'
import { display, monthBounds, type ErpRecord, type Field, type RecordType, type StateTone, type Value } from '@/domain/records'

export type AllRecords = Readonly<Record<string, readonly ErpRecord[]>>

/** Unit names as shipped, before configuration. */
export const UNIT_NAMES: Readonly<Record<string, string>> = { holding: 'Kantor Pusat', logistics: 'Unit Logistik', fertiliser: 'Pabrik Pupuk', chemicals: 'Pabrik Kimia' }

/** Business unit names by id, read through the platform configuration each time so a renamed unit shows everywhere. */
export const ENTITY_NAME: Readonly<Record<string, string>> = Object.defineProperties(
  {},
  Object.fromEntries(Object.entries(UNIT_NAMES).map(([id, name]) => [id, { enumerable: true, get: () => unitText(id, 'name', applyTerms(name)) }])),
)

export const TONE_COLOR: Record<StateTone, string> = {
  neutral: 'var(--color-series-other)',
  info: 'var(--color-info)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  danger: 'var(--color-danger)',
  accent: 'var(--color-accent)',
}

/** A type name inside a sentence: lower case, except acronyms such as PO or GRN. */
export const inSentence = (name: string) => name.replace(/[^\s]+/g, (w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase()))

/** `/modules/tms/trips`, or the record under it. */
export const recordPath = (type: Pick<RecordType, 'key' | 'module'>, id?: string) =>
  `/modules/${type.module}/${type.key.split('.')[1]}${id ? `/${encodeURIComponent(id)}` : ''}`

export function recordTitle(type: RecordType, record: ErpRecord, all?: AllRecords): string {
  const field = type.fields.find((f) => f.key === type.titleField)
  const value = record.values[type.titleField]
  return field ? fieldText(field, value, all) : String(value ?? record.id)
}

export function refTitle(typeKey: string, id: string, all?: AllRecords): string {
  const type = typeOf(typeKey)
  const record = all?.[typeKey]?.find((r) => r.id === id)
  if (!type || !record) return id
  const title = recordTitle(type, record, all)
  return title === id ? id : `${title} · ${id}`
}

/** Display text for any field, resolving refs and entities. */
export function fieldText(field: Field, value: Value | undefined, all?: AllRecords): string {
  if (field.type === 'ref' && field.ref && value) {
    const type = typeOf(field.ref)
    const record = all?.[field.ref]?.find((r) => r.id === value)
    return type && record ? recordTitle(type, record, all) : String(value)
  }
  if (field.type === 'entity' && value) return ENTITY_NAME[String(value)] ?? String(value)
  return display(field, value)
}


/** Query string that narrows a record list to a date range; either end may stay open. */
export const rangeQuery = (from?: string, to?: string) => `?${[from && `from=${from}`, to && `to=${to}`].filter(Boolean).join('&')}`

export const dayQuery = (day: string) => rangeQuery(day, day)

/** One "YYYY-MM" month, for chart drill-downs. */
export const monthQuery = (month: string) => {
  const { from, to } = monthBounds(month)
  return rangeQuery(from, to)
}
