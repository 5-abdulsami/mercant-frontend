import { useState } from 'react'
import { formatDate } from '@/lib/format'

export interface DailyPoint {
  business_date: string
  total_minor: number
  sales_count: number
}

interface Props {
  data: DailyPoint[]
  formatValue: (minor: number) => string
  formatAxis: (minor: number) => string
  height?: number
}

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
function axisDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return shortDate.format(new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)))
}

const PAD = { top: 12, right: 16, bottom: 24, left: 56 }
const GAP = 2 // surface gap between adjacent bars

function niceMax(value: number): number {
  if (value <= 0) return 1
  const exp = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 2.5, 5, 10]) if (value <= step * exp) return step * exp
  return 10 * exp
}

/** Single-series daily sales bars: one hue (no legend; the title names the series). */
export function SalesBarChart({ data, formatValue, formatAxis, height = 220 }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const width = 720
  const plotW = width - PAD.left - PAD.right
  const plotH = height - PAD.top - PAD.bottom
  const max = niceMax(Math.max(0, ...data.map((d) => d.total_minor)))
  const slot = plotW / Math.max(data.length, 1)
  const barW = Math.max(slot - GAP, 1)
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const ticks = [0, max / 2, max]
  const hovered = hover !== null ? data[hover] : undefined

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Daily sales for the last 30 days"
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--color-chart-grid)"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {formatAxis(Math.round(t))}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD.left + i * slot + GAP / 2
          const h = Math.max(PAD.top + plotH - y(d.total_minor), d.total_minor > 0 ? 1 : 0)
          const r = Math.min(4, barW / 2, h)
          const top = PAD.top + plotH - h
          // rounded data-end (top), square at the baseline
          const path = h
            ? `M${x},${PAD.top + plotH} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${PAD.top + plotH} Z`
            : ''
          // every 7th day counted back from the latest, so the newest bar is always labeled
          const showLabel = (data.length - 1 - i) % 7 === 0
          return (
            <g key={d.business_date}>
              {path ? (
                <path
                  d={path}
                  fill="var(--color-chart-1)"
                  opacity={hover === null || hover === i ? 1 : 0.45}
                />
              ) : null}
              {/* hit target: the full column, bigger than the mark */}
              <rect
                x={PAD.left + i * slot}
                y={PAD.top}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                tabIndex={-1}
              />
              {showLabel ? (
                <text
                  x={x + barW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[10px]"
                >
                  {axisDate(d.business_date)}
                </text>
              ) : null}
            </g>
          )
        })}
        <line
          x1={PAD.left}
          x2={width - PAD.right}
          y1={PAD.top + plotH}
          y2={PAD.top + plotH}
          stroke="var(--color-border)"
          strokeWidth={1}
        />
      </svg>
      {hovered && hover !== null ? (
        <div
          className="bg-card pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border px-3 py-2 text-xs shadow-md"
          style={{ left: `${((PAD.left + hover * slot + slot / 2) / width) * 100}%` }}
        >
          <p className="font-medium">{formatDate(hovered.business_date)}</p>
          <p className="text-muted-foreground">
            {formatValue(hovered.total_minor)} · {hovered.sales_count} sales
          </p>
        </div>
      ) : null}
      <table className="sr-only">
        <caption>Daily sales</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Sales</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.business_date}>
              <td>{d.business_date}</td>
              <td>{d.sales_count}</td>
              <td>{formatValue(d.total_minor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
