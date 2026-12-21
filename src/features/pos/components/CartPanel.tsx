import { MinusIcon, PlusIcon, ShoppingCartIcon, Trash2Icon } from 'lucide-react'
import { MoneyInput } from '@/components/MoneyInput'
import { Button } from '@/components/ui/button'
import { EmptyState, Kbd } from '@/components/ui/misc'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Totals } from '../lib/calc'
import { useCart } from '../store/cart'

interface Props {
  currency: string
  locale: string
  totals: Totals
  taxRateBp: number
  canDiscount: boolean
  onPay: () => void
}

export function CartPanel({ currency, locale, totals, taxRateBp, canDiscount, onPay }: Props) {
  const { lines, saleDiscountMinor, setQuantity, setLineDiscount, setSaleDiscount, remove, clear } =
    useCart()
  const money = (minor: number) => formatMoney(minor, currency, locale)

  return (
    <div className="bg-card flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <p className="font-semibold">Current sale</p>
        {lines.length ? (
          <Button variant="ghost" size="sm" onClick={() => clear()}>
            Clear
          </Button>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {lines.length === 0 ? (
          <EmptyState
            icon={<ShoppingCartIcon />}
            title="Cart is empty"
            description="Scan a barcode or pick a product to start a sale."
          />
        ) : (
          <ul className="divide-y">
            {lines.map((line, index) => {
              const overStock = line.stockQuantity !== null && line.quantity > line.stockQuantity
              return (
                <li key={line.productId} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{line.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {money(line.unitPriceMinor)} each
                        {overStock ? (
                          <span className="text-destructive ml-2">
                            only {line.stockQuantity} in stock
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{money(totals.lineTotals[index] ?? 0)}</p>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      aria-label={`Decrease ${line.name}`}
                      onClick={() => setQuantity(line.productId, line.quantity - 1)}
                    >
                      <MinusIcon />
                    </Button>
                    <input
                      className="border-input h-8 w-14 rounded-md border text-center text-sm"
                      inputMode="numeric"
                      aria-label={`Quantity of ${line.name}`}
                      value={line.quantity}
                      onChange={(e) => {
                        const value = Number(e.target.value.replace(/\D/g, ''))
                        if (Number.isSafeInteger(value)) setQuantity(line.productId, value)
                      }}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      aria-label={`Increase ${line.name}`}
                      onClick={() => setQuantity(line.productId, line.quantity + 1)}
                    >
                      <PlusIcon />
                    </Button>
                    {canDiscount ? (
                      <div className="ml-auto w-28">
                        <MoneyInput
                          currency={currency}
                          value={line.discountMinor || null}
                          onChange={(v) => setLineDiscount(line.productId, v ?? 0)}
                          placeholder="Discount"
                          className="h-8 text-right text-xs"
                        />
                      </div>
                    ) : (
                      <span className="ml-auto" />
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground size-8"
                      aria-label={`Remove ${line.name}`}
                      onClick={() => remove(line.productId)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="bg-muted/40 border-t px-4 py-3 text-sm">
        <SummaryRow label="Subtotal" value={money(totals.subtotalMinor)} />
        {canDiscount ? (
          <div className="flex items-center justify-between py-1">
            <span className="text-muted-foreground">Sale discount</span>
            <div className="w-28">
              <MoneyInput
                currency={currency}
                value={saleDiscountMinor || null}
                onChange={(v) => setSaleDiscount(v ?? 0)}
                placeholder="0"
                className="h-8 text-right"
              />
            </div>
          </div>
        ) : null}
        {taxRateBp > 0 ? (
          <SummaryRow label={`Tax (${taxRateBp / 100}%)`} value={money(totals.taxMinor)} />
        ) : null}
        <div className="mt-2 flex items-baseline justify-between">
          <span className="font-medium">Total</span>
          <span className="text-2xl font-bold tracking-tight" data-testid="cart-total">
            {money(totals.totalMinor)}
          </span>
        </div>
        <Button
          size="xl"
          className={cn('mt-3 w-full')}
          disabled={lines.length === 0}
          onClick={onPay}
        >
          Charge {money(totals.totalMinor)}
          <Kbd>F9</Kbd>
        </Button>
      </div>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-0.5">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  )
}
