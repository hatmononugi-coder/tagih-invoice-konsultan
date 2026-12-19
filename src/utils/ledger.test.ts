import { it, expect } from 'vitest'
import { calculateBilling, summarizeBilling } from './billing'
import { sampleConstructionInvoice } from '../data/sampleConstruction'

it('memisahkan pembayaran dan piutang, tanpa menghitung draf', () => {
  expect(
    summarizeBilling([
      { status: 'Draft', amountDue: 900_000 },
      { status: 'Lunas', amountDue: 1_060_000 },
      { status: 'Terkirim', amountDue: 344_000 },
      { status: 'Terkirim', amountDue: 7_215_000 },
    ]),
  ).toEqual({ total: 8_619_000, paid: 1_060_000, pending: 7_559_000 })
})
it('menghasilkan nol untuk periode kosong', () => {
  expect(summarizeBilling([])).toEqual({ total: 0, paid: 0, pending: 0 })
})
it('menolak total di luar batas presisi', () => {
  expect(() =>
    summarizeBilling([
      { status: 'Lunas', amountDue: Number.MAX_SAFE_INTEGER },
      { status: 'Terkirim', amountDue: 1 },
    ]),
  ).toThrow(RangeError)
})
it('menolak potongan gabungan yang lebih besar dari bruto', () => {
  expect(() => calculateBilling({ ...sampleConstructionInvoice, advancePayment: 1_060_001 })).toThrow(
    /bruto/,
  )
})
