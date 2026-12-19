import { describe, expect, it } from 'vitest'
import { sampleCompany, sampleInvoice, sampleProject } from '../data/sampleProject'
import type { NonPersonnelItem, PersonnelItem, SupervisionBillingInput } from '../types/invoice'
import { calculateBilling } from './billing'

function personnel(volumeOB: string, billingRate: number, headcount = 1): PersonnelItem {
  return { position: 'Pengawas', name: 'Dian', headcount, volumeOB, billingRate }
}

function expense(volume: string, unitPrice: number): NonPersonnelItem {
  return { description: 'Sewa alat', unit: 'hari', volume, unitPrice }
}

const empty: SupervisionBillingInput = {
  template: 'Konsultan Pengawas', personnel: [], nonPersonnel: [],
}

describe('contoh proyek supervisi', () => {
  it('menghitung seluruh rincian tagihan sesuai contoh PRD', () => {
    expect(sampleProject.companyId).toBe(sampleCompany.id)
    expect(sampleInvoice.projectId).toBe(sampleProject.id)
    expect(calculateBilling(sampleInvoice)).toEqual({
      itemAmounts: [],
      discount: 0,
      personnelAmounts: [6_000_000],
      nonPersonnelAmounts: [500_000],
      personnelSubtotal: 6_000_000,
      nonPersonnelSubtotal: 500_000,
      subtotal: 6_500_000,
      dpp: 6_500_000,
      ppnAmount: 715_000,
      grossTotal: 7_215_000,
      grossTotalInWords: 'tujuh juta dua ratus lima belas ribu rupiah',
      advancePayment: 0,
      retention: 0,
      amountDue: 7_215_000,
      pphFinalEstimate: 227_500,
    })
  })

  it('memisahkan item invoice dari item bawaan proyek dan menjaga input tetap utuh', () => {
    expect(sampleInvoice.personnel[0]).not.toBe(sampleProject.defaultPersonnel[0])
    expect(sampleInvoice.nonPersonnel[0]).not.toBe(sampleProject.defaultNonPersonnel[0])
    const original = structuredClone(sampleInvoice)
    const result = calculateBilling(sampleInvoice)
    expect(sampleInvoice).toEqual(original)
    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
  })
})

describe('rincian biaya dan presisi Rupiah', () => {
  it('menjumlahkan banyak baris dengan OB desimal, jumlah orang, dan satuan berbeda', () => {
    const result = calculateBilling({
      template: 'Konsultan Pengawas',
      personnel: [personnel('0,25', 4_000_000, 2), personnel('0.75', 6_000_000)],
      nonPersonnel: [expense('1,5', 125_000), expense('3', 50_000)],
    })
    expect(result).toMatchObject({
      personnelAmounts: [2_000_000, 4_500_000],
      nonPersonnelAmounts: [187_500, 150_000],
      personnelSubtotal: 6_500_000,
      nonPersonnelSubtotal: 337_500,
      subtotal: 6_837_500,
      dpp: 6_837_500,
    })
  })

  it('membulatkan per baris setelah mengalikan jumlah orang, sebelum menjumlahkan', () => {
    const result = calculateBilling({
      template: 'Konsultan Pengawas',
      personnel: [personnel('0,49', 1, 3), personnel('0,5', 1, 2)],
      nonPersonnel: [expense('0.5', 1), expense('0.5', 1)],
    })
    expect(result.personnelAmounts).toEqual([1, 1])
    expect(result.nonPersonnelAmounts).toEqual([1, 1])
    expect(result.subtotal).toBe(4)
  })

  it.each([
    ['0', 1_000, 0],
    ['0,49999999999999999999', 1, 0],
    ['0.50000000000000000000', 1, 1],
    ['0,51', 1, 1],
    ['0.29', 50, 15],
    ['1,005', 100, 101],
    ['0.125', 1_000, 125],
  ] as const)('menghitung volume %s × Rp%i menjadi Rp%i', (volume, price, expected) => {
    const result = calculateBilling({ ...empty, nonPersonnel: [expense(volume, price)] })
    expect(result.nonPersonnelSubtotal).toBe(expected)
  })

  it('mempertahankan presisi saat hasil antara melampaui batas bilangan bulat aman', () => {
    const result = calculateBilling({
      ...empty,
      personnel: [personnel('0.01', 9_007_199_254_740_991, 3)],
    })
    expect(result.personnelSubtotal).toBe(270_215_977_642_230)
    expect(result.ppnAmount).toBe(29_723_757_540_645)
    expect(result.grossTotal).toBe(299_939_735_182_875)
  })

  it('menghasilkan nol untuk draf tanpa rincian', () => {
    expect(calculateBilling(empty)).toEqual({
      itemAmounts: [],
      discount: 0,
      personnelAmounts: [],
      nonPersonnelAmounts: [],
      personnelSubtotal: 0,
      nonPersonnelSubtotal: 0,
      subtotal: 0,
      dpp: 0,
      ppnAmount: 0,
      grossTotal: 0,
      grossTotalInWords: 'nol rupiah',
      advancePayment: 0,
      retention: 0,
      amountDue: 0,
      pphFinalEstimate: null,
    })
  })
})

describe('pajak dan potongan', () => {
  it('menggunakan PPN 11% dan menonaktifkan catatan PPh secara default', () => {
    const result = calculateBilling({ ...empty, nonPersonnel: [expense('1', 500_000)] })
    expect(result.ppnAmount).toBe(55_000)
    expect(result.grossTotal).toBe(555_000)
    expect(result.pphFinalEstimate).toBeNull()
  })

  it('menerima tarif PPN dan PPh kustom dengan koma atau titik', () => {
    const result = calculateBilling({
      ...sampleInvoice, ppnRate: '12,5', pphFinal: { enabled: true, rate: '2.75' },
    })
    expect(result.ppnAmount).toBe(812_500)
    expect(result.pphFinalEstimate).toBe(178_750)
    expect(result.grossTotal).toBe(7_312_500)
    expect(result.amountDue).toBe(7_312_500)
  })

  it('menghormati tarif nol untuk kedua pajak', () => {
    const result = calculateBilling({
      ...sampleInvoice, ppnRate: '0', pphFinal: { enabled: true, rate: '0' },
    })
    expect(result.ppnAmount).toBe(0)
    expect(result.pphFinalEstimate).toBe(0)
    expect(result.amountDue).toBe(6_500_000)
  })

  it('membulatkan pajak secara terpisah dan memakai tarif awal PPh 3,5%', () => {
    const result = calculateBilling({
      ...empty, nonPersonnel: [expense('1', 100)], ppnRate: '12.5', pphFinal: { enabled: true },
    })
    expect(result.ppnAmount).toBe(13)
    expect(result.pphFinalEstimate).toBe(4)
    expect(result.amountDue).toBe(113)
  })

  it('menyembunyikan estimasi PPh tanpa mengubah komponen tagihan lainnya', () => {
    const active = calculateBilling(sampleInvoice)
    const inactive = calculateBilling({ ...sampleInvoice, pphFinal: { enabled: false, rate: '3,5' } })
    expect(inactive).toEqual({ ...active, pphFinalEstimate: null })
  })

  it.each([
    [1_000_000, 0, 6_215_000],
    [0, 325_000, 6_890_000],
    [1_000_000, 325_000, 5_890_000],
    [7_215_000, 0, 0],
  ])('memotong uang muka %i dan retensi %i setelah bruto', (advancePayment, retention, due) => {
    const result = calculateBilling({ ...sampleInvoice, advancePayment, retention })
    expect(result).toMatchObject({
      dpp: 6_500_000,
      ppnAmount: 715_000,
      pphFinalEstimate: 227_500,
      grossTotal: 7_215_000,
      grossTotalInWords: 'tujuh juta dua ratus lima belas ribu rupiah',
      advancePayment,
      retention,
      amountDue: due,
    })
  })
})

describe('validasi input dan batas nominal', () => {
  it.each(['', '-1', '1e2', '1,2.3', '3,', '1.000,50', 'NaN'])(
    'menolak volume tidak valid "%s"',
    (volume) => {
      expect(() => calculateBilling({ ...empty, nonPersonnel: [expense(volume, 1)] })).toThrow(RangeError)
    },
  )

  it.each([
    ['jumlah orang pecahan', { personnel: [personnel('1', 100, 1.5)] }],
    ['billing rate negatif', { personnel: [personnel('1', -1)] }],
    ['harga satuan pecahan', { nonPersonnel: [expense('1', 1.5)] }],
    ['harga di luar rentang aman', { nonPersonnel: [expense('1', Number.MAX_SAFE_INTEGER + 1)] }],
    ['tarif PPN negatif', { ppnRate: '-11' }],
    ['tarif PPh tidak valid', { pphFinal: { enabled: true, rate: '3,5%' } }],
    ['uang muka negatif', { advancePayment: -1 }],
    ['retensi pecahan', { retention: 0.5 }],
    ['bruto di luar rentang aman', { nonPersonnel: [expense('1', Number.MAX_SAFE_INTEGER)] }],
  ] satisfies [string, Partial<SupervisionBillingInput>][])('menolak %s', (_, input) => {
    expect(() => calculateBilling({ ...empty, ...input })).toThrow(RangeError)
  })
})
