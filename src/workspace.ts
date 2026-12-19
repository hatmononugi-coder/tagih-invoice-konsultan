import type {
  BillingPeriod,
  Invoice,
  CatalogItem,
  Customer,
  CompanyProfile,
  PersonnelItem,
  NonPersonnelItem,
  UnitPriceItem,
} from './types/invoice'
import { calculateBilling, summarizeBilling } from './utils/billing'

export type Bill = Invoice & { customer: string; project?: string; contract?: string }
export type Template = Bill['template']
export type Job = {
  id: string
  name: string
  customer: string
  contract: string
  template: Exclude<Template, 'Umum'>
  location?: string
  contractDate?: string
  contractValue?: number
  defaultPersonnel?: PersonnelItem[]
  defaultNonPersonnel?: NonPersonnelItem[]
  defaultWorkItems?: UnitPriceItem[]
}
export type Workspace = {
  bills: Bill[]
  customers: Customer[]
  catalog: CatalogItem[]
  jobs: Job[]
  company: CompanyProfile
}
export const templates: Template[] = ['Umum', 'Konsultan Pengawas', 'Konstruksi']
export const money = (n: number) => 'Rp' + n.toLocaleString('id-ID')
export const today = () => iso(new Date())
export function iso(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function shift(day: string, days: number) {
  const d = new Date(day + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return iso(d)
}
export const formatDate = (day: string) =>
  new Date(day + 'T12:00:00').toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
export const formatLongDate = (day: string) =>
  day
    ? new Date(day + 'T12:00:00').toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : ''
export function formatPeriodLabel(period: BillingPeriod) {
  if (period.type === 'Termin Progres') return 'Termin Progres ke-' + period.installment
  const parsed = new Date(period.yearMonth + '-01T12:00:00')
  const label = Number.isNaN(parsed.getTime())
    ? period.yearMonth
    : parsed.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  return 'Bulanan / MC — ' + label
}
export const capitalize = (text: string) => (text ? text[0]!.toUpperCase() + text.slice(1) : '')
export function lastMonths(n: number) {
  const d = new Date()
  return Array.from({ length: n }, (_, i) =>
    iso(new Date(d.getFullYear(), d.getMonth() - n + i + 1, 1)).slice(0, 7),
  )
}
export const initials = (s: string) =>
  s
    .replace(/^(PT|CV)\.? /, '')
    .split(/\s+/)
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
export const stateOf = (b: Bill) =>
  b.status === 'Terkirim' && b.dueDate < today() ? 'Lewat tempo' : b.status
export const statuses = ['Lunas', 'Terkirim', 'Lewat tempo', 'Draft'] as const
export const colors = ['#18bc92', '#3478ff', '#fb8750', '#b9c6dd']
export const ledger = (bills: Bill[]) =>
  bills.map((b) => ({ ...b, amountDue: calculateBilling(b).amountDue }))
export type Row = ReturnType<typeof ledger>[number]

export function fresh(template: Template, bills: Bill[], date = today()): Bill {
  let i = bills.length + 1
  const number = () => 'INV-' + date.slice(0, 4) + '-' + String(i).padStart(3, '0')
  while (bills.some((b) => b.invoiceNumber === number())) i++
  const base = {
    id: crypto.randomUUID(),
    invoiceNumber: number(),
    date,
    dueDate: shift(date, 14),
    status: 'Draft' as const,
    customer: '',
    ppnRate: '11',
  }
  const item = { description: '', volume: '1', unit: 'unit', unitPrice: 0 }
  if (template === 'Umum')
    return {
      ...base,
      template,
      documentType: 'Invoice',
      companyId: 'company',
      customerId: '',
      items: [{ ...item, kind: 'Barang' }],
    }
  const job = {
    ...base,
    projectId: '',
    project: '',
    period: { type: 'Bulanan/MC' as const, yearMonth: date.slice(0, 7) },
  }
  if (template === 'Konstruksi') return { ...job, template, items: [item] }
  return {
    ...job,
    template,
    personnel: [{ name: '', position: '', volumeOB: '1', billingRate: 0, headcount: 1 }],
    nonPersonnel: [],
  }
}

export function duplicate(b: Bill, bills: Bill[]): Bill {
  const copy = structuredClone(b)
  const base = fresh(b.template, bills)
  Object.assign(copy, {
    id: base.id,
    invoiceNumber: base.invoiceNumber,
    receiptNumber: '',
    status: 'Draft',
    date: base.date,
    dueDate: base.dueDate,
  })
  if (copy.template !== 'Umum') {
    copy.bappNumber = ''
    copy.bastNumber = ''
    if (copy.period.type === 'Termin Progres') copy.period.installment++
    else {
      const d = new Date(copy.period.yearMonth + '-01T12:00:00')
      d.setMonth(d.getMonth() + 1)
      copy.period.yearMonth = iso(d).slice(0, 7)
    }
  }
  return copy
}

export const DEMO_LOGO_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCIgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0Ij48cmVjdCB4PSIyIiB5PSIyIiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHJ4PSIxMCIgZmlsbD0iIzEzMjk0YiIvPjxyZWN0IHg9IjYiIHk9IjYiIHdpZHRoPSI1MiIgaGVpZ2h0PSI1MiIgcng9IjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2M5YTI0YiIgc3Ryb2tlLXdpZHRoPSIxLjUiLz48cG9seWdvbiBwb2ludHM9IjMyLDEyIDUwLDQ4IDQxLDQ4IDMyLDI5IDIzLDQ4IDE0LDQ4IiBmaWxsPSIjZmZmZmZmIi8+PHBvbHlnb24gcG9pbnRzPSIzMiwzMyAzOC41LDQ4IDI1LjUsNDgiIGZpbGw9IiMyYjVjYTgiLz48cmVjdCB4PSIxOCIgeT0iNDkiIHdpZHRoPSIyOCIgaGVpZ2h0PSIzIiByeD0iMS41IiBmaWxsPSIjYzlhMjRiIi8+PC9zdmc+'

const ALLOWED_LOGO_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/webp;base64,',
]
const MAX_LOGO_DATA_URL_LENGTH = 1_000_000

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isNonNegSafeInt = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const isOptString = (v: unknown): boolean => v === undefined || typeof v === 'string'

export function validateWorkspaceImport(raw: unknown): Workspace {
  const fail = (reason: string): never => {
    throw new Error('Struktur berkas cadangan tidak valid: ' + reason)
  }
  const asRecord = (v: unknown, reason: string): Record<string, unknown> => {
    if (!isRecord(v)) return fail(reason)
    return v
  }
  const root = asRecord(raw, 'akar JSON harus berupa objek.')
  if (!Array.isArray(root.bills)) fail('daftar bills tidak ditemukan.')
  if (!Array.isArray(root.customers)) fail('daftar customers tidak ditemukan.')
  if (!Array.isArray(root.catalog)) fail('daftar catalog tidak ditemukan.')
  if (!Array.isArray(root.jobs)) fail('daftar jobs tidak ditemukan.')
  const company = asRecord(root.company, 'profil company tidak ditemukan.')

  const bills = root.bills as unknown[]
  const customers = root.customers as unknown[]
  const catalog = root.catalog as unknown[]
  const jobs = root.jobs as unknown[]
  if (typeof company.name !== 'string' || typeof company.address !== 'string')
    fail('nama atau alamat perusahaan harus berupa teks.')
  if (!isOptString(company.contact) || !isOptString(company.npwp))
    fail('kontak atau NPWP perusahaan harus berupa teks.')
  if (company.logoDataUrl !== undefined && company.logoDataUrl !== '') {
    if (typeof company.logoDataUrl !== 'string') return fail('logo perusahaan harus berupa teks data URL.')
    const logoUrl = company.logoDataUrl
    const validPrefix =
      logoUrl === DEMO_LOGO_DATA_URL || ALLOWED_LOGO_PREFIXES.some((p) => logoUrl.startsWith(p))
    if (!validPrefix) fail('format logo hanya mendukung PNG, JPG, atau WebP base64.')
    if (logoUrl.length > MAX_LOGO_DATA_URL_LENGTH) fail('ukuran data logo melebihi batas.')
  }
  const bankAccount = asRecord(company.bankAccount, 'informasi rekening bank tidak lengkap.')
  if (
    typeof bankAccount.bankName !== 'string' ||
    typeof bankAccount.accountNumber !== 'string' ||
    typeof bankAccount.accountHolder !== 'string'
  )
    fail('informasi rekening bank tidak lengkap.')
  const defaultSignatory = asRecord(
    company.defaultSignatory,
    'informasi penanda tangan tidak lengkap.',
  )
  if (typeof defaultSignatory.name !== 'string' || typeof defaultSignatory.position !== 'string')
    fail('informasi penanda tangan tidak lengkap.')

  for (const rawCustomer of customers) {
    const c = asRecord(rawCustomer, 'id pelanggan tidak sah.')
    if (typeof c.id !== 'string' || !c.id.trim()) fail('id pelanggan tidak sah.')
    if (typeof c.name !== 'string' || !c.name.trim()) fail('nama pelanggan tidak sah.')
    if (!isOptString(c.address) || !isOptString(c.contact) || !isOptString(c.npwp))
      fail('detail pelanggan harus berupa teks.')
  }

  for (const rawItem of catalog) {
    const item = asRecord(rawItem, 'id katalog tidak sah.')
    if (typeof item.id !== 'string') fail('id katalog tidak sah.')
    if (item.kind !== 'Barang' && item.kind !== 'Jasa') fail('jenis item katalog tidak sah.')
    if (typeof item.description !== 'string' || typeof item.unit !== 'string')
      fail('uraian atau satuan katalog tidak sah.')
    if (!isNonNegSafeInt(item.unitPrice)) fail('harga satuan katalog tidak sah.')
  }

  for (const rawJob of jobs) {
    const j = asRecord(rawJob, 'id proyek tidak sah.')
    if (typeof j.id !== 'string') fail('id proyek tidak sah.')
    if (typeof j.name !== 'string' || typeof j.customer !== 'string' || typeof j.contract !== 'string')
      fail('identitas proyek harus berupa teks.')
    if (j.template !== 'Konstruksi' && j.template !== 'Konsultan Pengawas')
      fail('templat proyek tidak sah.')
    if (!isOptString(j.location) || !isOptString(j.contractDate))
      fail('lokasi atau tanggal kontrak proyek harus berupa teks.')
    if (j.contractValue !== undefined && !isNonNegSafeInt(j.contractValue))
      fail('nilai kontrak proyek harus bilangan bulat tidak negatif.')
    if (j.defaultPersonnel !== undefined) {
      if (!Array.isArray(j.defaultPersonnel))
        fail('item bawaan personel proyek harus berupa daftar.')
      for (const rawP of j.defaultPersonnel as unknown[]) {
        const p = asRecord(rawP, 'item bawaan personel proyek tidak sah.')
        if (
          typeof p.position !== 'string' ||
          typeof p.name !== 'string' ||
          typeof p.volumeOB !== 'string' ||
          !isNonNegSafeInt(p.headcount) ||
          !isNonNegSafeInt(p.billingRate)
        )
          fail('item bawaan personel proyek tidak sah.')
      }
    }
    const checkUnitItems = (value: unknown, label: string) => {
      if (value === undefined) return
      if (!Array.isArray(value)) fail(`item bawaan ${label} proyek harus berupa daftar.`)
      for (const rawItem of value as unknown[]) {
        const it = asRecord(rawItem, `item bawaan ${label} proyek tidak sah.`)
        if (
          typeof it.description !== 'string' ||
          typeof it.unit !== 'string' ||
          typeof it.volume !== 'string' ||
          !isNonNegSafeInt(it.unitPrice)
        )
          fail(`item bawaan ${label} proyek tidak sah.`)
      }
    }
    checkUnitItems(j.defaultNonPersonnel, 'non-personel')
    checkUnitItems(j.defaultWorkItems, 'pekerjaan')
  }

  const validStatuses = ['Draft', 'Terkirim', 'Lunas']
  for (const rawBill of bills) {
    const b = asRecord(rawBill, 'format invoice tidak sah.')
    if (
      typeof b.id !== 'string' ||
      typeof b.invoiceNumber !== 'string' ||
      typeof b.customer !== 'string' ||
      typeof b.date !== 'string' ||
      typeof b.dueDate !== 'string'
    )
      fail('identitas invoice harus berupa teks.')
    if (typeof b.status !== 'string' || !validStatuses.includes(b.status))
      fail('status invoice tidak sah.')
    if (b.template === 'Umum') {
      if (b.documentType !== 'Invoice' && b.documentType !== 'Faktur Penjualan')
        fail('judul dokumen Umum tidak sah.')
      if (!Array.isArray(b.items)) fail('daftar item invoice Umum harus berupa array.')
    } else if (b.template === 'Konsultan Pengawas' || b.template === 'Konstruksi') {
      const period = asRecord(b.period, 'periode penagihan proyek tidak sah.')
      if (period.type === 'Bulanan/MC') {
        if (typeof period.yearMonth !== 'string') fail('bulan penagihan tidak sah.')
      } else if (period.type === 'Termin Progres') {
        if (
          typeof period.installment !== 'number' ||
          !Number.isFinite(period.installment) ||
          period.installment < 1
        )
          fail('nomor termin proyek tidak sah.')
      } else {
        fail('jenis periode penagihan tidak sah.')
      }
      if (b.template === 'Konsultan Pengawas') {
        if (!Array.isArray(b.personnel) || !Array.isArray(b.nonPersonnel))
          fail('daftar personel atau non-personel tidak sah.')
      } else {
        if (!Array.isArray(b.items)) fail('daftar pekerjaan konstruksi tidak sah.')
      }
    } else {
      fail('templat invoice tidak dikenali.')
    }
    try {
      calculateBilling(b as unknown as Bill)
    } catch (e) {
      fail(`perhitungan invoice ${b.invoiceNumber || b.id} gagal (${(e as Error).message}).`)
    }
  }

  try {
    summarizeBilling(ledger(root.bills as Bill[]))
  } catch (e) {
    fail(`ringkasan total tagihan tidak sah (${(e as Error).message}).`)
  }

  return raw as Workspace
}

export function emptySpace(): Workspace {
  return {
    bills: [],
    customers: [],
    jobs: [],
    catalog: [],
    company: {
      id: 'company',
      name: '',
      address: '',
      defaultSignatory: { name: '', position: '' },
      bankAccount: { bankName: '', accountNumber: '', accountHolder: '' },
    },
  }
}

export function demoSpace(): Workspace {
  const data = emptySpace()
  data.company = {
    ...data.company,
    name: 'PT Arunika Karya',
    address: 'Jl. Cendana No. 12, Bandung',
    contact: '(022) 720-1234 · finance@arunikakarya.co.id',
    npwp: '01.234.567.8-423.000',
    logoDataUrl: DEMO_LOGO_DATA_URL,
    defaultSignatory: { name: 'Dian Pratiwi', position: 'Direktur' },
    bankAccount: {
      bankName: 'Bank Contoh',
      accountNumber: '000 123 456',
      accountHolder: 'PT Arunika Karya',
    },
  }
  const customerProfiles: Record<string, { address?: string; contact?: string; npwp?: string }> = {
    'PT Cakra Mandiri': {
      address: 'Jl. Asia Afrika No. 88, Bandung',
      contact: '(022) 421-8890 · pengadaan@cakramandiri.co.id',
      npwp: '02.345.678.9-421.000',
    },
    'PT Nusa Persada': {
      address: 'Jl. Diponegoro No. 15, Bandung',
      contact: '(022) 723-4410 · ppk@nusapersada.co.id',
      npwp: '03.456.789.0-422.000',
    },
    'PT Bumi Sentosa': {
      address: 'Jl. Soekarno-Hatta No. 210, Bandung',
      contact: '(022) 750-3321 · finance@bumisentosa.co.id',
      npwp: '04.567.890.1-424.000',
    },
    'CV Lintas Karya': {
      address: 'Jl. Setiabudi No. 45, Bandung',
      contact: '0812-2000-4455',
    },
  }
  data.customers = [
    'PT Cakra Mandiri',
    'CV Lintas Karya',
    'PT Nusa Persada',
    'PT Ruang Kreasi',
    'CV Sinar Abadi',
    'PT Bumi Sentosa',
    'PT Taman Reka',
    'CV Pilar Utama',
  ].map((name, i) => ({ id: 'c' + i, name, ...customerProfiles[name] }))
  data.jobs = [
    {
      id: 'p1',
      name: 'Revitalisasi Gedung Utama',
      customer: 'PT Cakra Mandiri',
      contract: '027/SPK/AK',
      template: 'Konstruksi',
      location: 'Kota Bandung',
      contractDate: '2026-01-10',
      contractValue: 450_000_000,
      defaultWorkItems: [
        { description: 'Pekerjaan Struktur Beton K-250', unit: 'm³', unitPrice: 1_250_000 },
        { description: 'Pekerjaan Dinding & Plesteran', unit: 'm²', unitPrice: 185_000 },
        { description: 'Pekerjaan Finishing Cat Interior', unit: 'm²', unitPrice: 65_000 },
      ].map((w) => ({ ...w, volume: '1' })),
    },
    {
      id: 'p2',
      name: 'Supervisi Jalan Merdeka',
      customer: 'PT Nusa Persada',
      contract: '031/SPK/AK',
      template: 'Konsultan Pengawas',
      location: 'Kota Bandung',
      contractDate: '2026-01-05',
      contractValue: 185_000_000,
      defaultPersonnel: [
        {
          position: 'Team Leader',
          name: 'Ir. Hendra Wijaya',
          headcount: 1,
          volumeOB: '1',
          billingRate: 12_000_000,
        },
        {
          position: 'Pengawas Lapangan',
          name: 'Raka Putra & Sinta Dewi',
          headcount: 2,
          volumeOB: '0,75',
          billingRate: 4_000_000,
        },
      ],
      defaultNonPersonnel: [
        { description: 'Sewa Alat Ukur Theodolite', volume: '2', unit: 'unit', unitPrice: 250_000 },
        { description: 'Laporan Bulanan Supervisi', volume: '1', unit: 'paket', unitPrice: 750_000 },
      ],
    },
    {
      id: 'p3',
      name: 'Renovasi Ruang Kantor',
      customer: 'PT Bumi Sentosa',
      contract: '002/SPK/AK',
      template: 'Konstruksi',
      location: 'Kab. Bandung',
      contractDate: '2026-02-02',
      contractValue: 120_000_000,
      defaultWorkItems: [
        { description: 'Pembongkaran & Persiapan Ruang', unit: 'ls', unitPrice: 3_500_000 },
        { description: 'Pemasangan Partisi Gypsum', unit: 'm²', unitPrice: 210_000 },
      ].map((w) => ({ ...w, volume: '1' })),
    },
  ]
  data.catalog = [
    { id: 'j1', kind: 'Jasa', description: 'Desain interior', unit: 'paket', unitPrice: 6_500_000 },
    { id: 'j2', kind: 'Jasa', description: 'Konsultasi teknis', unit: 'jam', unitPrice: 450_000 },
    { id: 'j3', kind: 'Barang', description: 'Cetak gambar teknik', unit: 'set', unitPrice: 150_000 },
  ]
  // Nominal per invoice dalam Rupiah utuh.
  const paid = [
    5_250_000, 11_000_000, 7_750_000, 13_000_000, 10_250_000, 18_500_000, 13_500_000, 17_000_000,
    12_000_000, 19_500_000, 16_000_000, 14_500_000,
  ]
  const open = [
    8_000_000, 8_500_000, 9_000_000, 18_000_000, 10_000_000, 12_500_000, 8_750_000, 23_000_000,
    19_500_000, 11_500_000, 8_250_000, 9_000_000,
  ]
  lastMonths(12).forEach((month, m) => {
    const entries: [Bill['status'], number][] = [
      ['Lunas', paid[m]!],
      ['Lunas', paid[m]!],
      ['Terkirim', open[m]!],
    ]
    if (m % 3 === 2) entries.push(['Draft', 4_750_000])
    if (m === 11) entries.push(['Lunas', 8_500_000], ['Terkirim', 12_500_000])
    entries.forEach(([status, amount], i) => {
      const client = data.customers[m === 11 ? [5, 6, 3, 2, 1, 0][i]! : (m + i) % 8]!
      const job = data.jobs.find((j) => j.customer === client.name)
      const date = m === 11 ? shift(today(), i - 5) : month + '-' + String(5 + i * 6).padStart(2, '0')
      const bill = fresh(job?.template ?? 'Umum', data.bills, date)
      Object.assign(bill, {
        status,
        customer: client.name,
        ppnRate: m === 11 ? '11' : '0',
        dueDate: shift(date, m > 5 ? 120 : 21),
      })
      if (m === 11) {
        bill.dueDate = shift(date, i === 2 ? 1 : 14)
        bill.receiptNumber = bill.invoiceNumber.replace('INV-', 'KWT-')
      }
      if (bill.template !== 'Umum' && job)
        Object.assign(bill, { project: job.name, contract: job.contract, projectId: job.id })
      if (bill.template === 'Konsultan Pengawas') {
        if (m === 11 && job?.defaultPersonnel && job?.defaultNonPersonnel) {
          bill.personnel = structuredClone(job.defaultPersonnel)
          bill.nonPersonnel = structuredClone(job.defaultNonPersonnel)
          bill.bappNumber = '03/BAPP/SUP-JM/2026'
          bill.pphFinal = { enabled: true, rate: '3,5' }
        } else {
          bill.personnel = [
            {
              name: 'Raka Putra',
              position: 'Pengawas Lapangan',
              volumeOB: '1',
              billingRate: amount,
              headcount: 1,
            },
          ]
        }
      } else {
        Object.assign(bill.items[0]!, {
          description: job ? 'Pekerjaan renovasi' : 'Desain interior',
          unit: 'paket',
          unitPrice: amount,
        })
        if (bill.template === 'Umum') {
          bill.customerId = client.id
          bill.items[0]!.kind = 'Jasa'
        }
      }
      data.bills.unshift(bill)
    })
  })
  return data
}
