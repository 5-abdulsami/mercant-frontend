import { create } from 'zustand'

export interface CartProduct {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  price_minor: number
  stock_quantity?: number | null
  track_inventory: boolean
}

export interface CartLine {
  productId: string
  name: string
  sku: string | null
  unitPriceMinor: number
  quantity: number
  discountMinor: number
  stockQuantity: number | null
}

/** Ids reused when retrying the same checkout, so a retry can never create a second sale. */
interface PendingCheckout {
  saleId: string
  idempotencyKey: string
}

interface CartState {
  lines: CartLine[]
  saleDiscountMinor: number
  pending: PendingCheckout | null
  add: (product: CartProduct, quantity?: number) => void
  setQuantity: (productId: string, quantity: number) => void
  setLineDiscount: (productId: string, discountMinor: number) => void
  setSaleDiscount: (discountMinor: number) => void
  remove: (productId: string) => void
  updatePrices: (prices: Record<string, number>) => void
  clear: () => void
  checkoutIds: () => PendingCheckout
}

// Any change to the cart means a different request body, so it needs new checkout ids.
const changed = { pending: null }

export const useCart = create<CartState>((set, get) => ({
  lines: [],
  saleDiscountMinor: 0,
  pending: null,
  add: (product, quantity = 1) =>
    set((state) => {
      const existing = state.lines.find((l) => l.productId === product.id)
      if (existing) {
        return {
          ...changed,
          lines: state.lines.map((l) =>
            l.productId === product.id ? { ...l, quantity: l.quantity + quantity } : l,
          ),
        }
      }
      const line: CartLine = {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unitPriceMinor: product.price_minor,
        quantity,
        discountMinor: 0,
        stockQuantity: product.track_inventory ? (product.stock_quantity ?? null) : null,
      }
      return { ...changed, lines: [...state.lines, line] }
    }),
  setQuantity: (productId, quantity) =>
    set((state) => ({
      ...changed,
      lines:
        quantity <= 0
          ? state.lines.filter((l) => l.productId !== productId)
          : state.lines.map((l) =>
              l.productId === productId
                ? {
                    ...l,
                    quantity,
                    discountMinor: Math.min(l.discountMinor, l.unitPriceMinor * quantity),
                  }
                : l,
            ),
    })),
  setLineDiscount: (productId, discountMinor) =>
    set((state) => ({
      ...changed,
      lines: state.lines.map((l) =>
        l.productId === productId
          ? {
              ...l,
              discountMinor: Math.max(0, Math.min(discountMinor, l.unitPriceMinor * l.quantity)),
            }
          : l,
      ),
    })),
  setSaleDiscount: (discountMinor) =>
    set({ ...changed, saleDiscountMinor: Math.max(0, discountMinor) }),
  remove: (productId) =>
    set((state) => ({ ...changed, lines: state.lines.filter((l) => l.productId !== productId) })),
  updatePrices: (prices) =>
    set((state) => ({
      ...changed,
      lines: state.lines.map((l) =>
        prices[l.productId] !== undefined
          ? { ...l, unitPriceMinor: prices[l.productId]!, discountMinor: 0 }
          : l,
      ),
    })),
  clear: () => set({ lines: [], saleDiscountMinor: 0, pending: null }),
  checkoutIds: () => {
    const current = get().pending
    if (current) return current
    const pending = { saleId: crypto.randomUUID(), idempotencyKey: crypto.randomUUID() }
    set({ pending })
    return pending
  },
}))
