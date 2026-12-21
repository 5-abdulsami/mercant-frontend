import { expect, test, type Page } from '@playwright/test'

const unique = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

async function signInAndOnboard(page: Page, email: string, business: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Set up your shop' })).toBeVisible()
  await page.getByLabel('Business name').fill(business)
  await page.getByLabel('Your name').fill('E2E Owner')
  await page.getByRole('button', { name: 'Create my shop' }).click()
  await expect(page.getByRole('heading', { name: /Welcome back/ })).toBeVisible()
}

test('owner onboards, adds a product and completes a POS sale with a receipt', async ({ page }) => {
  await signInAndOnboard(page, unique(), 'E2E Corner Store')

  // Add a product with opening stock
  await page.getByRole('link', { name: 'Products' }).click()
  await page.getByRole('button', { name: 'New product' }).click()
  await page.getByLabel('Name').fill('E2E Mineral Water 1.5L')
  await page.getByLabel('Barcode').fill('E2E-0001')
  await page.getByLabel(/^Price/).fill('120')
  await page.getByLabel('Opening stock').fill('10')
  await page.getByRole('button', { name: 'Save product' }).click()
  await expect(page.getByRole('cell', { name: /E2E Mineral Water/ })).toBeVisible()

  // Sell it at the POS using a "barcode scan" (type + Enter)
  await page.getByRole('link', { name: 'Open POS' }).click()
  const search = page.getByLabel('Search products')
  await search.fill('E2E-0001')
  await search.press('Enter')
  await search.fill('E2E-0001')
  await search.press('Enter')
  await expect(page.getByTestId('cart-total')).toContainText('240')

  await page.keyboard.press('F9')
  await page.getByLabel('Cash received').fill('500')
  await expect(page.getByText(/Change/)).toBeVisible()
  await page.getByRole('button', { name: 'Complete sale' }).click()

  await expect(page.getByRole('heading', { name: 'Sale complete' })).toBeVisible()
  await expect(page.getByRole('dialog').getByText('R1-000001')).toBeVisible()
  await page.getByRole('button', { name: /New sale/ }).click()
  await expect(page.getByText('Cart is empty')).toBeVisible()

  // Stock went down by 2 and the sale appears in history
  await page.getByRole('link', { name: 'Back office' }).click()
  await page.getByRole('link', { name: 'Sales' }).click()
  await expect(page.getByRole('cell', { name: 'R1-000001' })).toBeVisible()
  await page.getByRole('link', { name: 'Inventory' }).click()
  await expect(page.getByRole('row', { name: /E2E Mineral Water.*8/ })).toBeVisible()
})

test('unauthenticated users are sent to sign in', async ({ page }) => {
  await page.goto('/app/products')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})
