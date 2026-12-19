import { describe, expect, it } from 'vitest'
import { sampleConstructionInvoice, sampleConstructionProject } from '../data/sampleConstruction'
import { sampleCatalogItem, sampleCustomer, sampleGeneralInvoice } from '../data/sampleGeneral'
import type { GeneralInvoice } from '../types/invoice'
import { calculateBilling } from './billing'

describe('templat Umum', () => {
  it('menggabungkan barang dan jasa tanpa data proyek atau termin', () => {
    expect(sampleGeneralInvoice.customerId).toBe(sampleCustomer.id)
    expect(sampleGeneralInvoice).not.toHaveProperty('projectId')
    expect(sampleGeneralInvoice).not.toHaveProperty('period')
    expect(sampleGeneralInvoice.items[0]?.catalogItemId).toBe(sampleCatalogItem.id)
    expect(calculateBilling(sampleGeneralInvoice)).toEqual({
      itemAmounts: [300_000, 150_000],
      personnelAmounts: [],
      nonPersonnelAmounts: [],
      personnelSubtotal: 0,
      nonPersonnelSubtotal: 0,
      subtotal: 450_000,
      discount: 50_000,
      dpp: 400_000,
      ppnAmount: 44_000,
      grossTotal: 444_000,
      grossTotalInWords: 'empat ratus empat puluh empat ribu rupiah',
      advancePayment: 100_000,
      retention: 0,
      amountDue: 344_000,
      pphFinalEstimate: null,
    })
  })

  it('menghasilkan angka yang sama untuk Invoice dan Faktur Penjualan', () => {
    const invoice: GeneralInvoice = { ...sampleGeneralInvoice, documentType: 'Invoice' }
    expect(calculateBilling(invoice)).toEqual(calculateBilling(sampleGeneralInvoice))
  })

  it('memakai harga manual dan membulatkan per baris sebelum menjumlahkan', () => {
    const result = calculateBilling({
      template: 'Umum',
      items: [
        { kind: 'Barang', description: 'Kain', unit: 'm', volume: '0,29', unitPrice: 50 },
        { kind: 'Jasa', description: 'Potong', unit: 'jam', volume: '1.005', unitPrice: 100 },
      ],
      ppnRate: '0',
    })
    expect(result.itemAmounts).toEqual([15, 101])
    expect(result.discount).toBe(0)
    expect(result.dpp).toBe(116)
    expect(result.amountDue).toBe(116)
  })

  it('menghasilkan tagihan nol saat diskon sama dengan subtotal', () => {
    const result = calculateBilling({ ...sampleGeneralInvoice, discount: 450_000, advancePayment: 0 })
    expect(result).toMatchObject({
      dpp: 0, ppnAmount: 0, amountDue: 0, grossTotalInWords: 'nol rupiah',
    })
  })

  it.each([-1, 0.5, 450_001])('menolak diskon tidak sah sebesar %s', (discount) => {
    expect(() => calculateBilling({ ...sampleGeneralInvoice, discount })).toThrow(/Diskon/)
  })
})

describe('templat Konstruksi', () => {
  it('menagih volume termin berjalan dengan retensi setelah PPN', () => {
    expect(sampleConstructionInvoice.projectId).toBe(sampleConstructionProject.id)
    expect(calculateBilling(sampleConstructionInvoice)).toEqual({
      itemAmounts: [1_000_000],
      personnelAmounts: [],
      nonPersonnelAmounts: [],
      personnelSubtotal: 0,
      nonPersonnelSubtotal: 0,
      subtotal: 1_000_000,
      discount: 0,
      dpp: 1_000_000,
      ppnAmount: 110_000,
      grossTotal: 1_110_000,
      grossTotalInWords: 'satu juta seratus sepuluh ribu rupiah',
      advancePayment: 0,
      retention: 50_000,
      amountDue: 1_060_000,
      pphFinalEstimate: null,
    })
  })

  it('menjumlahkan beberapa pekerjaan dan memotong uang muka serta retensi', () => {
    const result = calculateBilling({
      template: 'Konstruksi',
      items: [
        ...sampleConstructionInvoice.items,
        { description: 'Plesteran', unit: 'm²', volume: '5.25', unitPrice: 40_000 },
      ],
      advancePayment: 100_000,
      retention: 60_500,
    })
    expect(result.itemAmounts).toEqual([1_000_000, 210_000])
    expect(result.dpp).toBe(1_210_000)
    expect(result.grossTotal).toBe(1_343_100)
    expect(result.amountDue).toBe(1_182_600)
  })
})
