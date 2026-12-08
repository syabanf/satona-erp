/** Composition root: the one place that picks adapters. The demo runs on the mock seed only. */
import type { Ports } from '@/application/ports'
import { createServices } from '@/application/services'
import { configureCatalog } from '@/domain/catalog'
import { activateConfig, isModuleOn, type PlatformConfig } from '@/domain/config'
import { setBrand } from '@/lib/brand'
import { setMoneyFormat } from '@/lib/format'
import { systemClock } from '@/infrastructure/clock'
import { createMockPorts } from '@/infrastructure/mock'

/** Units carry their configured names, and switched-off modules disappear from every list, menu and access check. */
function configured(ports: Ports, config: PlatformConfig): Ports {
  const unit = <T extends { id: string; name: string; short: string; sector: string }>(e: T): T => {
    const o = config.units[e.id] ?? {}
    return { ...e, name: o.name?.trim() || e.name, short: o.short?.trim() || o.name?.trim() || e.short, sector: o.sector?.trim() || e.sector }
  }
  const { erp } = ports
  return {
    ...ports,
    erp: {
      ...erp,
      entities: async () => (await erp.entities()).map(unit),
      entity: async (id) => unit(await erp.entity(id)),
      modules: async () => (await erp.modules()).filter((m) => isModuleOn(m.id, config)),
    },
  }
}

const ports = createMockPorts(systemClock)
const config = ports.config.load()
activateConfig(config)
configureCatalog(config)
setBrand(config.org.product)
setMoneyFormat(config.regional.locale, config.regional.currency)

export const services = createServices(configured(ports, config))
