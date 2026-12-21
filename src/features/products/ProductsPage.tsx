import type { ColumnDef } from '@tanstack/react-table'
import { PackageIcon, PlusIcon, SearchIcon, TagsIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, NativeSelect } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { formatMoney } from '@/lib/money'
import { useCategories, useProducts, type Product } from './api'
import { CategoriesDialog } from './CategoriesDialog'
import { ProductFormDialog } from './ProductFormDialog'
import { ProductImage } from './ProductImage'

export function ProductsPage() {
  const { currency, locale, can } = useTenantMe()
  const canWrite = can('catalog:write')
  const [q, setQ] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const categories = useCategories()
  const products = useProducts({ q, category_id: categoryId, include_inactive: includeInactive })
  const rows = useMemo(() => products.data?.pages.flatMap((p) => p.items) ?? [], [products.data])

  const columns = useMemo<ColumnDef<Product, unknown>[]>(
    () => [
      {
        id: 'name',
        header: 'Product',
        cell: ({ row: { original: p } }) => (
          <div className="flex items-center gap-3">
            <ProductImage
              thumbnailUrl={p.thumbnail_url}
              imageUrl={p.image_url}
              className="size-9 shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{p.name}</p>
              <p className="text-muted-foreground text-xs">
                {[p.sku, p.barcode].filter(Boolean).join(' · ') || '—'}
              </p>
            </div>
          </div>
        ),
      },
      { id: 'category', header: 'Category', cell: ({ row }) => row.original.category_name ?? '—' },
      {
        id: 'price',
        header: 'Price',
        meta: { className: 'text-right' },
        cell: ({ row }) => formatMoney(row.original.price_minor, currency, locale),
      },
      {
        id: 'stock',
        header: 'Stock',
        meta: { className: 'text-right' },
        cell: ({ row: { original: p } }) =>
          p.track_inventory ? (
            <span
              className={
                (p.stock_quantity ?? 0) <= (p.low_stock_threshold ?? 0)
                  ? 'text-warning font-medium'
                  : ''
              }
            >
              {p.stock_quantity}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) =>
          row.original.is_active ? (
            <Badge variant="success">Active</Badge>
          ) : (
            <Badge variant="secondary">Inactive</Badge>
          ),
      },
    ],
    [currency, locale],
  )

  return (
    <>
      <PageHeader
        title="Products"
        description="Your catalog: prices, codes, categories and stock tracking."
        actions={
          canWrite ? (
            <>
              <Button variant="outline" onClick={() => setCategoriesOpen(true)}>
                <TagsIcon />
                Categories
              </Button>
              <Button
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <PlusIcon />
                New product
              </Button>
            </>
          ) : null
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <div className="relative min-w-56 flex-1">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="pl-9"
              placeholder="Search name, SKU or barcode"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <NativeSelect
            className="w-48"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-label="Category"
          >
            <option value="">All categories</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
            />
            Show inactive
          </label>
        </div>
        <DataTable
          columns={columns}
          data={rows}
          isLoading={products.isLoading}
          error={products.error}
          onRowClick={
            canWrite
              ? (p) => {
                  setEditing(p)
                  setFormOpen(true)
                }
              : undefined
          }
          hasMore={products.hasNextPage}
          loadingMore={products.isFetchingNextPage}
          onLoadMore={() => void products.fetchNextPage()}
          empty={
            <EmptyState
              icon={<PackageIcon />}
              title={q ? 'No matching products' : 'No products yet'}
              description={
                q ? undefined : 'Add products one by one, or import a CSV from Imports & exports.'
              }
            />
          }
        />
      </Card>
      <ProductFormDialog
        product={editing ? (rows.find((r) => r.id === editing.id) ?? editing) : null}
        open={formOpen}
        onOpenChange={setFormOpen}
      />
      <CategoriesDialog open={categoriesOpen} onOpenChange={setCategoriesOpen} />
    </>
  )
}
