/** The daily production briefing Reddie, the AI assistant, reads out on the plant office screen. */

export interface MachineStop {
  machine: string
  line: string
  cause: string
  causeEn: string
  hours: number
  /** Units the line would have made in the lost hours. */
  lostUnits: number
}

export interface Briefing {
  plant: string
  unit: string
  output: number
  target: number
  /** Achievement of the five days before today, oldest first. */
  history: ReadonlyArray<{ day: string; pct: number }>
  machinesUp: number
  machines: number
  stop: MachineStop
}

export const PLASTICS_BRIEFING: Briefing = {
  plant: 'Pabrik Kemasan Plastik',
  unit: 'botol',
  output: 40_000,
  target: 50_000,
  history: [
    { day: 'Sen', pct: 96 },
    { day: 'Sel', pct: 94 },
    { day: 'Rab', pct: 98 },
    { day: 'Kam', pct: 95 },
  ],
  machinesUp: 4,
  machines: 5,
  stop: { machine: 'Mesin 03', line: 'Blow Molding', cause: 'Sistem pendingin gagal', causeEn: 'Cooling System Failure', hours: 2, lostUnits: 7_500 },
}

/** Today's achievement, the drop against yesterday, and how the shortfall splits between the stop and everything else. */
export function readBriefing(b: Briefing) {
  const pct = Math.round((b.output / b.target) * 100)
  const yesterday = b.history.at(-1)?.pct ?? pct
  const shortfall = b.target - b.output
  const fromStop = Math.min(b.stop.lostUnits, shortfall)
  return {
    pct,
    yesterday,
    drop: yesterday - pct,
    shortfall,
    fromStop,
    other: shortfall - fromStop,
    stopShare: shortfall ? Math.round((fromStop / shortfall) * 100) : 0,
    trend: [...b.history, { day: 'Jum', pct }],
  }
}
