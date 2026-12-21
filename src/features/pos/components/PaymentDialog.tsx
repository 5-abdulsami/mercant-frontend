import { useQueryClient } from '@tanstack/react-query'
import { BanknoteIcon, CreditCardIcon, LandmarkIcon, WalletIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { MoneyInput } from '@/components/MoneyInput'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { ErrorAlert } from '@/components/ui/misc'
import { ApiError } from '@/lib/api/client'
import { formatMoney, minorDigits } from '@/lib/money'
import { cn } from '@/lib/utils'
import { useCreateSale, type Sale } from '../api'
import { changeDue, quickCashAmounts, type Totals } from '../lib/calc'
import { useCart } from '../store/cart'

type Method = 'cash' | 'card' | 'bank_transfer' | 'other'

const METHODS: { value: Method; label: string; icon: React.ReactNode }[] = [
  { value: 'cash', label: 'Cash', icon: <BanknoteIcon /> },
  { value: 'card', label: 'Card', icon: <CreditCardIcon /> },
  { value: 'bank_transfer', label: 'Bank transfer', icon: <LandmarkIcon /> },
  { value: 'other', label: 'Other', icon: <WalletIcon /> },
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  totals: Totals
  currency: string
  locale: string
  onCompleted: (sale: Sale) => void
}

export function PaymentDialog({
  open,
  onOpenChange,
  totals,
  currency,
  locale,
  onCompleted,
}: Props) {
  const [method, setMethod] = useState<Method>('cash')
  const [tendered, setTendered] = useState<number | null>(null)
  const createSale = useCreateSale()
  const queryClient = useQueryClient()
  const money = (minor: number) => formatMoney(minor, currency, locale)

  const total = totals.totalMinor
  const amount = method === 'cash' ? (tendered ?? total) : total
  const insufficient = amount < total

  const submit = () => {
    if (insufficient || createSale.isPending) return
    const cart = useCart.getState()
    const { saleId, idempotencyKey } = cart.checkoutIds()
    createSale.mutate(
      {
        idempotencyKey,
        body: {
          id: saleId,
          lines: cart.lines.map((l) => ({
            product_id: l.productId,
            quantity: l.quantity,
            unit_price_minor: l.unitPriceMinor,
            discount_minor: l.discountMinor,
          })),
          discount_minor: totals.discountMinor,
          payment_method: method,
          amount_tendered_minor: amount,
          expected_total_minor: total,
        },
      },
      {
        onSuccess: (sale) => {
          setTendered(null)
          setMethod('cash')
          createSale.reset()
          onCompleted(sale)
        },
        onError: (error) => {
          if (!(error instanceof ApiError)) return
          if (error.code === 'price_changed') {
            const products = (error.problem.products ?? []) as {
              product_id: string
              price_minor: number
            }[]
            useCart
              .getState()
              .updatePrices(Object.fromEntries(products.map((p) => [p.product_id, p.price_minor])))
            toast.warning(
              'Prices changed since the products were added. The cart was updated — please review.',
            )
            onOpenChange(false)
          } else if (error.code === 'totals_mismatch') {
            void queryClient.invalidateQueries({ queryKey: ['settings'] })
            toast.warning('Tax settings changed. Totals were refreshed — please review.')
            onOpenChange(false)
          }
          void queryClient.invalidateQueries({ queryKey: ['pos'] })
        },
      },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!createSale.isPending) onOpenChange(next)
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Payment</DialogTitle>
          <DialogDescription>
            Record how the customer paid. Mercant does not process payments.
          </DialogDescription>
        </DialogHeader>
        <div className="bg-primary-soft rounded-lg p-4 text-center">
          <p className="text-accent-foreground text-sm">Amount due</p>
          <p className="text-accent-foreground text-3xl font-bold tracking-tight">{money(total)}</p>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {METHODS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMethod(m.value)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-md border p-2 text-xs [&_svg]:size-5',
                method === m.value
                  ? 'border-primary bg-primary-soft text-accent-foreground'
                  : 'hover:bg-muted',
              )}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>
        {method === 'cash' ? (
          <div className="grid gap-2">
            <Label htmlFor="tendered">Cash received</Label>
            <MoneyInput
              id="tendered"
              currency={currency}
              value={tendered}
              onChange={setTendered}
              placeholder={money(total)}
              autoFocus
              className="h-12 text-lg"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
              }}
            />
            <div className="flex flex-wrap gap-2">
              {quickCashAmounts(total, 10 ** minorDigits(currency)).map((value) => (
                <Button key={value} variant="outline" size="sm" onClick={() => setTendered(value)}>
                  {value === total ? 'Exact' : money(value)}
                </Button>
              ))}
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-muted-foreground">Change</span>
              <span className={cn('text-2xl font-semibold', insufficient && 'text-destructive')}>
                {insufficient ? 'Not enough' : money(changeDue(total, amount))}
              </span>
            </div>
          </div>
        ) : null}
        {createSale.error ? (
          <div className="grid gap-2">
            <ErrorAlert error={createSale.error} />
            {createSale.error instanceof ApiError && createSale.error.code === 'network_error' ? (
              <p className="text-muted-foreground text-xs">
                Retrying is safe — the same sale will never be recorded twice.
              </p>
            ) : null}
          </div>
        ) : null}
        <Button
          size="xl"
          onClick={submit}
          disabled={insufficient || createSale.isPending}
          autoFocus={method !== 'cash'}
        >
          {createSale.isPending ? 'Recording sale…' : createSale.error ? 'Retry' : 'Complete sale'}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
