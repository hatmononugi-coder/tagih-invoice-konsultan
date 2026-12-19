/** Rupiah utuh dalam rentang bilangan bulat aman untuk penyimpanan JSON. */
export type Rupiah = number

/** Teks desimal tanpa pemisah ribuan, misalnya "0,75" atau "3.5". */
export type Decimal = string

export interface CompanyProfile {
  id: string
  name: string
  address: string
  contact?: string
  npwp?: string
  logoDataUrl?: string
  bankAccount: {
    bankName: string
    accountNumber: string
    accountHolder: string
  }
  defaultSignatory: {
    name: string
    position: string
  }
}

export interface Customer {
  id: string
  name: string
  address?: string
  contact?: string
  npwp?: string
}

export interface UnitPrice {
  description: string
  unit: string
  unitPrice: Rupiah
}

export interface CatalogItem extends UnitPrice {
  id: string
  kind: 'Barang' | 'Jasa'
}

export interface UnitPriceItem extends UnitPrice {
  volume: Decimal
}

export interface SalesItem extends UnitPriceItem {
  kind: CatalogItem['kind']
  catalogItemId?: string
}

export interface Contract {
  type: 'Kontrak' | 'SPK'
  number: string
  date: string
  value: Rupiah
}

export interface PersonnelItem {
  position: string
  name: string
  headcount: number
  volumeOB: Decimal
  billingRate: Rupiah
}

export type NonPersonnelItem = UnitPriceItem

interface ProjectBase {
  id: string
  companyId: string
  packageName: string
  location: string
  client: {
    customerId?: string
    role: 'Klien' | 'PPK' | 'Owner'
    name: string
  }
  contract: Contract
}

export interface SupervisionProject extends ProjectBase {
  template: 'Konsultan Pengawas'
  defaultPersonnel: PersonnelItem[]
  defaultNonPersonnel: NonPersonnelItem[]
}

export interface ConstructionProject extends ProjectBase {
  template: 'Konstruksi'
  defaultWorkItems: UnitPrice[]
}

export type Project = SupervisionProject | ConstructionProject

export type BillingPeriod =
  | { type: 'Bulanan/MC'; yearMonth: string }
  | { type: 'Termin Progres'; installment: number }

export type InvoiceStatus = 'Draft' | 'Terkirim' | 'Lunas'

interface BillingOptions {
  /** Tarif dinyatakan dalam persen, misalnya "11" untuk 11%. */
  ppnRate?: Decimal
  advancePayment?: Rupiah
}

export interface GeneralBillingInput extends BillingOptions {
  template: 'Umum'
  items: SalesItem[]
  /** Diskon nominal satu tagihan sebelum PPN. */
  discount?: Rupiah
}

export interface SupervisionBillingInput extends BillingOptions {
  template: 'Konsultan Pengawas'
  personnel: PersonnelItem[]
  nonPersonnel: NonPersonnelItem[]
  pphFinal?: { enabled: boolean; rate?: Decimal }
  retention?: Rupiah
}

export interface ConstructionBillingInput extends BillingOptions {
  template: 'Konstruksi'
  /** Volume per baris hanya mencakup pekerjaan yang ditagih periode ini. */
  items: UnitPriceItem[]
  retention?: Rupiah
}

export type BillingInput = GeneralBillingInput | SupervisionBillingInput | ConstructionBillingInput

interface InvoiceHeader {
  id: string
  invoiceNumber: string
  receiptNumber?: string
  date: string
  dueDate: string
  status: InvoiceStatus
}

export interface GeneralInvoice extends InvoiceHeader, GeneralBillingInput {
  companyId: string
  customerId: string
  documentType: 'Invoice' | 'Faktur Penjualan'
}

interface ProjectInvoiceHeader extends InvoiceHeader {
  projectId: string
  period: BillingPeriod
  bappNumber?: string
  bastNumber?: string
}

export type SupervisionInvoice = ProjectInvoiceHeader & SupervisionBillingInput
export type ConstructionInvoice = ProjectInvoiceHeader & ConstructionBillingInput
export type Invoice = GeneralInvoice | SupervisionInvoice | ConstructionInvoice

export interface BillingResult {
  /** Jumlah per baris barang/jasa atau pekerjaan, mengikuti urutan input. */
  itemAmounts: Rupiah[]
  personnelAmounts: Rupiah[]
  nonPersonnelAmounts: Rupiah[]
  personnelSubtotal: Rupiah
  nonPersonnelSubtotal: Rupiah
  subtotal: Rupiah
  discount: Rupiah
  dpp: Rupiah
  ppnAmount: Rupiah
  grossTotal: Rupiah
  grossTotalInWords: string
  advancePayment: Rupiah
  retention: Rupiah
  amountDue: Rupiah
  pphFinalEstimate: Rupiah | null
}
