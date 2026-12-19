import { describe, expect, it } from 'vitest'
import { terbilang } from './terbilang'

describe('terbilang dalam Bahasa Indonesia', () => {
  it.each([
    [0, 'nol'],
    [1, 'satu'],
    [10, 'sepuluh'],
    [11, 'sebelas'],
    [12, 'dua belas'],
    [19, 'sembilan belas'],
    [20, 'dua puluh'],
    [75, 'tujuh puluh lima'],
    [100, 'seratus'],
    [101, 'seratus satu'],
    [111, 'seratus sebelas'],
    [214, 'dua ratus empat belas'],
    [999, 'sembilan ratus sembilan puluh sembilan'],
    [1_000, 'seribu'],
    [1_010, 'seribu sepuluh'],
    [1_125, 'seribu seratus dua puluh lima'],
    [11_000, 'sebelas ribu'],
    [100_001, 'seratus ribu satu'],
    [1_000_000, 'satu juta'],
    [7_215_000, 'tujuh juta dua ratus lima belas ribu'],
    [1_000_000_000, 'satu miliar'],
    [2_001_001_001, 'dua miliar satu juta seribu satu'],
    [1_000_000_000_005, 'satu triliun lima'],
    [Number.MAX_SAFE_INTEGER,
      'sembilan kuadriliun tujuh triliun seratus sembilan puluh sembilan miliar ' +
      'dua ratus lima puluh empat juta tujuh ratus empat puluh ribu sembilan ratus sembilan puluh satu'],
  ] as const)('membaca Rp%i', (amount, words) => {
    expect(terbilang(amount)).toBe(`${words} rupiah`)
  })

  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'menolak nominal yang tidak sah (%s)',
    (amount) => {
      expect(() => terbilang(amount)).toThrow(RangeError)
    },
  )
})
