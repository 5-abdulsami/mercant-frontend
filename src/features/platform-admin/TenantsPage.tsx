import { useInfiniteQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { BuildingIcon, SearchIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { DataTable } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input, NativeSelect } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/misc'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { formatDate } from '@/lib/format'

type Tenant = Schemas['TenantSummaryOut']

export function TenantsPage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'' | 'active' | 'suspended'>('')
  const tenants = useInfiniteQuery({
    queryKey: ['platform', 'tenants', q, status],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      unwrap(
        api.GET('/api/v1/platform/tenants', {
          params: { query: { q: q || undefined, status: status || undefined, cursor: pageParam } },
        }),
      ),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
  const rows = useMemo(() => tenants.data?.pages.flatMap((p) => p.items) ?? [], [tenants.data])
  const columns = useMemo<ColumnDef<Tenant, unknown>[]>(
    () => [
      {
        id: 'name',
        header: 'Business',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'active' ? 'success' : 'destructive'}>
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: 'plan',
        header: 'Plan',
        cell: ({ row }) => `${row.original.plan_code} · ${row.original.subscription_status}`,
      },
      {
        id: 'renews',
        header: 'Renews',
        cell: ({ row }) => (row.original.renews_on ? formatDate(row.original.renews_on) : '—'),
      },
      { id: 'currency', header: 'Currency', cell: ({ row }) => row.original.currency_code },
      {
        id: 'created',
        header: 'Joined',
        cell: ({ row }) => formatDate(row.original.created_at.slice(0, 10)),
      },
    ],
    [],
  )
  return (
    <>
      <PageHeader
        title="Businesses"
        description="Tenant status, plans and modules. Business records are not visible here by design."
      />
      <Card>
        <div className="flex flex-wrap gap-3 border-b p-3">
          <div className="relative min-w-56 flex-1">
            <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              className="pl-9"
              placeholder="Search by name or tenant id"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <NativeSelect
            className="w-40"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            aria-label="Status"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </NativeSelect>
        </div>
        <DataTable
          columns={columns}
          data={rows}
          isLoading={tenants.isLoading}
          error={tenants.error}
          onRowClick={(t) => navigate(`/platform/tenants/${t.id}`)}
          hasMore={tenants.hasNextPage}
          loadingMore={tenants.isFetchingNextPage}
          onLoadMore={() => void tenants.fetchNextPage()}
          empty={<EmptyState icon={<BuildingIcon />} title="No businesses found" />}
        />
      </Card>
    </>
  )
}
