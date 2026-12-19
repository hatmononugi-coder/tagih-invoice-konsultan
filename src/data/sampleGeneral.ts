import type { CatalogItem, Customer, GeneralInvoice } from '../types/invoice'
import { sampleCompany } from './sampleProject'

export const sampleCustomer: Customer = {
  id: 'pelanggan-01',
  name: 'CV Contoh Mandiri',
  address: 'Jalan Melati No. 8, Kota Arunika',
}

export const sampleCatalogItem: CatalogItem = {
  id: 'barang-01',
  kind: 'Barang',
  description: 'Paket cetak gambar teknik',
  unit: 'paket',
  unitPrice: 150_000,
}

export const sampleGeneralInvoice: GeneralInvoice = {
  template: 'Umum',
  documentType: 'Faktur Penjualan',
  id: 'penjualan-01',
  companyId: sampleCompany.id,
  customerId: sampleCustomer.id,
  invoiceNumber: '001/FP/CRS/II/2026',
  date: '2026-02-01',
  dueDate: '2026-02-15',
  status: 'Draft',
  items: [
    {
      catalogItemId: sampleCatalogItem.id,
      kind: sampleCatalogItem.kind,
      description: sampleCatalogItem.description,
      unit: sampleCatalogItem.unit,
      unitPrice: sampleCatalogItem.unitPrice,
      volume: '2',
    },
    {
      kind: 'Jasa',
      description: 'Penyuntingan gambar teknik',
      unit: 'jam',
      unitPrice: 100_000,
      volume: '1,5',
    },
  ],
  discount: 50_000,
  ppnRate: '11',
  advancePayment: 100_000,
}
