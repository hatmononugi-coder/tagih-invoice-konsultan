import type { CompanyProfile, SupervisionInvoice, SupervisionProject } from '../types/invoice'

// Seluruh identitas, nomor dokumen, dan rekening di bawah ini fiktif.
export const sampleCompany: CompanyProfile = {
  id: 'konsultan-01',
  name: 'PT Contoh Rekayasa Supervisi',
  address: 'Jalan Contoh No. 10, Kota Arunika',
  npwp: '00.000.000.0-000.000',
  bankAccount: {
    bankName: 'Bank Contoh',
    accountNumber: '0000000000',
    accountHolder: 'PT Contoh Rekayasa Supervisi',
  },
  defaultSignatory: { name: 'Dian Pratiwi', position: 'Direktur' },
}

export const sampleProject: SupervisionProject = {
  template: 'Konsultan Pengawas',
  id: 'supervisi-01',
  companyId: sampleCompany.id,
  packageName: 'Pengawasan Peningkatan Jalan Ruas Arunika–Sukamaju',
  location: 'Kota Arunika',
  client: { role: 'PPK', name: 'PPK Bidang Bina Marga Kota Arunika' },
  contract: {
    type: 'SPK',
    number: '01/SPK/SUP-BM/2026',
    date: '2026-01-05',
    value: 86_580_000,
  },
  defaultPersonnel: [
    {
      position: 'Pengawas Lapangan',
      name: 'Raka Utama dan Sinta Dewi',
      headcount: 2,
      volumeOB: '0,75',
      billingRate: 4_000_000,
    },
  ],
  defaultNonPersonnel: [
    {
      description: 'Sewa alat ukur',
      volume: '2',
      unit: 'unit',
      unitPrice: 250_000,
    },
  ],
}

export const sampleInvoice: SupervisionInvoice = {
  template: sampleProject.template,
  id: 'tagihan-01',
  projectId: sampleProject.id,
  invoiceNumber: '001/INV/CRS/I/2026',
  receiptNumber: '001/KWT/CRS/I/2026',
  date: '2026-01-31',
  dueDate: '2026-02-14',
  period: { type: 'Bulanan/MC', yearMonth: '2026-01' },
  bappNumber: '01/BAPP/SUP-BM/I/2026',
  status: 'Draft',
  personnel: sampleProject.defaultPersonnel.map(item => ({ ...item })),
  nonPersonnel: sampleProject.defaultNonPersonnel.map(item => ({ ...item })),
  ppnRate: '11',
  pphFinal: { enabled: true, rate: '3,5' },
}
