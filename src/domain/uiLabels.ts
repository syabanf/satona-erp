import { activeConfig, applyTerms } from './config'

const MODULE_NAMES: Record<string, string> = {
  mdm: 'Data utama', epm: 'Perencanaan keuangan', vms: 'Pengadaan dan pemasok', grc: 'Risiko dan kepatuhan',
  bi: 'Analitik grup', occ: 'Pusat operasi', hrs: 'SDM', fin: 'Keuangan', inv: 'Persediaan',
  gas: 'Layanan dan dokumen', she: 'Keselamatan kerja', sys: 'Administrasi sistem',
  tms: 'Transportasi', wms: 'Gudang', haz: 'Angkutan bahan berbahaya', fbl: 'Tagihan pengiriman',
  bpf: 'Produksi batch', mrp: 'Perencanaan produksi', qc: 'Pengendalian mutu', eam: 'Perawatan aset',
  mes: 'Operasi produksi', dms: 'Distribusi', cfp: 'Produksi berkelanjutan', ehs: 'Keselamatan bahan kimia',
  tfm: 'Tangki penyimpanan', gtr: 'Pelacakan dan penarikan produk', dvm: 'Manajemen perangkat',
}

const RECORD_NAMES: Record<string, string> = {
  'vms.requisitions': 'permintaan pembelian', 'vms.orders': 'pesanan pembelian',
  'tms.checkins': 'pemeriksaan kendaraan', 'tms.trips': 'perjalanan',
  'occ.alarms': 'alarm', 'hrs.leaves': 'pengajuan cuti', 'she.permits': 'izin kerja',
  'eam.workorders': 'pekerjaan perawatan', 'mes.workorders': 'pekerjaan produksi',
  'dms.orders': 'pesanan pelanggan', 'fbl.quotations': 'penawaran', 'fbl.inquiries': 'inquiry pelanggan',
  'fbl.quotelines': 'baris penawaran',
}

/** The name a module ships with, before configuration. */
export const shippedModuleLabel = (id: string) => MODULE_NAMES[id] ?? id.toUpperCase()
/** A module's name: the configured one, else the dictionary's after terminology. */
export const moduleLabel = (id: string, fallback?: string) => activeConfig().modules[id]?.name?.trim() || applyTerms(MODULE_NAMES[id] ?? fallback ?? id.toUpperCase())
/** A record type's everyday name; a type renamed in the configuration keeps the name it was given. */
export const recordLabel = (key: string, fallback: string) => {
  const o = activeConfig().types[key]
  return o?.name?.trim() || o?.singular?.trim() ? fallback : applyTerms(RECORD_NAMES[key] ?? fallback)
}

const FIELD_NAMES: Record<string, string> = {
  'Target value': 'Nilai kontrak', Vendor: 'Pemasok', 'Group revenue': 'Pendapatan grup',
  'Net income': 'Laba bersih', Entity: 'Perusahaan', 'Estimated value': 'Perkiraan nilai',
  Quantity: 'Jumlah', 'Purchase order': 'Pesanan pembelian', Received: 'Diterima',
  Score: 'Nilai', Result: 'Hasil',
}

export const fieldLabel = (label: string) => FIELD_NAMES[label] ?? label
