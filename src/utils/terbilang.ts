import type { Rupiah } from '../types/invoice'

const units = [
  '', 'satu', 'dua', 'tiga', 'empat', 'lima',
  'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas',
]

const scales = ['', 'ribu', 'juta', 'miliar', 'triliun', 'kuadriliun']

/** Membaca satu kelompok tiga digit, dari 0 sampai 999. */
function spellGroup(value: bigint): string {
  if (value < 12n) return units[Number(value)]!
  if (value < 20n) return `${spellGroup(value - 10n)} belas`
  if (value < 100n) {
    return `${spellGroup(value / 10n)} puluh ${spellGroup(value % 10n)}`.trimEnd()
  }

  const hundreds = value < 200n ? 'seratus' : `${spellGroup(value / 100n)} ratus`
  return `${hundreds} ${spellGroup(value % 100n)}`.trimEnd()
}

export function terbilang(amount: Rupiah): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('Terbilang memerlukan nominal Rupiah utuh, aman, dan tidak negatif.')
  }
  if (amount === 0) return 'nol rupiah'

  let remaining = BigInt(amount)
  const words: string[] = []
  for (const scale of scales) {
    if (remaining === 0n) break
    const group = remaining % 1000n
    remaining /= 1000n
    if (group === 0n) continue

    words.unshift(
      scale === 'ribu' && group === 1n
        ? 'seribu'
        : `${spellGroup(group)} ${scale}`.trimEnd(),
    )
  }
  return `${words.join(' ')} rupiah`
}
