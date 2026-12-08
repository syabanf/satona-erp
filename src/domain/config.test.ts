import { describe, expect, it } from 'vitest'
import { BASE_TYPES } from './catalog'
import { applyIndustry, applyTerms, applyToType, configProblems, customKey, DEFAULT_CONFIG, describeChanges, isModuleOn, menuGroups, missingNeeds, normalizeConfig, type PlatformConfig } from './config'
import { computeValues, validate } from './records'

const po = BASE_TYPES.find((t) => t.key === 'vms.orders')!
const name = (_: string, id: string) => id

describe('applyTerms', () => {
  it('swaps whole words and keeps the leading capital', () => {
    const terms = [{ from: 'Pabrik', to: 'cabang' }]
    expect(applyTerms('Pabrik Pupuk', terms)).toBe('Cabang Pupuk')
    expect(applyTerms('stok pabrik', terms)).toBe('stok cabang')
    expect(applyTerms('Pabrikasi', terms)).toBe('Pabrikasi')
  })
})

describe('applyToType', () => {
  it('renames, renumbers and adds custom fields after the shipped ones', () => {
    const t = applyToType(po, { name: 'PO', prefix: 'por', custom: [{ key: 'x_contract', label: 'Kontrak', type: 'text', required: true }] })
    expect(t.name).toBe('PO')
    expect(t.prefix).toBe('POR')
    expect(t.fields.at(-1)).toMatchObject({ key: 'x_contract', custom: true, required: true })
  })

  it('never hides or relaxes a shipped required field', () => {
    const req = po.fields.find((f) => f.required)!
    const t = applyToType(po, { fields: { [req.key]: { hidden: true } } })
    const f = t.fields.find((x) => x.key === req.key)!
    expect(f.hidden).toBeUndefined()
    expect(f.required).toBe(true)
  })

  it('hides an optional field from lists but keeps its value on save', () => {
    const opt = po.fields.find((f) => !f.required && f.type !== 'computed')!
    const t = applyToType(po, { fields: { [opt.key]: { hidden: true } } })
    expect(t.fields.find((f) => f.key === opt.key)).toMatchObject({ hidden: true, list: false })
    expect(computeValues(t, { [opt.key]: opt.type === 'number' || opt.type === 'money' ? 5 : 'kept' })[opt.key]).toBeDefined()
  })

  it('enforces a field made required in the configuration', () => {
    const opt = po.fields.find((f) => !f.required && f.type === 'text')
    if (!opt) return
    const t = applyToType(po, { fields: { [opt.key]: { required: true } } })
    expect(validate(t, {})[opt.key]).toBeDefined()
  })

  it('orders fields by the configured keys first', () => {
    const last = po.fields.at(-1)!.key
    expect(applyToType(po, { order: [last] }).fields[0]!.key).toBe(last)
  })
})

describe('modules and groups', () => {
  it('keeps core modules on and reports what a module needs', () => {
    const c: PlatformConfig = { ...DEFAULT_CONFIG, modules: { mdm: { enabled: false }, inv: { enabled: false } } }
    expect(isModuleOn('mdm', c)).toBe(true)
    expect(missingNeeds('vms', c)).toEqual(['inv'])
  })

  it('moves a module to another group and renames the group', () => {
    const c: PlatformConfig = { ...DEFAULT_CONFIG, modules: { tms: { group: 'production' } }, groups: { production: 'Operasi' } }
    const production = menuGroups(c).find(([id]) => id === 'production')!
    expect(production[1]).toBe('Operasi')
    expect(production[2]).toContain('tms')
    expect(menuGroups(c).find(([id]) => id === 'supply')![2]).not.toContain('tms')
  })

  it('applies an industry template to modules, product and terms', () => {
    const c = applyIndustry(DEFAULT_CONFIG, 'services')
    expect(isModuleOn('mes', c)).toBe(false)
    expect(isModuleOn('fin', c)).toBe(true)
    expect(c.org.product).toBe('Red Business')
    expect(c.terms).toEqual([{ from: 'Pelanggan', to: 'Klien' }])
  })
})

describe('checking and describing a draft', () => {
  it('flags a clashing prefix and an empty pick list', () => {
    const other = BASE_TYPES.find((t) => t.key !== po.key)!
    const c: PlatformConfig = { ...DEFAULT_CONFIG, types: { [po.key]: { prefix: other.prefix, custom: [{ key: 'x_a', label: 'A', type: 'select', options: [] }] } } }
    const messages = configProblems(c, BASE_TYPES).map((p) => p.message)
    expect(messages.some((m) => m.includes('sudah dipakai'))).toBe(true)
    expect(messages.some((m) => m.includes('belum punya isi'))).toBe(true)
  })

  it('passes the shipped config', () => {
    expect(configProblems(DEFAULT_CONFIG, BASE_TYPES)).toEqual([])
  })

  it('lists module, type and term changes in plain words', () => {
    const next: PlatformConfig = { ...DEFAULT_CONFIG, modules: { mes: { enabled: false } }, types: { [po.key]: { prefix: 'POR' } }, terms: [{ from: 'Pabrik', to: 'Plant' }] }
    expect(describeChanges(DEFAULT_CONFIG, next, name)).toEqual(['Modul dimatikan: mes', `${po.key}: prefix POR`, 'Istilah: Pabrik → Plant'])
  })

  it('reads a broken stored config as the defaults', () => {
    expect(normalizeConfig('nope')).toEqual(DEFAULT_CONFIG)
    expect(normalizeConfig({ org: { company: 'X' }, terms: [{ from: 1 }] })).toMatchObject({ org: { company: 'X', product: DEFAULT_CONFIG.org.product }, terms: [] })
  })

  it('makes unique custom keys', () => {
    expect(customKey('Nomor Kontrak', [])).toBe('x_nomor_kontrak')
    expect(customKey('Nomor Kontrak', ['x_nomor_kontrak'])).toBe('x_nomor_kontrak_2')
  })
})
