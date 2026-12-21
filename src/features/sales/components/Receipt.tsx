import type { Schemas } from '@/lib/api/client'
import { formatDateTime, PAYMENT_METHOD_LABELS } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

type Sale = Schemas['SaleOut']

/** Printable receipt (80 mm). Uses only server data: snapshots, server totals, receipt number. */
export function Receipt({ sale, className }: { sale: Sale; className?: string }) {
  const { business } = sale
  const money = (minor: number) => formatMoney(minor, sale.currency_code, business.locale)
  return (
    <div
      className={cn(
        'print-receipt mx-auto w-full max-w-[320px] rounded-md border bg-white p-4 font-mono text-[12px] leading-snug text-black',
        className,
      )}
    >
      <div className="text-center">
        <p className="text-sm font-bold">{business.name}</p>
        {business.address ? <p>{business.address}</p> : null}
        {business.phone ? <p>Tel: {business.phone}</p> : null}
        {business.receipt_header ? <p className="mt-1">{business.receipt_header}</p> : null}
      </div>
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex justify-between">
        <span>Receipt</span>
        <span className="font-bold">{sale.receipt_number}</span>
      </div>
      <div className="flex justify-between">
        <span>Date</span>
        <span>{formatDateTime(sale.created_at, business.timezone, business.locale)}</span>
      </div>
      <div className="flex justify-between">
        <span>Cashier</span>
        <span>{sale.cashier_name}</span>
      </div>
      <div className="my-2 border-t border-dashed border-black" />
      {sale.items.map((item) => (
        <div key={item.id} className="mb-1">
          <p>{item.product_name}</p>
          <div className="flex justify-between">
            <span>
              {item.quantity} × {money(item.unit_price_minor)}
            </span>
            <span>{money(item.unit_price_minor * item.quantity)}</span>
          </div>
          {item.discount_minor > 0 ? (
            <div className="flex justify-between">
              <span> Discount</span>
              <span>-{money(item.discount_minor)}</span>
            </div>
          ) : null}
        </div>
      ))}
      <div className="my-2 border-t border-dashed border-black" />
      <Row label="Subtotal" value={money(sale.subtotal_minor)} />
      {sale.discount_minor > 0 ? (
        <Row label="Discount" value={`-${money(sale.discount_minor)}`} />
      ) : null}
      {sale.tax_minor > 0 ? (
        <Row label={`Tax (${sale.tax_rate_bp / 100}%)`} value={money(sale.tax_minor)} />
      ) : null}
      <Row label="TOTAL" value={money(sale.total_minor)} bold />
      <div className="my-2 border-t border-dashed border-black" />
      <Row
        label={PAYMENT_METHOD_LABELS[sale.payment_method] ?? sale.payment_method}
        value={money(sale.amount_tendered_minor)}
      />
      {sale.change_minor > 0 ? <Row label="Change" value={money(sale.change_minor)} /> : null}
      <p className="mt-1">Items: {sale.item_count}</p>
      {business.receipt_footer ? (
        <p className="mt-3 text-center">{business.receipt_footer}</p>
      ) : null}
    </div>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={cn('flex justify-between', bold && 'text-sm font-bold')}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}
