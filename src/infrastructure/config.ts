import type { ConfigPort } from '@/application/ports'
import { DEFAULT_CONFIG, normalizeConfig } from '@/domain/config'

const KEY = 'wit-platform-config'

/** The configuration in this browser's storage; blocked storage runs on the defaults. */
export function createLocalConfig(): ConfigPort {
  return {
    load() {
      try {
        const saved = localStorage.getItem(KEY)
        return saved ? normalizeConfig(JSON.parse(saved)) : DEFAULT_CONFIG
      } catch {
        return DEFAULT_CONFIG
      }
    },
    save(config) {
      localStorage.setItem(KEY, JSON.stringify(config))
    },
    reset() {
      localStorage.removeItem(KEY)
    },
  }
}
