import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { ArrowDown, BarChart3, ClipboardList, Cog, Factory, House, Package, Search, Snowflake, Target } from 'lucide-react'
import { PLASTICS_BRIEFING, readBriefing } from '@/domain/briefing'
import { cn } from '@/lib/cn'

const b = PLASTICS_BRIEFING
const r = readBriefing(b)
const n = (v: number) => v.toLocaleString('id-ID')
/** WIT red, and the brighter red WIT uses for red text on dark surfaces. */
const RED = '#ed1c24'
const RED_TEXT = '#ff5a5f'
const BLUE = '#83b3ee'

/** The plant office's wall screen: Reddie listening, the production overview, and the root cause of today's drop. */
export default function ReddieTv() {
  const [params] = useSearchParams()
  const scene = params.get('scene') ?? 'listen'
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#0d0d0f] font-sans text-white" style={{ backgroundImage: 'radial-gradient(1200px 700px at 70% 10%, #1c1c1f 0%, transparent 60%), radial-gradient(900px 600px at 10% 100%, #2a0f12 0%, transparent 60%)' }}>
      {scene !== 'listen' && <Rail />}
      <div className="flex min-w-0 flex-1 flex-col p-[2.2vw]">
        <header className="flex items-center gap-[1.2vw]">
          <Wordmark />
          {scene !== 'listen' && (
            <>
              <span className="h-[2vw] w-px bg-white/25" />
              <h1 className="text-[1.5vw] font-semibold">{scene === 'overview' ? `Production Overview · ${b.plant}` : 'Root Cause Analysis · Penurunan Produktivitas'}</h1>
            </>
          )}
          <span className="ml-auto text-[1vw] text-white/50">Jumat, 27 Nov 2026 · 15:42</span>
        </header>
        {scene === 'listen' && <Listening />}
        {scene === 'overview' && <Overview />}
        {scene === 'cause' && <Cause />}
      </div>
    </div>
  )
}

function Wordmark() {
  return (
    <p className="text-[1.9vw] leading-none font-black tracking-tight italic">
      <span style={{ color: RED_TEXT }}>REDDIE</span> <span className="font-light not-italic">ERP</span>
    </p>
  )
}

function Rail() {
  return (
    <nav aria-hidden className="flex w-[4.5vw] flex-col items-center gap-[2vw] border-r border-[#232327] bg-white/[0.03] pt-[6vw] text-white/45">
      <House className="size-[1.6vw] text-white" />
      <BarChart3 className="size-[1.6vw]" />
      <ClipboardList className="size-[1.6vw]" />
      <Search className="size-[1.6vw]" />
    </nav>
  )
}

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-[1vw] border border-[#232327] bg-[#151517] p-[1.4vw] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)]', className)}>{children}</div>
}

/** A glowing orb with a voice wave either side: Reddie is listening. */
function Listening() {
  const bars = Array.from({ length: 42 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)))
  return (
    <div className="relative flex flex-1 items-center justify-center">
      <div className="absolute flex w-full items-center justify-between px-[6vw]">
        {[0, 1].map((side) => (
          <div key={side} className={cn('flex h-[10vw] items-center gap-[0.35vw]', side === 1 && 'flex-row-reverse')}>
            {bars.map((h, i) => (
              <span key={i} className="w-[0.28vw] rounded-full" style={{ height: `${h * (1 - i / 60) * 100}%`, background: side ? BLUE : RED, opacity: 0.35 + 0.65 * (1 - i / bars.length) }} />
            ))}
          </div>
        ))}
      </div>
      <div className="relative grid size-[18vw] place-items-center rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #ffffff22, transparent 45%), conic-gradient(from 200deg, #ed1c24, #101112, #83b3ee, #ed1c24)', boxShadow: '0 0 6vw 1vw rgba(237,28,36,0.35), 0 0 10vw 2vw rgba(131,179,238,0.18)' }}>
        <div className="grid size-[15.5vw] place-items-center rounded-full bg-[#151517]">
          <span className="flex gap-[1vw]">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-[1.1vw] rounded-full bg-white" style={{ opacity: 0.55 + i * 0.2 }} />
            ))}
          </span>
        </div>
      </div>
      <p className="absolute bottom-[3vw] text-[1.2vw] tracking-wide text-white/60">Reddie mendengarkan</p>
    </div>
  )
}

function Tile({ icon: Icon, label, value, unit }: { icon: typeof Package; label: string; value: string; unit: string }) {
  return (
    <Panel className="flex items-center gap-[1.2vw]">
      <span className="grid size-[4vw] place-items-center rounded-[0.8vw] bg-white/[0.06]">
        <Icon className="size-[2vw] text-white/80" />
      </span>
      <div>
        <p className="text-[1vw] text-white/60">{label}</p>
        <p className="text-[2.6vw] leading-tight font-bold tabular-nums">{value}</p>
        <p className="text-[1vw] text-white/60">{unit}</p>
      </div>
    </Panel>
  )
}

function Overview() {
  const w = 600
  const h = 150
  const pts = r.trend.map((d, i) => ({ ...d, x: 40 + (i * (w - 80)) / (r.trend.length - 1), y: 20 + ((100 - d.pct) / 25) * (h - 40) }))
  return (
    <div className="mt-[2vw] grid flex-1 grid-cols-3 grid-rows-[auto_1fr] gap-[1.4vw]">
      <Tile icon={Package} label="Output hari ini" value={n(b.output)} unit={b.unit} />
      <Tile icon={Target} label="Target" value={n(b.target)} unit={b.unit} />
      <Panel className="border-[#ed1c24]/60 bg-[#2a0f12]">
        <p className="text-[1vw] text-white/70">Pencapaian</p>
        <p className="flex items-center gap-[0.6vw] text-[4vw] leading-tight font-black tabular-nums" style={{ color: RED_TEXT }}>
          {r.pct}% <ArrowDown className="size-[3vw]" strokeWidth={3} />
        </p>
        <p className="text-[1.1vw] text-white/80">
          −{r.drop} pp (dari {r.yesterday}%)
        </p>
      </Panel>
      <Panel className="col-span-2 flex flex-col">
        <p className="text-[1.1vw] text-white/70">Pencapaian produksi (5 hari terakhir)</p>
        <svg viewBox={`0 0 ${w} ${h + 30}`} className="mt-[1vw] w-full flex-1">
          <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={BLUE} strokeWidth="3" />
          <line x1={pts[3]!.x} y1={pts[3]!.y} x2={pts[4]!.x} y2={pts[4]!.y} stroke={RED} strokeWidth="4" />
          {pts.map((p, i) => {
            const last = i === pts.length - 1
            return (
              <g key={p.day}>
                <circle cx={p.x} cy={p.y} r={last ? 7 : 5} fill={last ? RED_TEXT : BLUE} />
                <text x={p.x} y={p.y - 14} textAnchor="middle" fontSize="15" fontWeight="700" fill={last ? RED_TEXT : 'white'}>
                  {p.pct}%
                </text>
                <text x={p.x} y={h + 22} textAnchor="middle" fontSize="14" fill={last ? RED_TEXT : 'rgba(255,255,255,0.6)'}>
                  {p.day}
                </text>
              </g>
            )
          })}
        </svg>
      </Panel>
      <Panel className="flex flex-col justify-center gap-[1vw]">
        <p className="flex items-center gap-[0.6vw] text-[1.1vw] text-white/70">
          <Cog className="size-[1.4vw]" /> Status mesin
        </p>
        <p className="text-[3vw] font-bold tabular-nums">
          {b.machinesUp}/{b.machines} <span className="text-[1.6vw] font-medium text-white/80">beroperasi</span>
        </p>
        <div className="flex gap-[0.5vw]">
          {Array.from({ length: b.machines }, (_, i) => (
            <span key={i} className="h-[0.7vw] flex-1 rounded-full" style={{ background: i === 2 ? RED : '#1f9d55' }} />
          ))}
        </div>
      </Panel>
    </div>
  )
}

function Cause() {
  const R = 70
  const C = 2 * Math.PI * R
  const share = r.fromStop / r.shortfall
  return (
    <div className="mt-[2vw] grid flex-1 grid-cols-[1.6fr_1fr] gap-[1.4vw]">
      <Panel className="grid grid-cols-[1fr_1.1fr] gap-[1.6vw]">
        <div className="relative grid place-items-center overflow-hidden rounded-[0.8vw] bg-gradient-to-b from-[#242428] to-[#151517]">
          <Factory className="size-[11vw] text-white/25" strokeWidth={1} />
          <Snowflake className="absolute top-[22%] right-[24%] size-[3vw]" style={{ color: RED_TEXT }} />
          <span className="absolute bottom-[1vw] left-[1vw] rounded-full bg-black/50 px-[0.8vw] py-[0.3vw] text-[0.9vw] text-white/70">Kamera lini · {b.stop.line}</span>
        </div>
        <div className="flex flex-col gap-[1.1vw]">
          <div>
            <p className="text-[1.7vw] font-bold">
              {b.stop.machine} · {b.stop.line}
            </p>
            <span className="mt-[0.5vw] inline-block rounded-[0.4vw] px-[0.8vw] py-[0.2vw] text-[1vw] font-bold" style={{ background: RED }}>
              Stopped
            </span>
          </div>
          <Fact label="Penyebab" value={b.stop.cause} note={`(${b.stop.causeEn})`} />
          <Fact label="Downtime" value={`${b.stop.hours} jam`} />
          <div>
            <p className="text-[1vw] text-white/60">Estimasi kehilangan produksi</p>
            <p className="text-[2.6vw] leading-tight font-black tabular-nums" style={{ color: RED_TEXT }}>
              {n(b.stop.lostUnits)} {b.unit}
            </p>
          </div>
        </div>
      </Panel>
      <Panel className="flex flex-col items-center gap-[1.2vw]">
        <p className="self-start text-[1.1vw] text-white/70">Kehilangan produksi</p>
        <svg viewBox="0 0 180 180" className="w-[13vw]">
          <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="22" />
          <circle cx="90" cy="90" r={R} fill="none" stroke={RED} strokeWidth="22" strokeDasharray={`${C * share} ${C}`} transform="rotate(-90 90 90)" />
          <text x="90" y="88" textAnchor="middle" fontSize="26" fontWeight="800" fill="white">
            {n(r.shortfall)}
          </text>
          <text x="90" y="110" textAnchor="middle" fontSize="14" fill="rgba(255,255,255,0.7)">
            {b.unit}
          </text>
        </svg>
        <ul className="w-full space-y-[0.8vw] text-[1.05vw]">
          <li className="flex items-start gap-[0.7vw]">
            <span className="mt-[0.3vw] size-[1vw] rounded-[0.2vw]" style={{ background: RED }} />
            <span>
              Gangguan {b.stop.machine}
              <span className="block text-white/60">
                {n(r.fromStop)} {b.unit} ({r.stopShare}%)
              </span>
            </span>
          </li>
          <li className="flex items-start gap-[0.7vw]">
            <span className="mt-[0.3vw] size-[1vw] rounded-[0.2vw] bg-white/40" />
            <span>
              Faktor lain
              <span className="block text-white/60">
                {n(r.other)} {b.unit} ({100 - r.stopShare}%)
              </span>
            </span>
          </li>
        </ul>
      </Panel>
    </div>
  )
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <p className="text-[1vw] text-white/60">{label}</p>
      <p className="text-[1.4vw] font-semibold">{value}</p>
      {note && <p className="text-[1vw] text-white/60">{note}</p>}
    </div>
  )
}
