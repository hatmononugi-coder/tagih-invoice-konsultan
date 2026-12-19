import type {
  BillingInput, BillingResult, Decimal, PersonnelItem, Rupiah, UnitPriceItem,
} from '../types/invoice'
import { terbilang } from './terbilang'

export const DEFAULT_PPN_RATE = '11'
export const DEFAULT_PPH_FINAL_RATE = '3,5'

function integer(value: number, field: string): bigint {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} harus berupa bilangan bulat aman dan tidak negatif.`)
  }
  return BigInt(value)
}

/** Hanya hasil akhir yang dikonversi ke bilangan bulat untuk JSON. */
function toRupiah(value: bigint): Rupiah {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('Nominal Rupiah melampaui batas bilangan bulat aman.')
  }
  return Number(value)
}

/** Mengalikan dengan pecahan eksak, lalu membulatkan Rp0,50 ke atas sekali saja. */
function multiplyAndRound(base: bigint, factor: Decimal, unit: 'volume' | 'persen'): bigint {
  if (typeof factor !== 'string' || !/^\d+(?:[.,]\d+)?$/.test(factor)) {
    throw new RangeError(`Nilai ${unit} harus berupa teks desimal nonnegatif tanpa pemisah ribuan.`)
  }

  const [whole, fraction = ''] = factor.split(/[.,]/)
  const numerator = BigInt(whole + fraction)
  const denominator = 10n ** BigInt(fraction.length) * (unit === 'persen' ? 100n : 1n)
  return (base * numerator + denominator / 2n) / denominator
}

function personnelAmount(item: PersonnelItem): bigint {
  const count = integer(item.headcount, 'Jumlah orang')
  const rate = integer(item.billingRate, 'Billing rate')
  return multiplyAndRound(count * rate, item.volumeOB, 'volume')
}

function unitAmount(item: UnitPriceItem): bigint {
  return multiplyAndRound(integer(item.unitPrice, 'Harga satuan'), item.volume, 'volume')
}

function sum(amounts: bigint[]): bigint {
  return amounts.reduce((total, amount) => total + amount, 0n)
}

export function calculateBilling(input: BillingInput): BillingResult {
  const supervision = input.template === 'Konsultan Pengawas'
  const personnelAmounts = supervision ? input.personnel.map(personnelAmount) : []
  const nonPersonnelAmounts = supervision ? input.nonPersonnel.map(unitAmount) : []
  const itemAmounts = supervision ? [] : input.items.map(unitAmount)
  const personnelSubtotal = sum(personnelAmounts)
  const nonPersonnelSubtotal = sum(nonPersonnelAmounts)
  const subtotal = personnelSubtotal + nonPersonnelSubtotal + sum(itemAmounts)

  const discount = input.template === 'Umum' ? integer(input.discount ?? 0, 'Diskon') : 0n
  if (discount > subtotal) {
    throw new RangeError('Diskon tidak boleh melebihi subtotal.')
  }
  const dpp = subtotal - discount
  const ppn = multiplyAndRound(dpp, input.ppnRate ?? DEFAULT_PPN_RATE, 'persen')
  const gross = dpp + ppn
  const grossTotal = toRupiah(gross)
  const advance = integer(input.advancePayment ?? 0, 'Potongan uang muka')
  const retention = input.template === 'Umum' ? 0n : integer(input.retention ?? 0, 'Retensi')
  if (advance + retention > gross) {
    throw new RangeError('Jumlah uang muka dan retensi melebihi total bruto.')
  }

  // Estimasi PPh hanya untuk catatan, tanpa mengurangi tagihan.
  const pphFinalEstimate = supervision && input.pphFinal?.enabled
    ? toRupiah(multiplyAndRound(dpp, input.pphFinal.rate ?? DEFAULT_PPH_FINAL_RATE, 'persen'))
    : null

  return {
    itemAmounts: itemAmounts.map(toRupiah),
    personnelAmounts: personnelAmounts.map(toRupiah),
    nonPersonnelAmounts: nonPersonnelAmounts.map(toRupiah),
    personnelSubtotal: toRupiah(personnelSubtotal),
    nonPersonnelSubtotal: toRupiah(nonPersonnelSubtotal),
    subtotal: toRupiah(subtotal),
    discount: toRupiah(discount),
    dpp: toRupiah(dpp),
    ppnAmount: toRupiah(ppn),
    grossTotal,
    grossTotalInWords: terbilang(grossTotal),
    advancePayment: toRupiah(advance),
    retention: toRupiah(retention),
    amountDue: toRupiah(gross - advance - retention),
    pphFinalEstimate,
  }
}

export interface LedgerRow {
  status: 'Draft' | 'Terkirim' | 'Lunas'
  amountDue: Rupiah
}

/** Invoice lewat tempo tetap termasuk Terkirim sampai dilunasi. */
export function summarizeBilling(rows: LedgerRow[]) {
  let paid = 0n
  let pending = 0n
  for (const row of rows) {
    if (row.status === 'Lunas') paid += integer(row.amountDue, 'Pembayaran')
    if (row.status === 'Terkirim') pending += integer(row.amountDue, 'Piutang')
  }
  return { total: toRupiah(paid + pending), paid: toRupiah(paid), pending: toRupiah(pending) }
}
