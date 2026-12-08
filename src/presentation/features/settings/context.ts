import { createContext, useContext } from 'react'
import { BASE_TYPES } from '@/domain/catalog'
import { DEFAULT_GROUPS, type ConfigProblem, type PlatformConfig } from '@/domain/config'
import { moduleLabel } from '@/domain/uiLabels'
import { ENTITY_NAME } from '../../records/text'

export interface SettingsContext {
  /** The configuration running now. */
  saved: PlatformConfig
  /** What the administrator is editing; equal to `saved` until something changes. */
  draft: PlatformConfig
  update: (change: (draft: PlatformConfig) => PlatformConfig) => void
  changes: readonly string[]
  problems: readonly ConfigProblem[]
}

export const SettingsCtx = createContext<SettingsContext | null>(null)

export function useSettings(): SettingsContext {
  const ctx = useContext(SettingsCtx)
  if (!ctx) throw new Error('useSettings needs the settings layout above it')
  return ctx
}

/** Names for the change list, from the shipped catalog so a rename reads as "Pesanan pembelian: nama". */
export function changeName(kind: 'module' | 'type' | 'unit' | 'group', id: string) {
  if (kind === 'module') return moduleLabel(id)
  if (kind === 'type') return BASE_TYPES.find((t) => t.key === id)?.name ?? id
  if (kind === 'unit') return ENTITY_NAME[id] ?? id
  return DEFAULT_GROUPS.find(([g]) => g === id)?.[1] ?? id
}
