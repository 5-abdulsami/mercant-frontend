import { useQuery } from '@tanstack/react-query'
import { ArrowLeftIcon, PrinterIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorAlert, FullPageSpinner } from '@/components/ui/misc'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { api, unwrap } from '@/lib/api/client'
import { formatDateTime, PAYMENT_METHOD_LABELS } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { Receipt } from './components/Receipt'

export function SaleDetailPage() {
  const { saleId = '' } = useParams()
  const sale = useQuery({
    queryKey: ['sales', 'detail', saleId],
    queryFn: () =>
      unwrap(api.GET('/api/v1/sales/{sale_id}', { params: { path: { sale_id: saleId } } })),
  })
  if (sale.isLoading) return <FullPageSpinner />
  if (sale.error || !sale.data) return <ErrorAlert error={sale.error} />
  const s = sale.data
  const money = (minor: number) => formatMoney(minor, s.currency_code, s.business.locale)

  return (
    <>
      <PageHeader
        title={`Sale ${s.receipt_number}`}
        description={`${formatDateTime(s.created_at, s.business.timezone, s.business.locale)} · ${s.cashier_name}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/app/sales">
                <ArrowLeftIcon />
                All sales
              </Link>
            </Button>
            <Button onClick={() => window.print()}>
              <PrinterIcon />
              Print receipt
            </Button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {s.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <p className="font-medium">{item.product_name}</p>
                    <p className="text-muted-foreground text-xs">{item.sku ?? ''}</p>
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">{money(item.unit_price_minor)}</TableCell>
                  <TableCell className="text-right">
                    {item.discount_minor ? money(item.discount_minor) : '—'}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {money(item.line_total_minor)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <CardContent className="mt-4 grid gap-1 border-t pt-4 text-sm">
            <Row label="Subtotal" value={money(s.subtotal_minor)} />
            <Row label="Sale discount" value={money(s.discount_minor)} />
            <Row label={`Tax (${s.tax_rate_bp / 100}%)`} value={money(s.tax_minor)} />
            <Row label="Total" value={money(s.total_minor)} strong />
            <Row
              label={`Paid (${PAYMENT_METHOD_LABELS[s.payment_method]})`}
              value={money(s.amount_tendered_minor)}
            />
            <Row label="Change" value={money(s.change_minor)} />
            {s.note ? <p className="text-muted-foreground mt-2">Note: {s.note}</p> : null}
          </CardContent>
        </Card>
        <div>
          <p className="text-muted-foreground mb-2 text-sm font-medium">Receipt preview</p>
          <Receipt sale={s} className="shadow-sm" />
        </div>
      </div>
    </>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-base font-semibold' : ''}`}>
      <span className={strong ? '' : 'text-muted-foreground'}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
