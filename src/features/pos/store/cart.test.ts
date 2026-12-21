import { useCart, type CartProduct } from './cart'

const cable: CartProduct = {
  id: 'p1',
  name: 'Cable',
  sku: 'C1',
  barcode: '111',
  price_minor: 45000,
  stock_quantity: 10,
  track_inventory: true,
}

describe('cart store', () => {
  beforeEach(() => useCart.getState().clear())

  it('merges repeated adds and removes at zero quantity', () => {
    const cart = useCart.getState()
    cart.add(cable)
    cart.add(cable, 2)
    expect(useCart.getState().lines[0]?.quantity).toBe(3)
    useCart.getState().setQuantity('p1', 0)
    expect(useCart.getState().lines).toHaveLength(0)
  })

  it('reuses checkout ids for retries and resets them when the cart changes', () => {
    useCart.getState().add(cable)
    const first = useCart.getState().checkoutIds()
    expect(useCart.getState().checkoutIds()).toEqual(first)
    useCart.getState().setQuantity('p1', 2)
    expect(useCart.getState().checkoutIds().saleId).not.toBe(first.saleId)
  })

  it('caps line discounts at the line amount', () => {
    useCart.getState().add(cable)
    useCart.getState().setLineDiscount('p1', 999999)
    expect(useCart.getState().lines[0]?.discountMinor).toBe(45000)
  })
})
