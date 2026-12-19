import { describe, expect, it } from 'vitest'
import { demoSpace, emptySpace, validateWorkspaceImport } from './workspace'

describe('validateWorkspaceImport', () => {
  it('menerima data demo lengkap dengan PPN 11% dan item bawaan proyek', () => {
    const demo = demoSpace()
    const parsed = validateWorkspaceImport(demo)
    expect(parsed.company.logoDataUrl).toBeTruthy()
    expect(parsed.bills.length).toBeGreaterThan(0)
    expect(parsed.jobs.some((j) => j.defaultPersonnel && j.defaultPersonnel.length > 0)).toBe(true)
    expect(parsed.bills.some((b) => b.ppnRate === '11')).toBe(true)
    expect(
      parsed.bills.some(
        (b) => b.template === 'Konsultan Pengawas' && b.pphFinal?.enabled && b.nonPersonnel.length > 0,
      ),
    ).toBe(true)
  })

  it('menerima berkas cadangan lama tanpa field opsional baru', () => {
    const legacy = {
      bills: [],
      customers: [{ id: 'c1', name: 'PT Lama' }],
      catalog: [{ id: 'k1', kind: 'Jasa', description: 'Survey', unit: 'hari', unitPrice: 500_000 }],
      jobs: [{ id: 'j1', name: 'Proyek A', customer: 'PT Lama', contract: '01/SPK', template: 'Konstruksi' }],
      company: {
        id: 'company',
        name: 'CV Lama',
        address: 'Jl. Lama No. 1',
        bankAccount: { bankName: 'Bank A', accountNumber: '123', accountHolder: 'CV Lama' },
        defaultSignatory: { name: 'Budi', position: 'Direktur' },
      },
    }
    expect(validateWorkspaceImport(legacy)).toEqual(legacy)
  })

  it('menerima logoDataUrl PNG, JPEG, dan WebP yang sah', () => {
    const png = emptySpace()
    png.company.logoDataUrl = 'data:image/png;base64,iVBORw0KGgo='
    expect(validateWorkspaceImport(png).company.logoDataUrl).toBe(png.company.logoDataUrl)

    const jpg = emptySpace()
    jpg.company.logoDataUrl = 'data:image/jpeg;base64,/9j/4AAQ='
    expect(validateWorkspaceImport(jpg).company.logoDataUrl).toBe(jpg.company.logoDataUrl)

    const webp = emptySpace()
    webp.company.logoDataUrl = 'data:image/webp;base64,UklGRh4='
    expect(validateWorkspaceImport(webp).company.logoDataUrl).toBe(webp.company.logoDataUrl)
  })

  it('menolak logo SVG atau format tidak dikenal', () => {
    const svg = emptySpace()
    svg.company.logoDataUrl = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
    expect(() => validateWorkspaceImport(svg)).toThrow(/logo/i)
  })

  it('menolak akar JSON yang bukan objek atau struktur tidak lengkap', () => {
    expect(() => validateWorkspaceImport(null)).toThrow(/tidak valid/i)
    expect(() => validateWorkspaceImport([])).toThrow(/tidak valid/i)
    expect(() => validateWorkspaceImport({ bills: [] })).toThrow(/tidak valid/i)
  })

  it('menolak berkas cadangan jika ada tagihan dengan diskon melebihi subtotal', () => {
    const space = emptySpace()
    space.bills = [
      {
        id: 'b1',
        invoiceNumber: 'INV-001',
        customer: 'PT Uji',
        date: '2026-01-10',
        dueDate: '2026-01-24',
        status: 'Draft',
        template: 'Umum',
        documentType: 'Invoice',
        companyId: 'company',
        customerId: 'c1',
        items: [{ kind: 'Barang', description: 'Buku', unit: 'pcs', volume: '1', unitPrice: 100_000 }],
        discount: 200_000,
        ppnRate: '11',
      },
    ]
    expect(() => validateWorkspaceImport(space)).toThrow(/Diskon/i)
  })

  it('menolak item bawaan proyek yang tidak valid', () => {
    const badPersonnel = emptySpace()
    badPersonnel.jobs = [
      {
        id: 'j1',
        name: 'Supervisi',
        customer: 'PT Uji',
        contract: '01/SPK',
        template: 'Konsultan Pengawas',
        defaultPersonnel: [
          { position: 'Lead', name: 'Andi', headcount: 1, volumeOB: '1', billingRate: 100.5 },
        ],
      },
    ]
    expect(() => validateWorkspaceImport(badPersonnel)).toThrow(/personel/i)

    const badWork = emptySpace()
    badWork.jobs = [
      {
        id: 'j2',
        name: 'Gedung',
        customer: 'PT Uji',
        contract: '02/SPK',
        template: 'Konstruksi',
        defaultWorkItems: [
          { description: 'Cat', unit: 'm²', volume: '2', unitPrice: -5000 },
        ],
      },
    ]
    expect(() => validateWorkspaceImport(badWork)).toThrow(/pekerjaan/i)
  })
})
