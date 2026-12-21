import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorAlert, Spinner } from '@/components/ui/misc'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useTenantMe } from '@/features/auth/useMe'
import { api, unwrap } from '@/lib/api/client'
import { addDaysIso, formatDate, PAYMENT_METHOD_LABELS, todayIso } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

export function ReportsPage() {
  const { currency, locale, tenant } = useTenantMe()
  const today = todayIso(tenant.timezone)
  const [from, setFrom] = useState(addDaysIso(today, -6))
  const [to, setTo] = useState(today)
  const report = useQuery({
    queryKey: ['reports', 'daily', from, to],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/reports/daily-sales', {
          params: { query: { date_from: from, date_to: to } },
        }),
      ),
    enabled: !!from && !!to && from <= to,
  })
  const money = (minor: number) => formatMoney(minor, currency, locale)
  const rows = report.data?.rows ?? []
  const totals = report.data?.totals

  return (
    <>
      <PageHeader
        title="Reports"
        description="Daily sales by business day (in your shop's timezone)."
      />
      <Card>
        <div className="flex flex-wrap items-end gap-3 border-b p-3">
          <div className="grid gap-1">
            <Label htmlFor="from">From</Label>
            <Input
              id="from"
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="to">To</Label>
            <Input
              id="to"
              type="date"
              value={to}
              min={from}
              max={today}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          {[7, 30, 90].map((days) => (
            <button
              key={days}
              type="button"
              className="hover:bg-muted h-9 rounded-md border px-3 text-sm"
              onClick={() => {
                setTo(today)
                setFrom(addDaysIso(today, -(days - 1)))
              }}
            >
              Last {days} days
            </button>
          ))}
        </div>
        {report.error ? <ErrorAlert error={report.error} className="m-3" /> : null}
        {report.isLoading ? (
          <div className="p-6">
            <Spinner />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title="No sales in this period" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Sales</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead className="text-right">Discounts</TableHead>
                <TableHead className="text-right">Tax</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>By payment method</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...rows, ...(totals ? [{ ...totals, business_date: '' }] : [])].map((row) => {
                const isTotal = row.business_date === ''
                return (
                  <TableRow
                    key={row.business_date || 'total'}
                    className={cn(isTotal && 'bg-muted/50 font-semibold')}
                  >
                    <TableCell>
                      {isTotal ? 'Total' : formatDate(row.business_date, locale)}
                      {!isTotal && row.is_live ? <Badge className="ml-2">Live</Badge> : null}
                    </TableCell>
                    <TableCell className="text-right">{row.sales_count}</TableCell>
                    <TableCell className="text-right">{row.items_sold}</TableCell>
                    <TableCell className="text-right">{money(row.discount_minor)}</TableCell>
                    <TableCell className="text-right">{money(row.tax_minor)}</TableCell>
                    <TableCell className="text-right">{money(row.total_minor)}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {Object.entries(row.by_payment_method)
                        .map(([m, v]) => `${PAYMENT_METHOD_LABELS[m] ?? m}: ${money(v)}`)
                        .join(' · ')}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
        <p className="text-muted-foreground border-t p-3 text-xs">
          Past days come from nightly rollups; today is calculated live.
        </p>
      </Card>
    </>
  )
}
