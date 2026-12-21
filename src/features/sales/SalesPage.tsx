import { useInfiniteQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { ReceiptIcon, SearchIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { DataTable } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { formatDateTime, PAYMENT_METHOD_LABELS } from '@/lib/format'
import { formatMoney } from '@/lib/money'

type SaleSummary = Schemas['SaleSummaryOut']

export function SalesPage() {
  const { tenant, locale, can } = useTenantMe()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const sales = useInfiniteQuery({
    queryKey: ['sales', q, from, to],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      unwrap(
        api.GET('/api/v1/sales', {
          params: {
            query: {
              q: q || undefined,
              date_from: from || undefined,
              date_to: to || undefined,
              cursor: pageParam,
            },
          },
        }),
      ),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
  const rows = useMemo(() => sales.data?.pages.flatMap((p) => p.items) ?? [], [sales.data])
  const columns = useMemo<ColumnDef<SaleSummary, unknown>[]>(
    () => [
      {
        id: 'receipt',
        header: 'Receipt',
        cell: ({ row }) => (
          <span className="font-mono font-medium">{row.original.receipt_number}</span>
        ),
      },
      {
        id: 'when',
        header: 'Date',
        cell: ({ row }) => formatDateTime(row.original.created_at, tenant.timezone, locale),
      },
      { id: 'cashier', header: 'Cashier', cell: ({ row }) => row.original.cashier_name },
      {
        id: 'method',
        header: 'Payment',
        cell: ({ row }) => (
          <Badge variant="secondary">{PAYMENT_METHOD_LABELS[row.original.payment_method]}</Badge>
        ),
      },
      {
        id: 'items',
        header: 'Items',
        meta: { className: 'text-right' },
        cell: ({ row }) => row.original.item_count,
      },
      {
        id: 'total',
        header: 'Total',
        meta: { className: 'text-right' },
        cell: ({ row }) => (
          <span className="font-medium">
            {formatMoney(row.original.total_minor, row.original.currency_code, locale)}
          </span>
        ),
      },
    ],
    [tenant.timezone, locale],
  )
  return (
    <>
      <PageHeader
        title="Sales"
        description={
          can('sales:read_all') ? 'Every sale recorded in your shop.' : 'Sales you have recorded.'
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <div className="relative min-w-48 flex-1">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="pl-9"
              placeholder="Receipt number, e.g. R1-000123"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Input
            type="date"
            className="w-40"
            aria-label="From date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="date"
            className="w-40"
            aria-label="To date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <DataTable
          columns={columns}
          data={rows}
          isLoading={sales.isLoading}
          error={sales.error}
          onRowClick={(s) => navigate(`/app/sales/${s.id}`)}
          hasMore={sales.hasNextPage}
          loadingMore={sales.isFetchingNextPage}
          onLoadMore={() => void sales.fetchNextPage()}
          empty={<EmptyState icon={<ReceiptIcon />} title="No sales found" />}
        />
      </Card>
    </>
  )
}
