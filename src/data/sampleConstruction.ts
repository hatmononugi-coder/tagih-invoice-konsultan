import type { ConstructionInvoice, ConstructionProject } from '../types/invoice'
import { sampleCompany } from './sampleProject'

export const sampleConstructionProject: ConstructionProject = {
  template: 'Konstruksi',
  id: 'konstruksi-01',
  companyId: sampleCompany.id,
  packageName: 'Renovasi Kantor Sukamaju',
  location: 'Kota Arunika',
  client: { role: 'Owner', name: 'PT Contoh Sukamaju' },
  contract: {
    type: 'Kontrak',
    number: '02/KON/II/2026',
    date: '2026-02-03',
    value: 22_200_000,
  },
  defaultWorkItems: [
    { description: 'Pengecatan dinding', unit: 'm²', unitPrice: 80_000 },
  ],
}

export const sampleConstructionInvoice: ConstructionInvoice = {
  template: sampleConstructionProject.template,
  id: 'pekerjaan-01',
  projectId: sampleConstructionProject.id,
  invoiceNumber: '002/INV/CRS/II/2026',
  date: '2026-02-28',
  dueDate: '2026-03-14',
  period: { type: 'Termin Progres', installment: 1 },
  status: 'Draft',
  items: sampleConstructionProject.defaultWorkItems.map(item => ({ ...item, volume: '12,5' })),
  ppnRate: '11',
  retention: 50_000,
}
