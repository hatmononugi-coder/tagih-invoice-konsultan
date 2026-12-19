import type { Invoice, CatalogItem, Customer, CompanyProfile } from './types/invoice'
import { calculateBilling } from './utils/billing'

export type Bill = Invoice & { customer: string; project?: string; contract?: string }
export type Template = Bill['template']
export type Job = {
  id: string
  name: string
  customer: string
  contract: string
  template: Exclude<Template, 'Umum'>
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
    defaultSignatory: { name: 'Dian Pratiwi', position: 'Direktur' },
    bankAccount: {
      bankName: 'Bank Contoh',
      accountNumber: '000 123 456',
      accountHolder: 'PT Arunika Karya',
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
  ].map((name, i) => ({ id: 'c' + i, name }))
  data.jobs = [
    {
      id: 'p1',
      name: 'Revitalisasi Gedung Utama',
      customer: 'PT Cakra Mandiri',
      contract: '027/SPK/AK',
      template: 'Konstruksi',
    },
    {
      id: 'p2',
      name: 'Supervisi Jalan Merdeka',
      customer: 'PT Nusa Persada',
      contract: '031/SPK/AK',
      template: 'Konsultan Pengawas',
    },
    {
      id: 'p3',
      name: 'Renovasi Ruang Kantor',
      customer: 'PT Bumi Sentosa',
      contract: '002/SPK/AK',
      template: 'Konstruksi',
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
        ppnRate: '0',
        dueDate: shift(date, m > 5 ? 120 : 21),
      })
      if (m === 11) bill.dueDate = shift(date, i === 2 ? 1 : 14)
      if (bill.template !== 'Umum' && job)
        Object.assign(bill, { project: job.name, contract: job.contract, projectId: job.id })
      if (bill.template === 'Konsultan Pengawas')
        bill.personnel = [
          {
            name: 'Raka Putra',
            position: 'Pengawas Lapangan',
            volumeOB: '1',
            billingRate: amount,
            headcount: 1,
          },
        ]
      else {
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
