import { describe, expect, it } from 'vitest'
import { PLASTICS_BRIEFING, readBriefing } from './briefing'

describe('readBriefing', () => {
  it('reads the storyboard numbers: 80% of target, 15 points down, the stop behind 75% of the shortfall', () => {
    const r = readBriefing(PLASTICS_BRIEFING)
    expect(r).toMatchObject({ pct: 80, yesterday: 95, drop: 15, shortfall: 10_000, fromStop: 7_500, other: 2_500, stopShare: 75 })
    expect(r.trend.map((d) => d.pct)).toEqual([96, 94, 98, 95, 80])
  })
})
