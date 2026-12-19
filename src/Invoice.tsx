import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Plus,
  Trash2,
  X,
  Printer,
  Pencil,
  Save,
  Eye,
  FileText,
  Building2,
  Package,
  ChevronRight,
  DraftingCompass,
  HardHat,
  SlidersHorizontal,
} from 'lucide-react'
import {
  type Bill,
  type Workspace,
  fresh,
  templates,
  formatLongDate,
  formatPeriodLabel,
  capitalize,
  money,
} from './workspace'
import { calculateBilling } from './utils/billing'
import { terbilang } from './utils/terbilang'
import type { BillingResult, InvoiceStatus, UnitPriceItem } from './types/invoice'

const toInt = (raw: string) => Math.max(0, Math.round(Number(raw) || 0))

export function Modal({
  children,
  title,
  close,
  wide = false,
}: {
  children: ReactNode
  title: string
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <header>
          <h2>{title}</h2>
          <button className="icon" aria-label="Tutup" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function Summary({ r }: { r: BillingResult }) {
  return (
    <div className="summary">
      <div>
        Subtotal <b>{money(r.subtotal)}</b>
      </div>
      {r.discount > 0 && (
        <div>
          Diskon <b>− {money(r.discount)}</b>
        </div>
      )}
      <div>
        DPP <b>{money(r.dpp)}</b>
      </div>
      <div>
        PPN <b>{money(r.ppnAmount)}</b>
      </div>
      {r.advancePayment > 0 && (
        <div>
          Uang muka <b>− {money(r.advancePayment)}</b>
        </div>
      )}
      {r.retention > 0 && (
        <div>
          Retensi <b>− {money(r.retention)}</b>
        </div>
      )}
      <div className="sum-final">
        Total tagihan <b>{money(r.amountDue)}</b>
      </div>
      {r.pphFinalEstimate !== null && <small>Estimasi PPh Final {money(r.pphFinalEstimate)}</small>}
    </div>
  )
}
export function Editor({
  bill,
  space,
  save,
  settings,
  close,
}: {
  bill: Bill
  space: Workspace
  settings: () => void
  save: (b: Bill) => void
  close: () => void
}) {
  const [b, set] = useState<Bill>(() => structuredClone(bill))
  const [mobilePreview, view] = useState(false)
  const [doc, select] = useState('Tagihan')
  const variants = useRef<Partial<Record<Bill['template'], Bill>>>({})
  const editing = space.bills.some((other) => other.id === b.id)
  function switchTo(template: Bill['template']) {
    if (template === b.template) return
    variants.current[b.template] = b
    const next = variants.current[template] ?? fresh(template, space.bills)
    set({
      ...next,
      id: b.id,
      invoiceNumber: b.invoiceNumber,
      customer: b.customer,
      date: b.date,
      dueDate: b.dueDate,
      status: b.status,
      receiptNumber: b.receiptNumber,
    })
    warn('')
    select('Tagihan')
  }
  const [error, warn] = useState('')
  const patch = (fields: Partial<Bill>) => {
    set({ ...b, ...fields } as Bill)
    warn('')
  }
  const sup = b.template === 'Konsultan Pengawas'
  const general = b.template === 'Umum'
  const lines = sup ? b.nonPersonnel : b.items
  const setLines = (items: UnitPriceItem[]) => {
    if (sup) patch({ nonPersonnel: items })
    else if (general) patch({ items: items.map((item) => ({ kind: 'Barang' as const, ...item })) })
    else patch({ items })
  }
  let result: BillingResult | undefined
  let invalid = ''
  try {
    result = calculateBilling(b)
  } catch (e) {
    invalid = (e as Error).message
  }
  return (
    <main className={'generator ' + (mobilePreview ? 'show-paper' : '')}>
      <div className="page-heading">
        <h1>{editing ? 'Edit Invoice' : 'Buat Invoice'}</h1>
        <div className="actions">
          <button className="btn flip" onClick={() => view(!mobilePreview)}>
            {mobilePreview ? <Pencil size={16} /> : <Eye size={16} />}
            {mobilePreview ? 'Edit' : 'Pratinjau'}
          </button>
          <button className="btn" disabled={!result} onClick={() => window.print()}>
            <Printer size={16} />
            Cetak / PDF
          </button>
          <button className="btn primary" type="submit" form="invoice-form" onClick={() => view(false)}>
            <Save size={16} />
            Simpan<span className="suffix"> Invoice</span>
          </button>
        </div>
      </div>
      <div className="studio">
        <form
          id="invoice-form"
          className="panel"
          onSubmit={(e) => {
            e.preventDefault()
            if (invalid) return
            if (!b.customer.trim() || !b.invoiceNumber.trim())
              return warn('Lengkapi nomor invoice dan pelanggan.')
            if (
              space.bills.some(
                (other) =>
                  other.id !== b.id &&
                  other.invoiceNumber.toLowerCase() === b.invoiceNumber.trim().toLowerCase(),
              )
            )
              return warn('Nomor invoice sudah digunakan.')
            if (b.date > b.dueDate)
              return warn('Jatuh tempo harus sama dengan atau setelah tanggal invoice.')
            if (b.status !== 'Draft' && !lines.length && !(sup && b.personnel.length))
              return warn('Tambahkan minimal satu rincian.')
            save({ ...b, invoiceNumber: b.invoiceNumber.trim(), customer: b.customer.trim() })
          }}
        >
          <div className="pad">
            {!editing && (
              <div className="template-tabs">
                {templates.map((t, i) => {
                  const Icon = [FileText, DraftingCompass, HardHat][i]!
                  return (
                    <button
                      type="button"
                      key={t}
                      aria-pressed={t === b.template}
                      onClick={() => switchTo(t)}
                    >
                      <Icon size={16} />
                      {t === 'Konsultan Pengawas' ? 'Konsultan' : t}
                    </button>
                  )
                })}
              </div>
            )}
            <button type="button" className="issuer" onClick={settings}>
              <Building2 size={17} />
              {space.company.name || 'Lengkapi profil usaha'}
              <ChevronRight size={15} />
            </button>
            <h3>
              <FileText size={17} />
              Detail invoice
            </h3>
            <div className="fields">
              <label>
                Nomor invoice
                <input
                  required
                  value={b.invoiceNumber}
                  onChange={(e) => patch({ invoiceNumber: e.target.value })}
                />
              </label>
              <label>
                Pelanggan
                <input
                  required
                  list="clients"
                  placeholder="Pilih atau ketik nama"
                  value={b.customer}
                  onChange={(e) => patch({ customer: e.target.value })}
                />
              </label>
              <datalist id="clients">
                {space.customers.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
              <label>
                Status
                <select
                  value={b.status}
                  onChange={(e) => patch({ status: e.target.value as InvoiceStatus })}
                >
                  {['Draft', 'Terkirim', 'Lunas'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Tanggal invoice
                <input
                  type="date"
                  required
                  value={b.date}
                  onChange={(e) => patch({ date: e.target.value })}
                />
              </label>
              <label>
                Jatuh tempo
                <input
                  type="date"
                  required
                  value={b.dueDate}
                  onChange={(e) => patch({ dueDate: e.target.value })}
                />
              </label>
              <label>
                No. kwitansi
                <input
                  value={b.receiptNumber ?? ''}
                  placeholder="Opsional"
                  onChange={(e) => patch({ receiptNumber: e.target.value })}
                />
              </label>
              {general ? (
                <label>
                  Judul dokumen
                  <select
                    value={b.documentType}
                    onChange={(e) => patch({ documentType: e.target.value as typeof b.documentType })}
                  >
                    <option>Invoice</option>
                    <option>Faktur Penjualan</option>
                  </select>
                </label>
              ) : (
                <>
                  <label>
                    Proyek
                    <input
                      required
                      list="jobs"
                      placeholder="Pilih atau ketik proyek"
                      value={b.project}
                      onChange={(e) => {
                        const job = space.jobs.find(
                          (j) => j.name === e.target.value && j.template === b.template,
                        )
                        if (job && e.target.value !== b.project) {
                          if (b.template === 'Konsultan Pengawas') {
                            patch({
                              project: e.target.value,
                              projectId: job.id,
                              contract: job.contract,
                              customer: job.customer,
                              ...(job.defaultPersonnel?.length
                                ? { personnel: structuredClone(job.defaultPersonnel) }
                                : {}),
                              ...(job.defaultNonPersonnel?.length
                                ? { nonPersonnel: structuredClone(job.defaultNonPersonnel) }
                                : {}),
                            })
                          } else if (b.template === 'Konstruksi') {
                            patch({
                              project: e.target.value,
                              projectId: job.id,
                              contract: job.contract,
                              customer: job.customer,
                              ...(job.defaultWorkItems?.length
                                ? { items: structuredClone(job.defaultWorkItems) }
                                : {}),
                            })
                          }
                        } else {
                          patch({
                            project: e.target.value,
                            ...(job ? { contract: job.contract, customer: job.customer, projectId: job.id } : {}),
                          })
                        }
                      }}
                    />
                  </label>
                  <datalist id="jobs">
                    {space.jobs
                      .filter((j) => j.template === b.template)
                      .map((j) => (
                        <option key={j.id} value={j.name} />
                      ))}
                  </datalist>
                  <label>
                    Nomor kontrak / SPK
                    <input
                      value={b.contract ?? ''}
                      onChange={(e) => patch({ contract: e.target.value })}
                    />
                  </label>
                  <label>
                    No. BAPP / BAST
                    <input
                      value={b.bappNumber ?? ''}
                      onChange={(e) => patch({ bappNumber: e.target.value })}
                    />
                  </label>
                  <label>
                    Penagihan
                    <select
                      value={b.period.type}
                      onChange={(e) =>
                        patch({
                          period:
                            e.target.value === 'Bulanan/MC'
                              ? { type: 'Bulanan/MC', yearMonth: b.date.slice(0, 7) }
                              : { type: 'Termin Progres', installment: 1 },
                        })
                      }
                    >
                      <option>Bulanan/MC</option>
                      <option>Termin Progres</option>
                    </select>
                  </label>
                  {b.period.type === 'Bulanan/MC' ? (
                    <label>
                      Bulan
                      <input
                        required
                        type="month"
                        value={b.period.yearMonth}
                        onChange={(e) =>
                          patch({ period: { type: 'Bulanan/MC', yearMonth: e.target.value } })
                        }
                      />
                    </label>
                  ) : (
                    <label>
                      Termin ke
                      <input
                        type="number"
                        required
                        min={1}
                        value={b.period.installment}
                        onChange={(e) =>
                          patch({ period: { type: 'Termin Progres', installment: +e.target.value } })
                        }
                      />
                    </label>
                  )}
                </>
              )}
            </div>
            {sup && (
              <>
                <h3>
                  <Package size={17} />
                  Biaya personel
                </h3>
                {b.personnel.map((p, i) => {
                  const update = (v: Partial<typeof p>) =>
                    patch({ personnel: b.personnel.map((r, j) => (j === i ? { ...r, ...v } : r)) })
                  return (
                    <div className="line people" key={i}>
                      <label>
                        Jabatan
                        <input
                          required
                          value={p.position}
                          onChange={(e) => update({ position: e.target.value })}
                        />
                      </label>
                      <label>
                        Nama
                        <input
                          required
                          value={p.name}
                          onChange={(e) => update({ name: e.target.value })}
                        />
                      </label>
                      <label>
                        Orang
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={p.headcount || ''}
                          onChange={(e) => update({ headcount: toInt(e.target.value) })}
                        />
                      </label>
                      <label>
                        OB
                        <input
                          required
                          inputMode="decimal"
                          value={p.volumeOB}
                          onChange={(e) => update({ volumeOB: e.target.value })}
                        />
                      </label>
                      <label>
                        Tarif / OB (Rp)
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={p.billingRate || ''}
                          onChange={(e) => update({ billingRate: toInt(e.target.value) })}
                        />
                      </label>
                      <button
                        className="icon"
                        type="button"
                        aria-label="Hapus personel"
                        onClick={() => patch({ personnel: b.personnel.filter((_, j) => j !== i) })}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )
                })}
                <button
                  type="button"
                  className="link"
                  onClick={() =>
                    patch({
                      personnel: [
                        ...b.personnel,
                        { name: '', position: '', headcount: 1, volumeOB: '1', billingRate: 0 },
                      ],
                    })
                  }
                >
                  <Plus size={15} />
                  Tambah personel
                </button>
              </>
            )}
            <h3>
              <Package size={17} />
              {sup ? 'Biaya non-personel' : general ? 'Barang & jasa' : 'Rincian pekerjaan'}
            </h3>
            <datalist id="products">
              {space.catalog.map((c) => (
                <option key={c.id} value={c.description} />
              ))}
            </datalist>
            {lines.map((item, i) => {
              const update = (v: Partial<UnitPriceItem> & { kind?: 'Barang' | 'Jasa' }) =>
                setLines(lines.map((r, j) => (j === i ? { ...r, ...v } : r)))
              return (
                <div className={'line ' + (general ? 'sales' : '')} key={i}>
                  {general && (
                    <label>
                      Jenis
                      <select
                        value={b.items[i]?.kind}
                        onChange={(e) => update({ kind: e.target.value as 'Barang' | 'Jasa' })}
                      >
                        <option>Barang</option>
                        <option>Jasa</option>
                      </select>
                    </label>
                  )}
                  <label>
                    Uraian
                    <input
                      list="products"
                      required
                      placeholder="Nama item"
                      value={item.description}
                      onChange={(e) => {
                        const c = space.catalog.find((c) => c.description === e.target.value)
                        update(
                          c
                            ? {
                                description: c.description,
                                unit: c.unit,
                                unitPrice: c.unitPrice,
                                kind: c.kind,
                              }
                            : { description: e.target.value },
                        )
                      }}
                    />
                  </label>
                  <label>
                    Volume
                    <input
                      inputMode="decimal"
                      required
                      value={item.volume}
                      onChange={(e) => update({ volume: e.target.value })}
                    />
                  </label>
                  <label>
                    Satuan
                    <input
                      required
                      value={item.unit}
                      onChange={(e) => update({ unit: e.target.value })}
                    />
                  </label>
                  <label>
                    Harga satuan (Rp)
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={item.unitPrice || ''}
                      onChange={(e) => update({ unitPrice: toInt(e.target.value) })}
                    />
                  </label>
                  <button
                    className="icon"
                    type="button"
                    aria-label="Hapus baris"
                    onClick={() => setLines(lines.filter((_, j) => i !== j))}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            })}
            <button
              type="button"
              className="link"
              onClick={() =>
                setLines([...lines, { description: '', volume: '1', unit: 'unit', unitPrice: 0 }])
              }
            >
              <Plus size={15} />
              Tambah baris
            </button>
            <h3>
              <SlidersHorizontal size={17} />
              Pajak dan potongan
            </h3>
            <div className="billing-options">
              <div className="fields">
                <label>
                  PPN (%)
                  <input
                    inputMode="decimal"
                    value={b.ppnRate}
                    onChange={(e) => patch({ ppnRate: e.target.value })}
                  />
                </label>
                <label>
                  Uang muka (Rp)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={b.advancePayment || ''}
                    onChange={(e) => patch({ advancePayment: toInt(e.target.value) })}
                  />
                </label>
                {general ? (
                  <label>
                    Diskon (Rp)
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="0"
                      value={b.discount || ''}
                      onChange={(e) => patch({ discount: toInt(e.target.value) })}
                    />
                  </label>
                ) : (
                  <label>
                    Retensi (Rp)
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="0"
                      value={b.retention || ''}
                      onChange={(e) => patch({ retention: toInt(e.target.value) })}
                    />
                  </label>
                )}
                {sup && (
                  <>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={!!b.pphFinal?.enabled}
                        onChange={(e) =>
                          patch({ pphFinal: { ...b.pphFinal, enabled: e.target.checked } })
                        }
                      />
                      Estimasi PPh
                    </label>
                    {b.pphFinal?.enabled && (
                      <label>
                        PPh (%)
                        <input
                          value={b.pphFinal.rate ?? '3,5'}
                          onChange={(e) => patch({ pphFinal: { enabled: true, rate: e.target.value } })}
                        />
                      </label>
                    )}
                  </>
                )}
              </div>
              {result && <Summary r={result} />}
            </div>
          </div>
          <footer>
            {(invalid || error) && <span role="alert">{invalid || error}</span>}
            <button type="button" className="btn" onClick={close}>
              Batal
            </button>
            <button className="btn primary" type="submit">
              <Save size={16} />
              Simpan Invoice
            </button>
          </footer>
        </form>
        <section className="live">
          <div className="live-head">
            <h2>
              <Eye size={17} /> Pratinjau
            </h2>
            <select aria-label="Dokumen" value={doc} onChange={(e) => select(e.target.value)}>
              <option>Tagihan</option>
              <option>Kwitansi</option>
              {!general && <option>Lampiran</option>}
              <option>Semua Dokumen</option>
            </select>
          </div>
          {result ? (
            <DocumentSheets b={b} r={result} space={space} doc={doc} />
          ) : (
            <div className="empty" role="alert">
              {invalid}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export function Preview({
  b,
  space,
  edit,
  close,
}: {
  b: Bill
  space: Workspace
  edit: () => void
  close: () => void
}) {
  const [doc, select] = useState('Tagihan')
  return (
    <Modal wide title="Pratinjau dokumen" close={close}>
      <div className="preview-actions">
        <select aria-label="Dokumen" value={doc} onChange={(e) => select(e.target.value)}>
          <option>Tagihan</option>
          <option>Kwitansi</option>
          {b.template !== 'Umum' && <option>Lampiran</option>}
          <option>Semua Dokumen</option>
        </select>
        <button className="btn" onClick={edit}>
          <Pencil size={15} />
          Edit
        </button>
        <button className="btn primary" onClick={() => window.print()}>
          <Printer size={16} />
          Cetak / PDF
        </button>
      </div>
      <DocumentSheets b={b} space={space} r={calculateBilling(b)} doc={doc} />
    </Modal>
  )
}

function DocumentSheets({
  b,
  space,
  r,
  doc,
}: {
  b: Bill
  space: Workspace
  r: BillingResult
  doc: string
}) {
  if (doc !== 'Semua Dokumen') return <Paper b={b} space={space} r={r} doc={doc} />
  const docs = b.template === 'Umum' ? ['Tagihan', 'Kwitansi'] : ['Tagihan', 'Kwitansi', 'Lampiran']
  return (
    <div className="paper-stack">
      {docs.map((name) => (
        <Paper key={name} b={b} space={space} r={r} doc={name} />
      ))}
    </div>
  )
}

function Paper({ b, space, r, doc }: { b: Bill; space: Workspace; r: BillingResult; doc: string }) {
  const c = space.company
  const customerInfo = space.customers.find((x) => x.name === b.customer)
  const jobInfo =
    b.template !== 'Umum'
      ? space.jobs.find(
          (j) =>
            (b.projectId && j.id === b.projectId) ||
            (j.name === b.project && j.template === b.template),
        )
      : undefined
  const sup = b.template === 'Konsultan Pengawas'
  const general = b.template === 'Umum'
  const lines = sup ? b.nonPersonnel : b.items
  const receipt = doc === 'Kwitansi'
  const detail = doc === 'Lampiran'
  const docNumber = receipt ? b.receiptNumber || 'KWT/' + b.invoiceNumber : b.invoiceNumber
  const docTitle = receipt
    ? 'KWITANSI PEMBAYARAN'
    : detail
      ? sup
        ? 'LAMPIRAN RINCIAN BIAYA SUPERVISI'
        : 'LAMPIRAN RINCIAN PEKERJAAN'
      : general
        ? b.documentType.toUpperCase()
        : 'INVOICE TAGIHAN'
  const docSubtitle = receipt
    ? 'Bukti Penerimaan Pembayaran Resmi'
    : general
      ? 'Tagihan Barang & Jasa'
      : sup
        ? 'Jasa Konsultansi Pengawasan'
        : 'Pekerjaan Konstruksi'
  const hasLogo = Boolean(c.logoDataUrl)
  const ppnLabel = b.ppnRate?.trim() || '11'
  const pphRate = (sup && b.pphFinal?.rate?.trim()) || '3,5'
  const bappNumber = b.template !== 'Umum' ? b.bappNumber : undefined
  const longDate = formatLongDate(b.date)
  const longDueDate = formatLongDate(b.dueDate)
  const periodLabel = b.template !== 'Umum' ? formatPeriodLabel(b.period) : ''

  return (
    <article className="paper">
      <header className={'doc-kop ' + (hasLogo ? 'has-logo' : '')}>
        {hasLogo && (
          <div className="doc-logo">
            <img src={c.logoDataUrl} alt={c.name || 'Logo Perusahaan'} />
          </div>
        )}
        <div className={'doc-company ' + (hasLogo ? 'text-right' : '')}>
          <h2>{c.name || 'Nama Perusahaan / Usaha'}</h2>
          {c.address && <p>{c.address}</p>}
          {c.contact && <p>{c.contact}</p>}
          {c.npwp && <p className="doc-npwp">NPWP: {c.npwp}</p>}
        </div>
      </header>
      <div className="doc-kop-rule" aria-hidden />

      <div className="doc-title-bar">
        <div>
          <h1>{docTitle}</h1>
          <span className="doc-subtitle">{docSubtitle}</span>
        </div>
        <div className="doc-number">
          <span>No. Dokumen</span>
          <strong>{docNumber}</strong>
        </div>
      </div>

      {receipt ? (
        <>
          <div className="doc-receipt-card">
            <div className="doc-receipt-row">
              <span className="doc-receipt-label">Telah Terima Dari</span>
              <span className="doc-receipt-colon">:</span>
              <div className="doc-receipt-value doc-receipt-payer">
                <strong>{b.customer || 'Nama Pelanggan'}</strong>
                {customerInfo?.address && <small>{customerInfo.address}</small>}
              </div>
            </div>
            <div className="doc-receipt-row">
              <span className="doc-receipt-label">Uang Sejumlah</span>
              <span className="doc-receipt-colon">:</span>
              <div className="doc-receipt-value">
                <div className="doc-receipt-words">{capitalize(terbilang(r.amountDue))}</div>
              </div>
            </div>
            <div className="doc-receipt-row">
              <span className="doc-receipt-label">Untuk Pembayaran</span>
              <span className="doc-receipt-colon">:</span>
              <div className="doc-receipt-value">
                <p>
                  Pembayaran Invoice No. <strong>{b.invoiceNumber}</strong>
                  {b.template !== 'Umum' && b.project ? ` untuk paket pekerjaan ${b.project}` : ''}.
                </p>
                {b.template !== 'Umum' && (b.contract || periodLabel || b.bappNumber) && (
                  <p className="doc-receipt-meta">
                    {[
                      b.contract ? `Kontrak/SPK: ${b.contract}` : '',
                      periodLabel,
                      b.bappNumber ? `BAPP/BAST: ${b.bappNumber}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="doc-footer doc-footer-receipt">
            <div className="doc-receipt-amount-wrap">
              <div className="doc-receipt-amount">
                <span>JUMLAH</span>
                <strong>{money(r.amountDue)}</strong>
              </div>
              {r.amountDue !== r.grossTotal && (
                <p className="doc-note">
                  Nilai pembayaran bersih setelah potongan uang muka / retensi.
                </p>
              )}
            </div>
            <div className="doc-sign-block">
              <p className="doc-sign-date">{longDate || 'Tanggal dokumen'}</p>
              <p className="doc-sign-org">{c.name || 'Hormat kami,'}</p>
              <div className="doc-sign-space doc-sign-space-plain" />
              <p className="doc-sign-name">{c.defaultSignatory.name || 'Penanda tangan'}</p>
              <p className="doc-sign-role">{c.defaultSignatory.position || 'Direktur'}</p>
            </div>
          </div>
        </>
      ) : detail ? (
        <>
          <div className="doc-meta doc-meta-compact">
            <div className="doc-recipient">
              <span className="doc-eyebrow">IDENTITAS PROYEK</span>
              <h3>{b.project || 'Nama Paket Pekerjaan'}</h3>
              <p>Klien / PPK: {b.customer || '—'}</p>
              {jobInfo?.location && <p>Lokasi: {jobInfo.location}</p>}
              {b.contract && <p>No. Kontrak / SPK: {b.contract}</p>}
            </div>
            <table className="doc-info-table">
              <tbody>
                <tr>
                  <td>No. Invoice</td>
                  <td className="num">{b.invoiceNumber}</td>
                </tr>
                <tr>
                  <td>Tanggal</td>
                  <td className="num">{longDate || '—'}</td>
                </tr>
                {periodLabel && (
                  <tr>
                    <td>Periode / Termin</td>
                    <td className="num">{periodLabel}</td>
                  </tr>
                )}
                {bappNumber && (
                  <tr>
                    <td>No. BAPP / BAST</td>
                    <td className="num">{bappNumber}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {sup ? (
            <>
              <div className="doc-section-title">Tabel 1 — Biaya Langsung Personel</div>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th className="col-no">No</th>
                    <th>Jabatan</th>
                    <th>Nama Personel</th>
                    <th className="num">Org</th>
                    <th className="num">Vol (OB)</th>
                    <th className="num">Billing Rate (Rp)</th>
                    <th className="num">Jumlah Biaya (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {b.personnel.length ? (
                    b.personnel.map((p, i) => (
                      <tr key={i}>
                        <td className="col-no">{i + 1}</td>
                        <td>{p.position || '—'}</td>
                        <td>{p.name || '—'}</td>
                        <td className="num">{p.headcount}</td>
                        <td className="num">{p.volumeOB}</td>
                        <td className="num">{money(p.billingRate)}</td>
                        <td className="num">{money(r.personnelAmounts[i]!)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="doc-empty-cell">
                        Tidak ada rincian biaya personel.
                      </td>
                    </tr>
                  )}
                  <tr className="doc-subtotal-row">
                    <td colSpan={6} className="num">
                      Subtotal Biaya Langsung Personel
                    </td>
                    <td className="num">{money(r.personnelSubtotal)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="doc-section-title">Tabel 2 — Biaya Langsung Non-Personel</div>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th className="col-no">No</th>
                    <th>Uraian</th>
                    <th className="num">Volume</th>
                    <th>Satuan</th>
                    <th className="num">Harga Satuan (Rp)</th>
                    <th className="num">Jumlah Biaya (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {b.nonPersonnel.length ? (
                    b.nonPersonnel.map((l, i) => (
                      <tr key={i}>
                        <td className="col-no">{i + 1}</td>
                        <td>{l.description || '—'}</td>
                        <td className="num">{l.volume}</td>
                        <td>{l.unit}</td>
                        <td className="num">{money(l.unitPrice)}</td>
                        <td className="num">{money(r.nonPersonnelAmounts[i]!)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="doc-empty-cell">
                        Tidak ada rincian biaya non-personel.
                      </td>
                    </tr>
                  )}
                  <tr className="doc-subtotal-row">
                    <td colSpan={5} className="num">
                      Subtotal Biaya Langsung Non-Personel
                    </td>
                    <td className="num">{money(r.nonPersonnelSubtotal)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="doc-summary-grid doc-summary-attachment">
                <div className="doc-totals">
                  <div className="doc-total-row">
                    <span>Subtotal Biaya Langsung Personel</span>
                    <strong className="num">{money(r.personnelSubtotal)}</strong>
                  </div>
                  <div className="doc-total-row">
                    <span>Subtotal Biaya Langsung Non-Personel</span>
                    <strong className="num">{money(r.nonPersonnelSubtotal)}</strong>
                  </div>
                  <div className="doc-total-row doc-total-due">
                    <span>Total Biaya Langsung (Subtotal Gabungan)</span>
                    <strong className="num">{money(r.subtotal)}</strong>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <table className="doc-table">
              <thead>
                <tr>
                  <th className="col-no">No</th>
                  <th>Uraian Pekerjaan</th>
                  <th className="num">Volume</th>
                  <th>Satuan</th>
                  <th className="num">Harga Satuan Kontrak (Rp)</th>
                  <th className="num">Jumlah Biaya (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {lines.length ? (
                  lines.map((l, i) => (
                    <tr key={i}>
                      <td className="col-no">{i + 1}</td>
                      <td>{l.description || '—'}</td>
                      <td className="num">{l.volume}</td>
                      <td>{l.unit}</td>
                      <td className="num">{money(l.unitPrice)}</td>
                      <td className="num">{money(r.itemAmounts[i]!)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="doc-empty-cell">
                      Tidak ada rincian pekerjaan.
                    </td>
                  </tr>
                )}
                <tr className="doc-subtotal-row">
                  <td colSpan={5} className="num">
                    Subtotal Pekerjaan Periode Berjalan
                  </td>
                  <td className="num">{money(r.subtotal)}</td>
                </tr>
              </tbody>
            </table>
          )}

          <div className="doc-footer doc-footer-end">
            <div className="doc-sign-block">
              <p className="doc-sign-date">{longDate || 'Tanggal dokumen'}</p>
              <p className="doc-sign-org">Disahkan oleh, {c.name || ''}</p>
              <div className="doc-sign-space doc-sign-space-plain" />
              <p className="doc-sign-name">{c.defaultSignatory.name || 'Penanda tangan'}</p>
              <p className="doc-sign-role">{c.defaultSignatory.position || 'Direktur'}</p>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="doc-meta">
            <div className="doc-recipient">
              <span className="doc-eyebrow">KEPADA YTH.</span>
              <h3>{b.customer || 'Nama Pelanggan'}</h3>
              {customerInfo?.address && <p>{customerInfo.address}</p>}
              {customerInfo?.contact && <p>{customerInfo.contact}</p>}
              {customerInfo?.npwp && <p>NPWP: {customerInfo.npwp}</p>}
              {b.template !== 'Umum' && (b.project || b.contract) && (
                <div className="doc-project-tag">
                  {b.project && (
                    <p>
                      <span>Paket Pekerjaan:</span> <strong>{b.project}</strong>
                    </p>
                  )}
                  {jobInfo?.location && (
                    <p>
                      <span>Lokasi:</span> {jobInfo.location}
                    </p>
                  )}
                  {b.contract && (
                    <p>
                      <span>No. Kontrak / SPK:</span> {b.contract}
                    </p>
                  )}
                </div>
              )}
            </div>
            <table className="doc-info-table">
              <tbody>
                <tr>
                  <td>No. Dokumen</td>
                  <td className="num">{b.invoiceNumber}</td>
                </tr>
                <tr>
                  <td>Tanggal</td>
                  <td className="num">{longDate || '—'}</td>
                </tr>
                <tr>
                  <td>Jatuh Tempo</td>
                  <td className="num">{longDueDate || '—'}</td>
                </tr>
                {periodLabel && (
                  <tr>
                    <td>Periode / Termin</td>
                    <td className="num">{periodLabel}</td>
                  </tr>
                )}
                {bappNumber && (
                  <tr>
                    <td>No. BAPP / BAST</td>
                    <td className="num">{bappNumber}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <table className="doc-table">
            <thead>
              <tr>
                <th className="col-no">No</th>
                <th>Uraian</th>
                <th className="num col-vol">Volume</th>
                <th className="num col-price">Harga Satuan</th>
                <th className="num col-amount">Jumlah (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {sup ? (
                <>
                  {b.personnel.length > 0 && (
                    <>
                      <tr className="doc-section-row">
                        <td colSpan={5}>A. Biaya Langsung Personel</td>
                      </tr>
                      {b.personnel.map((p, i) => (
                        <tr key={'p-' + i}>
                          <td className="col-no">{i + 1}</td>
                          <td>
                            <strong>{p.position || 'Jabatan'}</strong>
                            {p.name && <span className="doc-item-sub"> — {p.name}</span>}
                          </td>
                          <td className="num">
                            {p.headcount} org × {p.volumeOB} OB
                          </td>
                          <td className="num">{money(p.billingRate)}</td>
                          <td className="num">{money(r.personnelAmounts[i]!)}</td>
                        </tr>
                      ))}
                      <tr className="doc-subtotal-row">
                        <td colSpan={4} className="num">
                          Subtotal Biaya Langsung Personel
                        </td>
                        <td className="num">{money(r.personnelSubtotal)}</td>
                      </tr>
                    </>
                  )}
                  {b.nonPersonnel.length > 0 && (
                    <>
                      <tr className="doc-section-row">
                        <td colSpan={5}>B. Biaya Langsung Non-Personel</td>
                      </tr>
                      {b.nonPersonnel.map((l, i) => (
                        <tr key={'np-' + i}>
                          <td className="col-no">{i + 1}</td>
                          <td>{l.description || 'Nama item'}</td>
                          <td className="num">
                            {l.volume} {l.unit}
                          </td>
                          <td className="num">{money(l.unitPrice)}</td>
                          <td className="num">{money(r.nonPersonnelAmounts[i]!)}</td>
                        </tr>
                      ))}
                      <tr className="doc-subtotal-row">
                        <td colSpan={4} className="num">
                          Subtotal Biaya Langsung Non-Personel
                        </td>
                        <td className="num">{money(r.nonPersonnelSubtotal)}</td>
                      </tr>
                    </>
                  )}
                  {!b.personnel.length && !b.nonPersonnel.length && (
                    <tr>
                      <td colSpan={5} className="doc-empty-cell">
                        Belum ada rincian tagihan.
                      </td>
                    </tr>
                  )}
                </>
              ) : lines.length > 0 ? (
                lines.map((l, i) => (
                  <tr key={i}>
                    <td className="col-no">{i + 1}</td>
                    <td>
                      {general && b.items[i]?.kind && (
                        <span className="doc-kind-tag">{b.items[i]!.kind}</span>
                      )}
                      {l.description || 'Nama item'}
                    </td>
                    <td className="num">
                      {l.volume} {l.unit}
                    </td>
                    <td className="num">{money(l.unitPrice)}</td>
                    <td className="num">{money(r.itemAmounts[i]!)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="doc-empty-cell">
                    Belum ada rincian tagihan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="doc-summary-grid">
            <div className="doc-summary-side">
              {r.pphFinalEstimate !== null && (
                <div className="doc-pph-note">
                  <strong>Catatan Pajak (Informatif)</strong>
                  <p>
                    Estimasi PPh Final Jasa Konsultansi Konstruksi ({pphRate}% × DPP):{' '}
                    <strong className="num">{money(r.pphFinalEstimate)}</strong>. Catatan ini
                    bersifat informatif dan tidak mengurangi Total Tagihan.
                  </p>
                </div>
              )}
            </div>
            <div className="doc-totals">
              <div className="doc-total-row">
                <span>Subtotal</span>
                <span className="num">{money(r.subtotal)}</span>
              </div>
              {r.discount > 0 && (
                <div className="doc-total-row">
                  <span>Diskon</span>
                  <span className="num">− {money(r.discount)}</span>
                </div>
              )}
              <div className="doc-total-row">
                <span>Dasar Pengenaan Pajak (DPP)</span>
                <span className="num">{money(r.dpp)}</span>
              </div>
              <div className="doc-total-row">
                <span>PPN ({ppnLabel}%)</span>
                <span className="num">{money(r.ppnAmount)}</span>
              </div>
              {r.advancePayment > 0 && (
                <div className="doc-total-row">
                  <span>Potongan Uang Muka</span>
                  <span className="num">− {money(r.advancePayment)}</span>
                </div>
              )}
              {r.retention > 0 && (
                <div className="doc-total-row">
                  <span>Potongan Retensi</span>
                  <span className="num">− {money(r.retention)}</span>
                </div>
              )}
              <div className="doc-total-row doc-total-due">
                <span>Total Tagihan</span>
                <strong className="num">{money(r.amountDue)}</strong>
              </div>
            </div>
          </div>

          <div className="doc-footer">
            <div className="doc-bank-box">
              <span className="doc-eyebrow">INFORMASI PEMBAYARAN</span>
              <table className="doc-bank-table">
                <tbody>
                  <tr>
                    <td>Bank</td>
                    <td>{c.bankAccount.bankName || '—'}</td>
                  </tr>
                  <tr>
                    <td>No. Rekening</td>
                    <td className="doc-bank-num">{c.bankAccount.accountNumber || '—'}</td>
                  </tr>
                  <tr>
                    <td>Atas Nama</td>
                    <td>{c.bankAccount.accountHolder || c.name || '—'}</td>
                  </tr>
                </tbody>
              </table>
              <p className="doc-bank-note">
                Harap cantumkan nomor invoice pada berita transfer pembayaran.
              </p>
            </div>
            <div className="doc-sign-block">
              <p className="doc-sign-date">{longDate || 'Tanggal dokumen'}</p>
              <p className="doc-sign-org">Hormat kami,</p>
              <p className="doc-sign-company">{c.name || 'Nama Perusahaan'}</p>
              <div className="doc-sign-space doc-sign-space-plain" />
              <p className="doc-sign-name">{c.defaultSignatory.name || 'Penanda tangan'}</p>
              <p className="doc-sign-role">{c.defaultSignatory.position || 'Direktur'}</p>
            </div>
          </div>
        </>
      )}
    </article>
  )
}
