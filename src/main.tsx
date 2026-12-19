import '@fontsource-variable/plus-jakarta-sans'
import './generator.css'
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Files,
  Users,
  BriefcaseBusiness,
  Package,
  Settings,
  CircleHelp,
  Bell,
  ChevronDown,
  PanelLeft,
  Search,
  Plus,
  CalendarDays,
  ChevronRight,
  ArrowRight,
  FilePlus2,
  X,
  Copy,
  Printer,
  Pencil,
  Building2,
  Check,
  Menu,
  Download,
  Upload,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react'
import { Dashboard, InvoiceTable } from './Dashboard'
import { Editor, Modal, Preview } from './Invoice'
import { summarizeBilling } from './utils/billing'
import {
  demoSpace,
  emptySpace,
  duplicate,
  fresh,
  money,
  initials,
  stateOf,
  ledger,
  lastMonths,
  statuses,
  templates,
  validateWorkspaceImport,
  type Row,
  type Workspace,
  type Bill,
  type Job,
} from './workspace'
import type { PersonnelItem, UnitPriceItem } from './types/invoice'

const nav = [
  ['Dasbor', LayoutDashboard, 'Ringkasan aktivitas penagihan Anda.'],
  ['Invoice', Files],
  ['Pelanggan', Users, 'Daftar pelanggan usaha Anda.'],
  ['Proyek', BriefcaseBusiness, 'Kontrak konsultansi dan konstruksi.'],
  ['Produk & Jasa', Package, 'Katalog barang dan jasa untuk invoice Anda.'],
  ['Pengaturan', Settings],
  ['Bantuan', CircleHelp],
] as const
const key = 'tagih-v1-'
const toSafeInt = (raw: string | number) => Math.max(0, Math.round(Number(raw) || 0))
function initialDemoMode(): boolean {
  try {
    const savedMode = localStorage.getItem(key + 'mode')
    if (savedMode === 'personal') return false
    if (savedMode === 'demo') return true
    return !localStorage.getItem(key + 'false')
  } catch {
    return true
  }
}
function read(demo: boolean): Workspace {
  try {
    const stored = localStorage.getItem(key + demo)
    if (!stored) return demo ? demoSpace() : emptySpace()
    return validateWorkspaceImport(JSON.parse(stored))
  } catch {
    return demo ? demoSpace() : emptySpace()
  }
}
const MAX_LOGO_BYTES = 500 * 1024
const MAX_IMPORT_BYTES = 5 * 1024 * 1024
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const ALLOWED_LOGO_URL_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/webp;base64,',
]

function CompanySettingsForm({
  company,
  demo,
  space,
  onSave,
  onImport,
  onSwitch,
}: {
  company: Workspace['company']
  demo: boolean
  space: Workspace
  onSave: (company: Workspace['company']) => void
  onImport: (next: Workspace) => void
  onSwitch: () => void
}) {
  const [logoDataUrl, setLogoDataUrl] = useState(company.logoDataUrl ?? '')
  const [logoError, setLogoError] = useState('')
  const [importError, setImportError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('Ukuran berkas cadangan maksimal 5 MB.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? ''))
        const valid = validateWorkspaceImport(parsed)
        setImportError('')
        onImport(valid)
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Berkas JSON tidak valid.')
      }
    }
    reader.onerror = () => {
      setImportError('Gagal membaca berkas cadangan JSON.')
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setLogoError('Format logo harus PNG, JPG, atau WebP.')
      e.target.value = ''
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError('Ukuran file logo maksimal 500 KB agar penyimpanan tetap ringan.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      if (!ALLOWED_LOGO_URL_PREFIXES.some((p) => dataUrl.startsWith(p))) {
        setLogoError('Konten file logo tidak valid. Gunakan PNG, JPG, atau WebP.')
        return
      }
      setLogoDataUrl(dataUrl)
      setLogoError('')
    }
    reader.onerror = () => {
      setLogoError('Gagal membaca file logo. Silakan coba pilih file lain.')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const v = (name: string) => String(data.get(name) ?? '').trim()
        onSave({
          ...company,
          name: v('companyName'),
          contact: v('contact') || undefined,
          address: v('address'),
          npwp: v('npwp') || undefined,
          logoDataUrl: logoDataUrl || undefined,
          defaultSignatory: { name: v('signatoryName'), position: v('signatoryPosition') },
          bankAccount: {
            bankName: v('bankName'),
            accountNumber: v('accountNumber'),
            accountHolder: v('accountHolder'),
          },
        })
      }}
    >
      <div className="pad fields two">
        <div className="logo-upload span-all">
          <div className="logo-preview-box">
            {logoDataUrl ? (
              <img src={logoDataUrl} alt="Pratinjau logo perusahaan" />
            ) : (
              <ImageIcon size={24} aria-hidden />
            )}
          </div>
          <div className="logo-controls">
            <span className="logo-title">Logo kop surat</span>
            <div className="logo-actions">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleLogoChange}
              />
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                <Upload size={15} />
                {logoDataUrl ? 'Ganti Logo' : 'Unggah Logo'}
              </button>
              {logoDataUrl && (
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  onClick={() => {
                    setLogoDataUrl('')
                    setLogoError('')
                  }}
                >
                  <Trash2 size={15} />
                  Hapus Logo
                </button>
              )}
            </div>
            <small className="logo-hint">
              Format PNG, JPG, atau WebP · Maks. 500 KB (disarankan latar transparan).
            </small>
            {logoError && (
              <span role="alert" className="logo-error">
                {logoError}
              </span>
            )}
          </div>
        </div>
        <label>
          Nama usaha / PT / CV
          <input name="companyName" defaultValue={company.name} required />
        </label>
        <label>
          Kontak (Telp / Email)
          <input
            name="contact"
            defaultValue={company.contact ?? ''}
            placeholder="(022) 720-1234 · email@perusahaan.co.id"
          />
        </label>
        <label className="span-all">
          Alamat
          <input name="address" defaultValue={company.address} />
        </label>
        <label>
          NPWP
          <input
            name="npwp"
            defaultValue={company.npwp ?? ''}
            placeholder="00.000.000.0-000.000"
          />
        </label>
        <label>
          Penanda tangan
          <input name="signatoryName" defaultValue={company.defaultSignatory.name} />
        </label>
        <label>
          Jabatan
          <input name="signatoryPosition" defaultValue={company.defaultSignatory.position} />
        </label>
        <label>
          Nama Bank
          <input name="bankName" defaultValue={company.bankAccount.bankName} />
        </label>
        <label>
          Nomor Rekening
          <input name="accountNumber" defaultValue={company.bankAccount.accountNumber} />
        </label>
        <label>
          Pemilik Rekening
          <input name="accountHolder" defaultValue={company.bankAccount.accountHolder} />
        </label>
        <div className="settings-utils span-all">
          <button type="button" className="link" onClick={onSwitch}>
            {demo ? 'Gunakan data sendiri' : 'Buka mode demo'}
          </button>
          <div className="settings-backup">
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={handleImportFile}
            />
            <button type="button" className="link" onClick={() => importRef.current?.click()}>
              <Upload size={16} />
              Impor JSON
            </button>
            <a
              className="link"
              href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(space))}
              download="tagih-backup.json"
            >
              <Download size={16} />
              Ekspor JSON
            </a>
          </div>
        </div>
        {importError && (
          <span role="alert" className="span-all">
            {importError}
          </span>
        )}
      </div>
      <footer>
        <button className="btn primary">Simpan</button>
      </footer>
    </form>
  )
}

function ProjectForm({
  job,
  customers,
  onSave,
}: {
  job?: Job
  customers: Workspace['customers']
  onSave: (next: Job) => void
}) {
  const [tpl, setTpl] = useState<Job['template']>(job?.template ?? 'Konsultan Pengawas')
  const [personnel, setPersonnel] = useState<PersonnelItem[]>(() =>
    job?.defaultPersonnel ? structuredClone(job.defaultPersonnel) : [],
  )
  const [nonPersonnel, setNonPersonnel] = useState<UnitPriceItem[]>(() =>
    job?.defaultNonPersonnel ? structuredClone(job.defaultNonPersonnel) : [],
  )
  const [workItems, setWorkItems] = useState<UnitPriceItem[]>(() =>
    job?.defaultWorkItems ? structuredClone(job.defaultWorkItems) : [],
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const v = (s: string) => String(form.get(s) ?? '').trim()
        const name = v('name')
        if (!name) return
        const rawValue = v('contractValue')
        const contractValue = rawValue ? toSafeInt(rawValue) : undefined
        const next: Job = {
          id: job?.id ?? crypto.randomUUID(),
          name,
          template: tpl,
          customer: v('customer'),
          contract: v('contract'),
          location: v('location') || undefined,
          contractDate: v('contractDate') || undefined,
          contractValue: Number.isSafeInteger(contractValue) ? contractValue : undefined,
        }
        if (tpl === 'Konsultan Pengawas') {
          next.defaultPersonnel = personnel.filter((p) => p.position.trim() || p.name.trim())
          next.defaultNonPersonnel = nonPersonnel.filter((item) => item.description.trim())
        } else {
          next.defaultWorkItems = workItems.filter((item) => item.description.trim())
        }
        onSave(next)
      }}
    >
      <div className="pad fields two">
        <label className="span-all">
          Nama paket proyek
          <input name="name" required defaultValue={job?.name ?? ''} />
        </label>
        <label>
          Templat
          <select value={tpl} onChange={(e) => setTpl(e.target.value as Job['template'])}>
            <option>Konsultan Pengawas</option>
            <option>Konstruksi</option>
          </select>
        </label>
        <label>
          Pelanggan / Klien / PPK
          <input
            name="customer"
            required
            list="project-clients"
            defaultValue={job?.customer ?? ''}
          />
          <datalist id="project-clients">
            {customers.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
        </label>
        <label>
          Lokasi proyek
          <input
            name="location"
            placeholder="Kota / Kabupaten"
            defaultValue={job?.location ?? ''}
          />
        </label>
        <label>
          Nomor kontrak / SPK
          <input name="contract" defaultValue={job?.contract ?? ''} />
        </label>
        <label>
          Tanggal kontrak
          <input name="contractDate" type="date" defaultValue={job?.contractDate ?? ''} />
        </label>
        <label>
          Nilai kontrak (Rp)
          <input
            name="contractValue"
            type="number"
            min="0"
            step="1"
            max={Number.MAX_SAFE_INTEGER}
            defaultValue={job?.contractValue ?? ''}
          />
        </label>

        <div className="modal-defaults span-all">
          <p className="modal-subhead">
            Item bawaan proyek <small>(opsional — otomatis disalin saat membuat invoice baru)</small>
          </p>
          {tpl === 'Konsultan Pengawas' ? (
            <>
              <span className="modal-label">Biaya langsung personel</span>
              {personnel.map((p, i) => {
                const update = (patch: Partial<PersonnelItem>) =>
                  setPersonnel(personnel.map((r, j) => (j === i ? { ...r, ...patch } : r)))
                return (
                  <div className="line people modal-line" key={i}>
                    <label>
                      Jabatan
                      <input
                        value={p.position}
                        onChange={(e) => update({ position: e.target.value })}
                      />
                    </label>
                    <label>
                      Nama
                      <input value={p.name} onChange={(e) => update({ name: e.target.value })} />
                    </label>
                    <label>
                      Org
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={p.headcount || ''}
                        onChange={(e) => update({ headcount: toSafeInt(e.target.value) })}
                      />
                    </label>
                    <label>
                      OB
                      <input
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
                        value={p.billingRate || ''}
                        onChange={(e) => update({ billingRate: toSafeInt(e.target.value) })}
                      />
                    </label>
                    <button
                      type="button"
                      className="icon"
                      aria-label="Hapus personel bawaan"
                      onClick={() => setPersonnel(personnel.filter((_, j) => j !== i))}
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
                  setPersonnel([
                    ...personnel,
                    { position: '', name: '', headcount: 1, volumeOB: '1', billingRate: 0 },
                  ])
                }
              >
                <Plus size={15} />
                Tambah personel bawaan
              </button>

              <span className="modal-label">Biaya langsung non-personel</span>
              {nonPersonnel.map((item, i) => {
                const update = (patch: Partial<UnitPriceItem>) =>
                  setNonPersonnel(nonPersonnel.map((r, j) => (j === i ? { ...r, ...patch } : r)))
                return (
                  <div className="line modal-line" key={i}>
                    <label>
                      Uraian
                      <input
                        value={item.description}
                        onChange={(e) => update({ description: e.target.value })}
                      />
                    </label>
                    <label>
                      Volume
                      <input
                        inputMode="decimal"
                        value={item.volume}
                        onChange={(e) => update({ volume: e.target.value })}
                      />
                    </label>
                    <label>
                      Satuan
                      <input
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
                        value={item.unitPrice || ''}
                        onChange={(e) => update({ unitPrice: toSafeInt(e.target.value) })}
                      />
                    </label>
                    <button
                      type="button"
                      className="icon"
                      aria-label="Hapus non-personel bawaan"
                      onClick={() => setNonPersonnel(nonPersonnel.filter((_, j) => j !== i))}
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
                  setNonPersonnel([
                    ...nonPersonnel,
                    { description: '', volume: '1', unit: 'unit', unitPrice: 0 },
                  ])
                }
              >
                <Plus size={15} />
                Tambah non-personel bawaan
              </button>
            </>
          ) : (
            <>
              <span className="modal-label">Rincian pekerjaan bawaan</span>
              {workItems.map((item, i) => {
                const update = (patch: Partial<UnitPriceItem>) =>
                  setWorkItems(workItems.map((r, j) => (j === i ? { ...r, ...patch } : r)))
                return (
                  <div className="line modal-line" key={i}>
                    <label>
                      Uraian pekerjaan
                      <input
                        value={item.description}
                        onChange={(e) => update({ description: e.target.value })}
                      />
                    </label>
                    <label>
                      Volume
                      <input
                        inputMode="decimal"
                        value={item.volume}
                        onChange={(e) => update({ volume: e.target.value })}
                      />
                    </label>
                    <label>
                      Satuan
                      <input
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
                        value={item.unitPrice || ''}
                        onChange={(e) => update({ unitPrice: toSafeInt(e.target.value) })}
                      />
                    </label>
                    <button
                      type="button"
                      className="icon"
                      aria-label="Hapus pekerjaan bawaan"
                      onClick={() => setWorkItems(workItems.filter((_, j) => j !== i))}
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
                  setWorkItems([
                    ...workItems,
                    { description: '', volume: '1', unit: 'm²', unitPrice: 0 },
                  ])
                }
              >
                <Plus size={15} />
                Tambah pekerjaan bawaan
              </button>
            </>
          )}
        </div>
      </div>
      <footer>
        <button className="btn primary">Simpan</button>
      </footer>
    </form>
  )
}

function App() {
  const [demo, mode] = useState(initialDemoMode)
  const [space, setSpace] = useState(() => read(demo))
  const [page, go] = useState(-1)
  const [draft, start] = useState(() => fresh('Umum', space.bills))
  function editBill(b: Bill) {
    start(b)
    navigate(-1)
  }
  function openNewInvoice() {
    if (space.bills.some((x) => x.id === draft.id)) {
      start(fresh('Umum', space.bills))
    }
    navigate(-1)
  }
  const [menu, toggle] = useState(false)
  const [collapsed, collapse] = useState(false)
  const [popup, show] = useState('')
  const [bill, choose] = useState<Bill>()
  const [period, range] = useState(12)
  const [filter, status] = useState('Semua status')
  const [template, type] = useState('Semua templat')
  const [query, search] = useState('')
  const [notice, say] = useState('')
  const [record, index] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const company = space.company
  const rows = useMemo(() => ledger(space.bills).sort((a, b) => b.date.localeCompare(a.date)), [space])
  const months = lastMonths(period)
  const recent = rows.filter((b) => months.includes(b.date.slice(0, 7)))
  const overdue = rows.filter((b) => stateOf(b) === 'Lewat tempo')
  const list = (period ? recent : rows).filter((b) => {
    const match =
      filter === 'Semua status' ||
      filter === stateOf(b) ||
      (filter === 'Aktif' && b.status !== 'Draft') ||
      (filter === 'Belum dibayar' && b.status === 'Terkirim')
    return (
      match &&
      (template === 'Semua templat' || template === b.template) &&
      [b.project, b.customer, b.invoiceNumber]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
  })
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
      }
      if (e.key === 'Escape') toggle(false)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => say(''), 3000)
      return () => clearTimeout(t)
    }
  }, [notice])
  const close = () => show('')
  function navigate(i: number, filter = 'Semua status', months = i === 0 ? 12 : 0) {
    toggle(false)
    if (i >= 5) {
      show(nav[i]![0])
      return
    }
    close()
    go(i)
    search('')
    type('Semua templat')
    status(filter)
    range(months)
    window.scrollTo(0, 0)
  }
  function commit(next: Workspace, msg = 'Perubahan disimpan') {
    try {
      localStorage.setItem(key + demo, JSON.stringify(next))
    } catch {
      window.alert('Penyimpanan lokal tidak tersedia. Perubahan gagal disimpan.')
      return
    }
    setSpace(next)
    say(msg)
    close()
    return true
  }
  function save(b: Bill) {
    const bills = [b, ...space.bills.filter((x) => x.id !== b.id)]
    try {
      summarizeBilling(ledger(bills))
    } catch (e) {
      window.alert((e as Error).message)
      return
    }
    const customers = [...space.customers],
      jobs = [...space.jobs]
    let customer = customers.find((c) => c.name === b.customer)
    if (!customer) {
      customer = { id: crypto.randomUUID(), name: b.customer }
      customers.unshift(customer)
    }
    if (b.template === 'Umum') b.customerId = customer.id
    else {
      let job = jobs.find(
        (j) => j.name === b.project && j.customer === b.customer && j.template === b.template,
      )
      if (!job) {
        job = {
          id: crypto.randomUUID(),
          name: b.project!,
          customer: b.customer,
          contract: b.contract || '',
          template: b.template,
        }
        jobs.unshift(job)
      }
      b.projectId = job.id
    }
    if (
      commit({ ...space, customers, jobs, bills }, 'Invoice disimpan') &&
      page === -1 &&
      popup === ''
    ) {
      start(fresh('Umum', bills))
      navigate(1)
    }
  }
  const open = (row: Row) => {
    choose(space.bills.find((b) => b.id === row.id))
    show('preview')
  }
  const actions = (row: Row) => {
    choose(space.bills.find((b) => b.id === row.id))
    show('actions')
  }
  const filtered = (s: string) => navigate(1, s, period)
  const name = company.defaultSignatory.name || 'Pengguna'
  const records = page === 2 ? space.customers : page === 3 ? space.jobs : space.catalog
  const selected = records[record]
  const brand = (
    <button className="brand" aria-label="Tagih" onClick={openNewInvoice}>
      <svg viewBox="0 0 40 40" width="37" height="37" fill="none">
        <rect x="1" y="1" width="38" height="38" rx="11" fill="#295EFF" />
        <path d="M10 11h22l-3.5 5H7z" fill="white" />
        <path d="M15 18h10l-8 12h-7z" fill="white" />
        <path d="M23 21h7l-6.5 9H17z" fill="#8EDAFF" />
      </svg>
      Tagih<span>.</span>
    </button>
  )
  return (
    <div className={'app ' + (menu ? 'opened ' : '') + (collapsed ? 'collapsed' : '')}>
      {menu && <button aria-label="Tutup menu" className="backdrop" onClick={() => toggle(false)} />}
      <aside>
        {brand}
        <nav>
          <h4>Menu utama</h4>
          <button className={page === -1 ? 'current' : ''} onClick={openNewInvoice}>
            <FilePlus2 size={19} />
            Buat Invoice
          </button>
          {nav.map(([label, Icon], i) => (
            <div key={label}>
              {i === 2 && <h4>Data master</h4>}
              {i === 5 && <h4>Lainnya</h4>}
              <button className={page === i ? 'current' : ''} onClick={() => navigate(i)}>
                <Icon size={19} />
                {label}
              </button>
            </div>
          ))}
        </nav>
        <div className="bottom">
          {demo && (
            <div className="demo">
              <svg viewBox="0 0 184 80" fill="none" aria-hidden>
                <path
                  d="M-6 45q30-37 51-5t45 5q42-59 64-24t32 15"
                  stroke="#98bafa"
                  strokeDasharray="4 4"
                />
                <g transform="rotate(-14 80 50)">
                  <rect x="58" y="14" width="49" height="62" rx="6" fill="#88ACFF" />
                  <path stroke="white" strokeWidth="4" d="M65 24h24M65 34h25M65 44h22" />
                </g>
                <g transform="rotate(10 105 45)">
                  <rect x="80" y="9" width="48" height="61" rx="6" stroke="#acc7ff" fill="white" />
                  <path stroke="#bfd4ff" strokeWidth="3" d="M88 34h31M88 42h31M88 50h18" />
                  <path stroke="#3d75ff" strokeWidth="5" d="M88 23h17" />
                </g>
                <circle cx="126" cy="55" r="14" fill="#316aff" />
                <path
                  d="m120 55 4 4 8-8"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M44 6v12m-6-6h12M151 35v8m-4-4h8" stroke="#6a9aff" strokeWidth="2" />
              </svg>
              <b>Mode demo</b>
              <p>Anda melihat data contoh.</p>
              <button className="link" onClick={() => show('switch')}>
                Gunakan data sendiri <ArrowRight size={14} />
              </button>
            </div>
          )}
          <button className="business" onClick={() => navigate(5)}>
            <span className="avatar">
              {company.logoDataUrl ? (
                <img src={company.logoDataUrl} alt="" className="biz-logo" />
              ) : (
                <Building2 size={18} />
              )}
            </span>
            <span>{company.name || 'Profil usaha'}</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <button
            className="icon desktop"
            aria-label="Ciutkan navigasi"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft size={19} />
          </button>
          <button className="icon mobile" aria-label="Menu" onClick={() => toggle(true)}>
            <Menu size={21} />
          </button>
          {brand}
          <div className="search">
            <Search size={18} />
            <input
              ref={input}
              placeholder="Cari invoice, pelanggan..."
              aria-label="Cari invoice atau pelanggan"
              value={query}
              onChange={(e) => {
                if (page !== 1) navigate(1)
                search(e.target.value)
              }}
            />
            {query ? (
              <button onClick={() => search('')}>
                <X size={17} />
              </button>
            ) : (
              <kbd>Ctrl K</kbd>
            )}
          </div>
          <button className="icon bell" aria-label="Notifikasi" onClick={() => show('alerts')}>
            <Bell size={20} />
            {overdue.length > 0 && <i />}
          </button>
          <button className="profile" onClick={() => navigate(5)}>
            <span className="avatar">{initials(name)}</span>
            <span>
              {name}
              <small>{company.defaultSignatory.position || 'Profil usaha'}</small>
            </span>
            <ChevronDown size={15} />
          </button>
        </header>
        <div hidden={page !== -1}>
          <Editor
            key={draft.id}
            bill={draft}
            space={space}
            save={save}
            settings={() => show('Pengaturan')}
            close={() => {
              start(fresh('Umum', space.bills))
              navigate(1)
            }}
          />
        </div>
        {page >= 0 && (
          <main>
            <div className="page-heading">
              <div>
                <h1>{nav[page]![0]}</h1>
                {nav[page]?.[2] && <p>{nav[page][2]}</p>}
              </div>
              <div className="actions">
                {page < 2 && (
                  <label className="chooser">
                    <CalendarDays size={16} />
                    <select aria-label="Periode" value={period} onChange={(e) => range(+e.target.value)}>
                      {page === 1 && <option value={0}>Semua waktu</option>}
                      <option value={12}>12 bulan terakhir</option>
                      <option value={6}>6 bulan terakhir</option>
                      <option value={3}>3 bulan terakhir</option>
                      <option value={1}>Bulan ini</option>
                    </select>
                    <ChevronDown size={15} />
                  </label>
                )}
                <button
                  className="btn primary"
                  onClick={() => {
                    index(-1)
                    if (page < 2) openNewInvoice()
                    else show('record')
                  }}
                >
                  <Plus size={18} />
                  {page < 2 ? 'Buat Invoice' : 'Tambah ' + (page === 4 ? 'Item' : nav[page]![0])}
                </button>
              </div>
            </div>
            {page === 0 ? (
              <>
                <Dashboard rows={recent} months={months} filter={filtered} />
                <InvoiceTable
                  rows={recent.slice(0, 5)}
                  open={open}
                  all={() => filtered('Semua status')}
                  actions={actions}
                />
              </>
            ) : page === 1 ? (
              <>
                <div className="filters">
                  <select
                    aria-label="Filter status"
                    value={filter}
                    onChange={(e) => status(e.target.value)}
                  >
                    {['Semua status', 'Aktif', 'Belum dibayar', ...statuses].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter templat"
                    value={template}
                    onChange={(e) => type(e.target.value)}
                  >
                    {['Semua templat', ...templates].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <small>{list.length} invoice</small>
                  <button className="link" onClick={() => navigate(1)}>
                    Reset filter
                  </button>
                </div>
                <InvoiceTable rows={list} open={open} actions={actions} />
              </>
            ) : (
              <section className="panel">
                {records.map((r, i) => (
                  <button
                    key={r.id}
                    className="record"
                    onClick={() => {
                      index(i)
                      show('record')
                    }}
                  >
                    <span className="avatar">
                      {page === 2 ? <Users /> : page === 3 ? <BriefcaseBusiness /> : <Package />}
                    </span>
                    <span>
                      {'name' in r ? r.name : r.description}
                      <small>
                        {'kind' in r
                          ? r.kind + ' · ' + money(r.unitPrice) + ' / ' + r.unit
                          : 'template' in r
                            ? [r.template, r.customer, r.contract, r.location]
                                .filter(Boolean)
                                .join(' · ')
                            : [r.contact, r.address, r.npwp ? 'NPWP ' + r.npwp : '']
                                .filter(Boolean)
                                .join(' · ')}
                      </small>
                    </span>
                    <Pencil size={16} />
                  </button>
                ))}
                {!records.length && <div className="empty">Belum ada data.</div>}
              </section>
            )}
          </main>
        )}
      </div>
      {popup === 'preview' && bill && (
        <Preview b={bill} space={space} close={close} edit={() => editBill(bill)} />
      )}
      {popup === 'actions' && bill && (
        <Modal title={bill.invoiceNumber} close={close}>
          <div className="options">
            <button className="record" onClick={() => show('preview')}>
              <Printer />
              Pratinjau & cetak
            </button>
            <button className="record" onClick={() => editBill(bill)}>
              <Pencil />
              Edit invoice
            </button>
            <button
              className="record"
              onClick={() => {
                editBill(duplicate(bill, space.bills))
              }}
            >
              <Copy />
              Duplikasi
            </button>
            {bill.status !== 'Lunas' && (
              <button
                className="record"
                onClick={() => save({ ...bill, status: bill.status === 'Draft' ? 'Terkirim' : 'Lunas' })}
              >
                <Check />
                Tandai {bill.status === 'Draft' ? 'terkirim' : 'lunas'}
              </button>
            )}
          </div>
        </Modal>
      )}
      {popup === 'alerts' && (
        <Modal title="Invoice lewat tempo" close={close}>
          {overdue.map((r) => (
            <button className="record" key={r.id} onClick={() => open(r)}>
              <span>
                {r.customer}
                <small>
                  {r.invoiceNumber} · {money(r.amountDue)}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
          {!overdue.length && <div className="empty">Semua tagihan masih tepat waktu.</div>}
        </Modal>
      )}
      {popup === 'Bantuan' && (
        <Modal title="Bantuan" close={close}>
          <div className="pad help">
            <b>Bagaimana membuat tagihan?</b>
            <p>
              Pilih Buat Invoice, lalu pilih templat. Ketik nama pelanggan baru atau pilih pelanggan yang
              sudah tersimpan. Gunakan koma untuk volume desimal dan ketik harga dalam Rupiah utuh.
            </p>
            <b>Bagaimana mencetak dan mengubah status?</b>
            <p>
              Klik nomor invoice untuk melihat dokumen dan pilih Cetak / PDF. Menu tiga titik memuat aksi
              duplikasi dan perubahan status. Menandai terkirim tidak mengirim email.
            </p>
            <b>Di mana data tersimpan?</b>
            <p>
              Data disimpan di browser ini. Mode demo dan data pribadi terpisah. Pilih Pengaturan untuk
              mengunduh cadangan.
            </p>
          </div>
        </Modal>
      )}
      {popup === 'switch' && (
        <Modal title={demo ? 'Gunakan data sendiri' : 'Buka mode demo'} close={close}>
          <div className="pad">
            Data contoh dan data pribadi disimpan terpisah di browser ini. Anda bisa beralih kembali
            lewat Pengaturan.
          </div>
          <footer>
            <button className="btn" onClick={close}>
              Batal
            </button>
            <button
              className="btn primary"
              onClick={() => {
                try {
                  localStorage.setItem(key + 'mode', demo ? 'personal' : 'demo')
                } catch {
                  // Abaikan bila browser memblokir penyimpanan lokal.
                }
                const next = read(!demo)
                setSpace(next)
                start(fresh('Umum', next.bills))
                mode(!demo)
                navigate(-1)
                if (demo) show('Pengaturan')
              }}
            >
              Lanjutkan
            </button>
          </footer>
        </Modal>
      )}
      {popup === 'Pengaturan' && (
        <Modal title="Pengaturan usaha" close={close}>
          <CompanySettingsForm
            company={company}
            demo={demo}
            space={space}
            onSwitch={() => show('switch')}
            onImport={(next) => commit(next, 'Cadangan berhasil diimpor')}
            onSave={(nextCompany) => commit({ ...space, company: nextCompany })}
          />
        </Modal>
      )}
      {popup === 'record' && (
        <Modal wide={page === 3} title={(selected ? 'Edit ' : 'Tambah ') + nav[page]![0]} close={close}>
          {page === 3 ? (
            <ProjectForm
              job={space.jobs[record]}
              customers={space.customers}
              onSave={(nextJob) =>
                commit({
                  ...space,
                  jobs: [nextJob, ...space.jobs.filter((j) => j.id !== nextJob.id)],
                })
              }
            />
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = new FormData(e.currentTarget),
                  v = (s: string) => String(form.get(s) ?? '').trim()
                const id = selected?.id ?? crypto.randomUUID(),
                  name = v('name')
                if (!name) return
                if (page === 2)
                  commit({
                    ...space,
                    customers: [
                      {
                        id,
                        name,
                        contact: v('contact') || undefined,
                        address: v('address') || undefined,
                        npwp: v('npwp') || undefined,
                      },
                      ...space.customers.filter((c) => c.id !== id),
                    ],
                  })
                if (page === 4)
                  commit({
                    ...space,
                    catalog: [
                      {
                        id,
                        description: name,
                        kind: v('kind') as 'Barang' | 'Jasa',
                        unit: v('unit'),
                        unitPrice: toSafeInt(v('price')),
                      },
                      ...space.catalog.filter((c) => c.id !== id),
                    ],
                  })
              }}
            >
              <div className="pad fields one">
                <label>
                  Nama
                  <input
                    required
                    name="name"
                    defaultValue={
                      selected && 'name' in selected
                        ? selected.name
                        : space.catalog[record]?.description
                    }
                  />
                </label>
                {page === 2 ? (
                  <>
                    <label>
                      Kontak
                      <input name="contact" defaultValue={space.customers[record]?.contact} />
                    </label>
                    <label>
                      Alamat
                      <input name="address" defaultValue={space.customers[record]?.address} />
                    </label>
                    <label>
                      NPWP
                      <input
                        name="npwp"
                        placeholder="00.000.000.0-000.000"
                        defaultValue={space.customers[record]?.npwp ?? ''}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Jenis
                      <select name="kind" defaultValue={space.catalog[record]?.kind}>
                        <option>Barang</option>
                        <option>Jasa</option>
                      </select>
                    </label>
                    <label>
                      Satuan
                      <input required name="unit" defaultValue={space.catalog[record]?.unit} />
                    </label>
                    <label>
                      Harga satuan (Rp)
                      <input
                        name="price"
                        required
                        type="number"
                        min="0"
                        step="1"
                        max={Number.MAX_SAFE_INTEGER}
                        defaultValue={space.catalog[record]?.unitPrice}
                      />
                    </label>
                  </>
                )}
              </div>
              <footer>
                <button className="btn primary">Simpan</button>
              </footer>
            </form>
          )}
        </Modal>
      )}
      {notice && (
        <div role="status" className="toast">
          <Check size={17} />
          {notice}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
