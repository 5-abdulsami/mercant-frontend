import { useQueryClient } from '@tanstack/react-query'
import { PrinterIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { FullPageSpinner, Kbd } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { Receipt } from '@/features/sales/components/Receipt'
import { useBusinessSettings, type Sale } from './api'
import { CartPanel } from './components/CartPanel'
import { PaymentDialog } from './components/PaymentDialog'
import { ProductPicker } from './components/ProductPicker'
import { computeTotals } from './lib/calc'
import { useCart } from './store/cart'

export function PosPage() {
  const { currency, locale, can } = useTenantMe()
  const settings = useBusinessSettings()
  const lines = useCart((s) => s.lines)
  const saleDiscount = useCart((s) => s.saleDiscountMinor)
  const add = useCart((s) => s.add)
  const searchRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [paying, setPaying] = useState(false)
  const [completed, setCompleted] = useState<Sale | null>(null)

  const taxRateBp = settings.data?.settings.tax_rate_bp ?? 0
  const totals = useMemo(
    () =>
      computeTotals(
        lines.map((l) => ({
          unitPriceMinor: l.unitPriceMinor,
          quantity: l.quantity,
          discountMinor: l.discountMinor,
        })),
        saleDiscount,
        taxRateBp,
      ),
    [lines, saleDiscount, taxRateBp],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'F9' && lines.length > 0 && !completed) {
        e.preventDefault()
        setPaying(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lines.length, completed])

  if (settings.isLoading) return <FullPageSpinner />

  const newSale = () => {
    setCompleted(null)
    setTimeout(() => searchRef.current?.focus(), 0)
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[1fr_400px]">
      <section className="min-h-0 p-4">
        <ProductPicker
          ref={searchRef}
          currency={currency}
          locale={locale}
          onAdd={(product) => add(product)}
        />
      </section>
      <section className="min-h-0 border-l">
        <CartPanel
          currency={currency}
          locale={locale}
          totals={totals}
          taxRateBp={taxRateBp}
          canDiscount={can('sales:discount')}
          onPay={() => setPaying(true)}
        />
      </section>

      <PaymentDialog
        open={paying}
        onOpenChange={setPaying}
        totals={totals}
        currency={currency}
        locale={locale}
        onCompleted={(sale) => {
          useCart.getState().clear()
          setPaying(false)
          setCompleted(sale)
          toast.success(`Sale ${sale.receipt_number} recorded`)
          void queryClient.invalidateQueries({ queryKey: ['pos'] })
        }}
      />

      <Dialog open={!!completed} onOpenChange={(open) => !open && newSale()}>
        <DialogContent className="max-w-sm" onKeyDown={(e) => e.key === 'Enter' && newSale()}>
          <DialogTitle className="text-center">Sale complete</DialogTitle>
          {completed ? <Receipt sale={completed} /> : null}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <PrinterIcon />
              Print
            </Button>
            <Button onClick={newSale} autoFocus>
              New sale <Kbd>Enter</Kbd>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
