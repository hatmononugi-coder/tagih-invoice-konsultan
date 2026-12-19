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
  type Row,
  type Workspace,
  type Bill,
} from './workspace'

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
function read(demo: boolean): Workspace {
  const stored = localStorage.getItem(key + demo)
  return stored ? JSON.parse(stored) : demo ? demoSpace() : emptySpace()
}
function App() {
  const [demo, mode] = useState(
    () =>
      localStorage.getItem(key + 'mode') === 'demo' ||
      (!localStorage.getItem(key + 'mode') && !!localStorage.getItem(key + 'true')),
  )
  const [space, setSpace] = useState(() => read(demo))
  const [page, go] = useState(-1)
  const [draft, start] = useState(() => fresh('Umum', space.bills))
  function editBill(b: Bill) {
    start(b)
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
  const profiles = [
    company.name,
    company.address,
    company.npwp,
    company.defaultSignatory.name,
    company.defaultSignatory.position,
    company.bankAccount.bankName,
    company.bankAccount.accountNumber,
    company.bankAccount.accountHolder,
  ]
  const profileLabels = [
    'Nama usaha',
    'Alamat',
    'NPWP',
    'Penanda tangan',
    'Jabatan',
    'Bank',
    'Nomor rekening',
    'Pemilik rekening',
  ]
  const brand = (
    <button className="brand" aria-label="Tagih" onClick={() => navigate(-1)}>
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
          <button className={page === -1 ? 'current' : ''} onClick={() => navigate(-1)}>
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
              <Building2 size={18} />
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
                    if (page < 2) navigate(-1)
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
                            ? r.template + ' · ' + r.customer + ' · ' + r.contract
                            : r.contact || r.address}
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
                localStorage.setItem(key + 'mode', demo ? 'personal' : 'demo')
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
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget),
                v = (n: number) => String(data.get(String(n))).trim()
              commit({
                ...space,
                company: {
                  ...company,
                  name: v(0),
                  address: v(1),
                  npwp: v(2),
                  defaultSignatory: { name: v(3), position: v(4) },
                  bankAccount: { bankName: v(5), accountNumber: v(6), accountHolder: v(7) },
                },
              })
            }}
          >
            <div className="pad fields two">
              {profiles.map((v, i) => (
                <label key={i}>
                  {profileLabels[i]}
                  <input name={String(i)} defaultValue={v} required={i === 0} />
                </label>
              ))}
              <button type="button" className="link" onClick={() => show('switch')}>
                {demo ? 'Gunakan data sendiri' : 'Buka mode demo'}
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
            <footer>
              <button className="btn primary">Simpan</button>
            </footer>
          </form>
        </Modal>
      )}
      {popup === 'record' && (
        <Modal title={(selected ? 'Edit ' : 'Tambah ') + nav[page]![0]} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget),
                v = (s: string) => String(form.get(s)).trim()
              const id = selected?.id ?? crypto.randomUUID(),
                name = v('name')
              if (!name) return
              if (page === 2)
                commit({
                  ...space,
                  customers: [
                    { id, name, contact: v('contact'), address: v('address') },
                    ...space.customers.filter((c) => c.id !== id),
                  ],
                })
              if (page === 3)
                commit({
                  ...space,
                  jobs: [
                    {
                      id,
                      name,
                      template: v('template') as 'Konstruksi' | 'Konsultan Pengawas',
                      contract: v('contract'),
                      customer: v('customer'),
                    },
                    ...space.jobs.filter((j) => j.id !== id),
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
                      unitPrice: +v('price'),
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
                    selected && 'name' in selected ? selected.name : space.catalog[record]?.description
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
                </>
              ) : page === 3 ? (
                <>
                  <label>
                    Templat
                    <select name="template" defaultValue={space.jobs[record]?.template}>
                      <option>Konstruksi</option>
                      <option>Konsultan Pengawas</option>
                    </select>
                  </label>
                  <label>
                    Pelanggan
                    <input name="customer" required defaultValue={space.jobs[record]?.customer} />
                  </label>
                  <label>
                    Nomor kontrak
                    <input name="contract" defaultValue={space.jobs[record]?.contract} />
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
