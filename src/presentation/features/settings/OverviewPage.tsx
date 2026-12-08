import { Link } from 'react-router'
import { ArrowRight, Check, Circle } from 'lucide-react'
import { BASE_TYPES } from '@/domain/catalog'
import { DEFAULT_CONFIG, DEFAULT_GROUPS, INDUSTRIES, isModuleOn, type PlatformConfig } from '@/domain/config'
import { cn } from '@/lib/cn'
import { buttonStyles } from '../../ui/buttonStyles'
import { Card } from '../../ui/Card'
import { useSettings } from './context'
import { Panel } from './parts'

const ALL_MODULES = DEFAULT_GROUPS.flatMap(([, , ids]) => ids)

interface Step {
  title: string
  detail: string
  to: string
  done: (c: PlatformConfig) => boolean
}

/** The implementation path a consultant walks with a new client, in order. */
const STEPS: readonly Step[] = [
  { title: 'Profil perusahaan dan merek', detail: 'Nama perusahaan, nama produk dan warna aksen.', to: '/settings/org', done: (c) => (['company', 'product', 'accent'] as const).some((k) => c.org[k] !== DEFAULT_CONFIG.org[k]) },
  { title: 'Pilih template industri', detail: 'Modul dan istilah awal sesuai bidang usaha.', to: '/settings/industry', done: (c) => c.org.industry !== DEFAULT_CONFIG.org.industry },
  { title: 'Unit usaha', detail: 'Nama perusahaan anak, pabrik atau cabang.', to: '/settings/units', done: (c) => Object.keys(c.units).length > 0 },
  { title: 'Modul dan menu', detail: 'Nyalakan yang dipakai, susun grup menunya.', to: '/settings/modules', done: (c) => Object.keys(c.modules).length > 0 },
  { title: 'Jenis data dan field', detail: 'Label, field wajib, field tambahan dan penomoran.', to: '/settings/types', done: (c) => Object.keys(c.types).length > 0 },
  { title: 'Istilah', detail: 'Samakan kata dengan bahasa sehari-hari perusahaan.', to: '/settings/terms', done: (c) => c.terms.length > 0 },
  { title: 'Regional dan format', detail: 'Mata uang dan format angka.', to: '/settings/regional', done: (c) => c.regional.currency !== DEFAULT_CONFIG.regional.currency || c.regional.locale !== DEFAULT_CONFIG.regional.locale },
  { title: 'Peran dan hak akses', detail: 'Siapa melihat, mengelola dan menyetujui di tiap modul.', to: '/users', done: () => false },
  { title: 'Matriks persetujuan', detail: 'Jenjang persetujuan per nilai dokumen.', to: '/modules/sys/matrix', done: () => false },
]

/** Where the configuration stands: counts of what changed from the shipped setup and the steps still open. */
export default function OverviewPage() {
  const { draft } = useSettings()
  const on = ALL_MODULES.filter((m) => isModuleOn(m, draft)).length
  const customFields = Object.values(draft.types).reduce((s, t) => s + (t.custom?.length ?? 0), 0)
  const touchedTypes = Object.keys(draft.types).length
  const industry = INDUSTRIES.find((i) => i.id === draft.org.industry)
  const tiles: ReadonlyArray<[string, string | number, string]> = [
    ['Industri', industry?.label ?? '·', '/settings/industry'],
    ['Modul aktif', `${on} dari ${ALL_MODULES.length}`, '/settings/modules'],
    ['Jenis data disesuaikan', `${touchedTypes} dari ${BASE_TYPES.length}`, '/settings/types'],
    ['Field tambahan', customFields, '/settings/types'],
    ['Istilah', draft.terms.length, '/settings/terms'],
    ['Mata uang', draft.regional.currency, '/settings/regional'],
  ]
  const done = STEPS.filter((s) => s.done(draft)).length

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-4 p-5">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl text-lg font-bold text-white" style={{ background: draft.org.accent }}>
            {draft.org.company.trim().slice(0, 1).toUpperCase() || 'W'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Konfigurasi aktif</p>
            <p className="truncate text-xl font-bold tracking-tight">{draft.org.company || 'Tanpa nama'}</p>
            <p className="truncate text-sm text-muted">
              {draft.org.product} · {industry?.label}
            </p>
          </div>
          <Link to="/settings/org" className={buttonStyles({ variant: 'soft', size: 'sm' })}>
            Ubah profil
          </Link>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
          {tiles.map(([label, value, to]) => (
            <Link key={label} to={to} className="bg-card p-4 hover:bg-raised">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-1 truncate text-lg font-semibold tabular">{value}</dd>
            </Link>
          ))}
        </dl>
      </Card>

      <Panel
        title="Langkah penerapan"
        detail="Urutan yang dipakai konsultan saat menyiapkan platform untuk perusahaan baru. Tanda centang berarti langkah itu sudah diubah dari bawaan. Langkah 8 dan 9 diatur di halamannya sendiri."
        action={
          <span className="text-sm font-semibold tabular">
            {done} dari {STEPS.length} disesuaikan
          </span>
        }
      >
        <div className="h-2 overflow-hidden rounded-full bg-control">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(done / STEPS.length) * 100}%` }} />
        </div>
        <ol className="divide-y divide-line">
          {STEPS.map((s, i) => {
            const ok = s.done(draft)
            return (
              <li key={s.title}>
                <Link to={s.to} className="group flex items-center gap-3 py-3">
                  <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold', ok ? 'bg-success-soft text-success' : 'bg-control text-muted')}>
                    {ok ? <Check aria-label="Disesuaikan" className="size-4" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{s.title}</span>
                    <span className="block text-xs text-muted">{s.detail}</span>
                  </span>
                  {!ok && <Circle aria-hidden className="size-2 fill-current text-subtle" />}
                  <ArrowRight aria-hidden className="size-4 text-subtle transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            )
          })}
        </ol>
      </Panel>

      <Panel title="Cara kerja konfigurasi" detail="Tiga hal yang perlu diketahui sebelum mengubah apa pun.">
        <ul className="grid gap-3 text-sm sm:grid-cols-3">
          {[
            ['Draf dulu', 'Setiap perubahan masuk draf di perangkat ini. Bilah hitam di bawah menghitung perubahan sampai Anda menerapkannya.'],
            ['Data tetap aman', 'Mematikan modul atau menyembunyikan field tidak menghapus data. Menyalakannya lagi membuat data itu tampil kembali.'],
            ['Bisa dibawa', 'Ekspor konfigurasi sebagai berkas JSON untuk dipasang di lingkungan lain, atau kembalikan versi sebelumnya dari riwayat.'],
          ].map(([title, body]) => (
            <li key={title} className="rounded-panel bg-raised p-4">
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
