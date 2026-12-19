import { useId, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  CircleCheck,
  Clock3,
  Ellipsis,
  FileText,
  type LucideIcon,
} from 'lucide-react'
import { summarizeBilling } from './utils/billing'
import { type Row, money, formatDate, stateOf, statuses, colors, initials } from './workspace'

function curve(data: number[], max: number, width: number, height: number) {
  const step = width / Math.max(1, data.length - 1)
  return data
    .map((n, i) => {
      const x = i * step,
        y = height - (height * n) / max
      if (!i) return 'M0 ' + y
      const mid = x - step / 2
      return (
        'C' +
        mid +
        ' ' +
        (height - (height * data[i - 1]!) / max) +
        ' ' +
        mid +
        ' ' +
        y +
        ' ' +
        x +
        ' ' +
        y
      )
    })
    .join(' ')
}

function Line({
  data,
  max,
  color,
  small = false,
}: {
  data: number[]
  max: number
  color: string
  small?: boolean
}) {
  const id = useId()
  const w = small ? 110 : 640,
    h = small ? 36 : 180
  const values = data.length === 1 ? [data[0]!, data[0]!] : data
  const path = curve(values, max || 1, w, h)
  return (
    <svg
      aria-hidden
      className={small ? 'spark' : 'area'}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor={color} stopOpacity={small ? 0.24 : 0.17} />
          <stop offset="100%" stopColor={color} stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={path + ' L' + w + ' ' + h + ' H0 Z'} fill={'url(#' + id + ')'} />
      <path
        d={path}
        stroke={color}
        strokeWidth={small ? 2 : 2.8}
        vectorEffect="non-scaling-stroke"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}
const metrics: [keyof ReturnType<typeof summarizeBilling>, string, LucideIcon, string][] = [
  ['total', 'Total Tagihan', FileText, '#3267fa'],
  ['paid', 'Sudah Dibayar', CircleCheck, '#0bb68b'],
  ['pending', 'Belum Dibayar', Clock3, '#ff982a'],
]
const monthName = (m: string) =>
  new Date(m + '-01T12:00:00').toLocaleDateString('id-ID', { month: 'short' })
function Trend({ rows, months }: { rows: Row[]; months: string[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [group, setGroup] = useState('Bulanan')
  const daily = months.length === 1
  const size = group === 'Triwulan' && months.length > 3 ? 3 : 1
  const series = daily
    ? Array.from(
        { length: new Date(+months[0]!.slice(0, 4), +months[0]!.slice(-2), 0).getDate() },
        (_, i) => {
          const date = months[0] + '-' + String(i + 1).padStart(2, '0')
          return { name: String(i + 1), ...summarizeBilling(rows.filter((r) => r.date === date)) }
        },
      )
    : months
        .filter((_, i) => i % size === 0)
        .map((m, i) => {
          const range = months.slice(i * size, i * size + size)
          return {
            name: monthName(m) + (size > 1 ? ' – ' + monthName(range.at(-1)!) : ''),
            ...summarizeBilling(rows.filter((r) => range.includes(r.date.slice(0, 7)))),
          }
        })
  const top = Math.max(4, ...series.map((s) => s.total))
  const scale = 10 ** Math.floor(Math.log10(top / 4))
  const max = Math.ceil(top / (scale * 4)) * scale * 4
  const fmt = (n: number) =>
    n >= 1e9 ? n / 1e9 + ' M' : n >= 1e6 ? n / 1e6 + ' jt' : n >= 1e3 ? n / 1e3 + ' rb' : n
  const point = hover === null ? null : series[hover]
  const pos = ((hover ?? 0) / (series.length - 1)) * 100
  return (
    <section className="panel trend">
      <div className="flex items-center justify-between gap-2">
        <h2>Tren Tagihan</h2>
        {months.length > 3 && (
          <label className="chooser mini">
            <select
              aria-label="Interval grafik"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option>Bulanan</option>
              <option>Triwulan</option>
            </select>
            <ChevronDown size={14} />
          </label>
        )}
      </div>
      <div className="legend">
        <span>
          <i style={{ background: metrics[0]![3] }} />
          Total tagihan
        </span>
        <span>
          <i style={{ background: metrics[1]![3] }} />
          Sudah dibayar
        </span>
      </div>
      <div
        className="plot"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setHover(Math.round(((e.clientX - box.left) / box.width) * (series.length - 1)))
        }}
        onPointerLeave={() => setHover(null)}
      >
        {[4, 3, 2, 1, 0].map((n) => (
          <div key={n} className="gridline" style={{ top: (4 - n) * 25 + '%' }}>
            <span>{fmt((max * n) / 4)}</span>
          </div>
        ))}
        <Line data={series.map((s) => s.total)} max={max} color={metrics[0]![3]} />
        <Line data={series.map((s) => s.paid)} max={max} color={metrics[1]![3]} />
        {series.map((s, i) => (
          <span
            key={s.name}
            className={'axis ' + (i % 2 === 1 ? 'odd-label' : '')}
            style={{ left: (i / (series.length - 1)) * 100 + '%' }}
          >
            {!daily || i % 5 === 0 ? s.name : ''}
          </span>
        ))}
        {point && (
          <div className="marker" style={{ left: pos + '%' }}>
            <i style={{ bottom: (point.total / max) * 100 + '%' }} />
            <div style={pos > 50 ? { right: 8 } : { left: 8 }}>
              {point.name}
              <br />
              Tagihan {money(point.total)}
              <br />
              Lunas {money(point.paid)}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export function Dashboard({
  rows,
  months,
  filter,
}: {
  rows: Row[]
  months: string[]
  filter: (value: string) => void
}) {
  const data = summarizeBilling(rows)
  const series = months.map((m) => summarizeBilling(rows.filter((r) => r.date.startsWith(m))))
  const counts = statuses.map((s) => rows.filter((r) => stateOf(r) === s).length)
  let offset = 0
  return (
    <>
      <div className="metrics">
        {metrics.map(([k, label, Icon, c], index) => {
          const values = series.map((s) => s[k])
          const qty = [rows.length - counts[3]!, counts[0]!, counts[1]! + counts[2]!][index]
          return (
            <button
              className="panel metric"
              key={k}
              onClick={() => filter(['Aktif', 'Lunas', 'Belum dibayar'][index]!)}
            >
              <span className="metric-name">
                <span style={{ background: c + '16', color: c }}>
                  <Icon size={19} />
                </span>
                {label}
              </span>
              <strong>{money(data[k])}</strong>
              <small>{qty} invoice</small>
              <Line data={values} color={c} max={Math.max(...values)} small />
            </button>
          )
        })}
      </div>
      <div className="charts">
        <Trend rows={rows} months={months} />
        <section className="panel distribution">
          <h2>Status Invoice</h2>
          <div className="donut-wrap">
            <div className="donut">
              <svg viewBox="0 0 120 120" aria-label={rows.length + ' invoice'}>
                <circle cx="60" cy="60" r="50" fill="none" stroke="#eff2f8" strokeWidth="15" />
                {counts.map((n, i) => {
                  const part = (n / (rows.length || 1)) * 100
                  const start = offset
                  offset += part
                  if (!part) return null
                  return (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r="50"
                      pathLength="100"
                      strokeDasharray={Math.max(0.1, part - (part === 100 ? 0 : 1)) + ' 100'}
                      strokeDashoffset={-start}
                      transform="rotate(-90 60 60)"
                      fill="none"
                      stroke={colors[i]}
                      strokeWidth="15"
                    />
                  )
                })}
              </svg>
              <div>
                <strong>{rows.length}</strong>
                <small>Total invoice</small>
              </div>
            </div>
            <div className="status-list">
              {statuses.map((s, i) => (
                <button onClick={() => filter(s)} key={s}>
                  <i style={{ background: colors[i] }} />
                  {s}
                  <b>{counts[i]}</b>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

export function Badge({ row }: { row: Row }) {
  const status = stateOf(row)
  return (
    <span className={'badge state' + statuses.indexOf(status)}>
      <i />
      {status}
    </span>
  )
}
export function InvoiceTable({
  rows,
  open,
  all,
  actions,
}: {
  rows: Row[]
  open: (row: Row) => void
  actions: (row: Row) => void
  all?: () => void
}) {
  return (
    <section className="panel table-wrap">
      {all && (
        <div className="table-head">
          <h2>Invoice Terbaru</h2>
          <button className="link" onClick={all}>
            Lihat semua <ArrowRight size={15} />
          </button>
        </div>
      )}
      <div className="scroller">
        <table>
          <thead>
            <tr>
              <th>No. Invoice</th>
              <th>Pelanggan</th>
              <th>Tanggal</th>
              <th>Jatuh Tempo</th>
              <th className="text-right">Jumlah</th>
              <th>Status</th>
              <th aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} onClick={() => open(row)}>
                <td>
                  <button className="link">{row.invoiceNumber}</button>
                </td>
                <td>
                  <span className="client">
                    <span
                      className={
                        'avatar shade' + (((row.customer.charCodeAt(0) || 0) + row.customer.length) % 5)
                      }
                    >
                      {initials(row.customer)}
                    </span>
                    {row.customer}
                  </span>
                </td>
                <td>{formatDate(row.date)}</td>
                <td>{formatDate(row.dueDate)}</td>
                <td className="text-right font-bold">{money(row.amountDue)}</td>
                <td>
                  <Badge row={row} />
                </td>
                <td>
                  <button
                    className="icon"
                    aria-label={'Aksi ' + row.invoiceNumber}
                    onClick={(e) => {
                      e.stopPropagation()
                      actions(row)
                    }}
                  >
                    <Ellipsis size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty">Tidak ada invoice untuk ditampilkan.</div>}
    </section>
  )
}
