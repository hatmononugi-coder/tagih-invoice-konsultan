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
import { type Bill, type Workspace, fresh, templates, formatDate, money } from './workspace'
import { calculateBilling } from './utils/billing'
import { terbilang } from './utils/terbilang'
import type { BillingResult, InvoiceStatus, UnitPriceItem } from './types/invoice'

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
      <div>
        Total bruto <b>{money(r.grossTotal)}</b>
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
                        patch({
                          project: e.target.value,
                          ...(job ? { contract: job.contract, customer: job.customer } : {}),
                        })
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
                          required
                          value={p.headcount || ''}
                          onChange={(e) => update({ headcount: +e.target.value })}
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
                          required
                          value={p.billingRate || ''}
                          onChange={(e) => update({ billingRate: +e.target.value })}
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
                      required
                      value={item.unitPrice || ''}
                      onChange={(e) => update({ unitPrice: +e.target.value })}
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
                    placeholder="0"
                    value={b.advancePayment || ''}
                    onChange={(e) => patch({ advancePayment: +e.target.value })}
                  />
                </label>
                {general ? (
                  <label>
                    Diskon (Rp)
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={b.discount || ''}
                      onChange={(e) => patch({ discount: +e.target.value })}
                    />
                  </label>
                ) : (
                  <label>
                    Retensi (Rp)
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={b.retention || ''}
                      onChange={(e) => patch({ retention: +e.target.value })}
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
            </select>
          </div>
          {result ? (
            <Paper b={b} r={result} space={space} doc={doc} />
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
      <Paper b={b} space={space} r={calculateBilling(b)} doc={doc} />
    </Modal>
  )
}
function Paper({ b, space, r, doc }: { b: Bill; space: Workspace; r: BillingResult; doc: string }) {
  const c = space.company
  const sup = b.template === 'Konsultan Pengawas'
  const lines = sup ? b.nonPersonnel : b.items
  const receipt = doc === 'Kwitansi',
    detail = doc === 'Lampiran'
  return (
    <article className="paper">
      <div className="letter">
        <div>
          <h2>{c.name || 'Nama usaha'}</h2>
          {c.address}
          {c.npwp && <p>NPWP {c.npwp}</p>}
        </div>
        <div className="text-right">
          <h2>
            {receipt
              ? 'Kwitansi'
              : detail
                ? 'Lampiran'
                : b.template === 'Umum'
                  ? b.documentType
                  : 'Invoice Tagihan'}
          </h2>
          {receipt ? b.receiptNumber || 'KWT/' + b.invoiceNumber : b.invoiceNumber}
        </div>
      </div>
      <div className="flex justify-between gap-4">
        <div>
          {receipt ? 'Diterima dari' : 'Kepada'}
          <h2>{b.customer || 'Nama pelanggan'}</h2>
          {b.project}
          <p>{b.contract}</p>
        </div>
        <div className="text-right">
          {b.date && formatDate(b.date)}
          {!receipt && <p>Jatuh tempo {b.dueDate && formatDate(b.dueDate)}</p>}
          {b.template !== 'Umum' && (
            <p>
              {b.period.type === 'Bulanan/MC' ? b.period.yearMonth : 'Termin ' + b.period.installment}{' '}
              {b.bappNumber}
            </p>
          )}
        </div>
      </div>
      {receipt ? (
        <>
          <h3>Pembayaran invoice {b.invoiceNumber}</h3>
          <h2>{money(r.amountDue)}</h2>
          <i>{terbilang(r.amountDue)}</i>
        </>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>Uraian</th>
                <th>Volume</th>
                <th>Harga satuan</th>
                <th>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {sup &&
                b.personnel.map((p, i) => (
                  <tr key={i}>
                    <td>
                      {p.position} · {p.name}
                    </td>
                    <td>
                      {p.headcount} × {p.volumeOB} OB
                    </td>
                    <td>{money(p.billingRate)}</td>
                    <td>{money(r.personnelAmounts[i]!)}</td>
                  </tr>
                ))}
              {sup && (
                <tr>
                  <th colSpan={3}>Subtotal personel</th>
                  <th>{money(r.personnelSubtotal)}</th>
                </tr>
              )}
              {lines.map((l, i) => (
                <tr key={i}>
                  <td>{l.description || 'Nama item'}</td>
                  <td>
                    {l.volume} {l.unit}
                  </td>
                  <td>{money(l.unitPrice)}</td>
                  <td>{money((sup ? r.nonPersonnelAmounts : r.itemAmounts)[i]!)}</td>
                </tr>
              ))}
              {sup && (
                <tr>
                  <th colSpan={3}>Subtotal non-personel</th>
                  <th>{money(r.nonPersonnelSubtotal)}</th>
                </tr>
              )}
            </tbody>
          </table>
          {detail ? (
            <h3>Subtotal {money(r.subtotal)}</h3>
          ) : (
            <>
              <Summary r={r} />
              <p>
                Terbilang bruto <i>{r.grossTotalInWords}</i>
              </p>
            </>
          )}
        </>
      )}
      <div className="signature">
        <div>
          {!receipt && !detail && (
            <>
              {c.bankAccount.bankName} {c.bankAccount.accountNumber}
              <p>{c.bankAccount.accountHolder}</p>
            </>
          )}
        </div>
        <div>
          {c.defaultSignatory.position || 'Hormat kami,'}
          <p className="mt-16 font-bold">{c.defaultSignatory.name || 'Penanda tangan'}</p>
        </div>
      </div>
    </article>
  )
}
