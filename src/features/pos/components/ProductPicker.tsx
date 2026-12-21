import { PackageIcon, ScanBarcodeIcon, SearchIcon } from 'lucide-react'
import { forwardRef, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Kbd, Skeleton } from '@/components/ui/misc'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { lookupByCode, useProductSearch, useQuickProducts, type Product } from '../api'

interface Props {
  currency: string
  locale: string
  onAdd: (product: Product) => void
}

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

/**
 * Search box + results. Barcode scanners type the code and press Enter: we try an exact
 * barcode/SKU lookup first, then fall back to the highlighted search result.
 */
export const ProductPicker = forwardRef<HTMLInputElement, Props>(function ProductPicker(
  { currency, locale, onAdd },
  ref,
) {
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const debounced = useDebounced(query.trim(), 150)
  const search = useProductSearch(debounced)
  const quick = useQuickProducts()
  const results: Product[] = debounced ? (search.data ?? []) : (quick.data?.items ?? [])

  const add = (product: Product) => {
    if (!product.is_active) return
    onAdd(product)
    setQuery('')
  }

  /** Resolve a scanned/typed code. The input is cleared first so rapid scans never collide. */
  const resolveCode = async (code: string, fallback: Product | undefined) => {
    setQuery('')
    setHighlight(0)
    const exact = await lookupByCode(code)
    if (exact) return onAdd(exact)
    if (fallback) return onAdd(fallback)
    toast.error(`No product found for “${code}”`)
  }

  const onKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, Math.max(results.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Escape') {
      setQuery('')
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const code = query.trim()
      if (!code) return
      await resolveCode(code, debounced === code ? results[highlight] : undefined)
    }
  }

  const money = (minor: number) => formatMoney(minor, currency, locale)
  const loading = debounced ? search.isLoading : quick.isLoading

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative">
        <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-5 -translate-y-1/2" />
        <Input
          ref={ref}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setHighlight(0)
          }}
          onKeyDown={onKeyDown}
          placeholder="Search name, SKU or scan barcode…"
          className="h-12 pr-20 pl-10 text-base"
          autoFocus
          aria-label="Search products"
        />
        <span className="text-muted-foreground absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1">
          <ScanBarcodeIcon className="size-4" />
          <Kbd>F2</Kbd>
        </span>
      </div>
      <p className="text-muted-foreground mt-3 mb-2 text-xs font-medium uppercase">
        {debounced ? `Results for “${debounced}”` : 'Products'}
      </p>
      <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto pb-2 md:grid-cols-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-24" />)
          : results.map((product, index) => {
              const out = product.track_inventory && (product.stock_quantity ?? 0) <= 0
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => add(product)}
                  className={cn(
                    'bg-card hover:border-primary focus-visible:ring-ring flex h-24 flex-col justify-between rounded-lg border p-3 text-left shadow-xs focus-visible:ring-2 focus-visible:outline-none',
                    index === highlight && debounced && 'border-primary ring-primary ring-1',
                  )}
                >
                  <span className="line-clamp-2 text-sm leading-tight font-medium">
                    {product.name}
                  </span>
                  <span className="flex items-end justify-between gap-1">
                    <span className="text-primary font-semibold">{money(product.price_minor)}</span>
                    {product.track_inventory ? (
                      <span
                        className={cn(
                          'text-xs',
                          out ? 'text-destructive' : 'text-muted-foreground',
                        )}
                      >
                        {out ? 'Out of stock' : `${product.stock_quantity} left`}
                      </span>
                    ) : null}
                  </span>
                </button>
              )
            })}
        {!loading && results.length === 0 ? (
          <div className="text-muted-foreground col-span-full flex flex-col items-center gap-2 py-10">
            <PackageIcon className="size-8" />
            <p className="text-sm">{debounced ? 'No matching products' : 'No products yet'}</p>
          </div>
        ) : null}
      </div>
    </div>
  )
})
