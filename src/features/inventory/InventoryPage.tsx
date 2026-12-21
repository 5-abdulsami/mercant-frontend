import { zodResolver } from '@hookform/resolvers/zod'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { AlertTriangleIcon, BoxesIcon, SearchIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { DataTable } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Tabs } from '@/components/Tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, NativeSelect } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { EmptyState, ErrorAlert } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { formatDateTime } from '@/lib/format'

type Level = Schemas['StockLevelOut']
type Movement = Schemas['MovementOut']

const REASONS = [
  { value: 'received', label: 'Stock received' },
  { value: 'count', label: 'Stock count (set quantity)' },
  { value: 'damaged', label: 'Damaged' },
  { value: 'lost', label: 'Lost / stolen' },
  { value: 'returned', label: 'Customer return' },
  { value: 'correction', label: 'Correction' },
  { value: 'other', label: 'Other' },
] as const

const REASON_LABEL: Record<string, string> = {
  sale: 'Sale',
  initial: 'Opening stock',
  import: 'CSV import',
  ...Object.fromEntries(REASONS.map((r) => [r.value, r.label])),
}

export function InventoryPage() {
  const [tab, setTab] = useState<'levels' | 'movements'>('levels')
  return (
    <>
      <PageHeader
        title="Inventory"
        description="Stock on hand. Every change is recorded as an auditable movement."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'levels', label: 'Stock levels' },
          { value: 'movements', label: 'Movements' },
        ]}
      />
      {tab === 'levels' ? <Levels /> : <Movements />}
    </>
  )
}

function Levels() {
  const { can } = useTenantMe()
  const [q, setQ] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [adjusting, setAdjusting] = useState<Level | null>(null)
  const levels = useInfiniteQuery({
    queryKey: ['inventory', 'levels', q, lowOnly],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      unwrap(
        api.GET('/api/v1/inventory/levels', {
          params: { query: { q: q || undefined, low_only: lowOnly, cursor: pageParam } },
        }),
      ),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
  const rows = useMemo(() => levels.data?.pages.flatMap((p) => p.items) ?? [], [levels.data])
  const canAdjust = can('inventory:adjust')

  const columns = useMemo<ColumnDef<Level, unknown>[]>(
    () => [
      {
        id: 'product',
        header: 'Product',
        cell: ({ row: { original: l } }) => (
          <div>
            <p className="font-medium">{l.product_name}</p>
            <p className="text-muted-foreground text-xs">
              {[l.sku, l.barcode].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
        ),
      },
      {
        id: 'qty',
        header: 'On hand',
        meta: { className: 'text-right' },
        cell: ({ row }) => <span className="font-semibold">{row.original.quantity}</span>,
      },
      {
        id: 'threshold',
        header: 'Alert at',
        meta: { className: 'text-right' },
        cell: ({ row }) => row.original.low_stock_threshold,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row: { original: l } }) =>
          l.quantity <= 0 ? (
            <Badge variant="destructive">Out of stock</Badge>
          ) : l.is_low ? (
            <Badge variant="warning">Low</Badge>
          ) : (
            <Badge variant="success">OK</Badge>
          ),
      },
      ...(canAdjust
        ? [
            {
              id: 'actions',
              header: '',
              meta: { className: 'text-right' },
              cell: ({ row }) => (
                <Button variant="outline" size="sm" onClick={() => setAdjusting(row.original)}>
                  <SlidersHorizontalIcon />
                  Adjust
                </Button>
              ),
            } satisfies ColumnDef<Level, unknown>,
          ]
        : []),
    ],
    [canAdjust],
  )

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b p-3">
        <div className="relative min-w-56 flex-1">
          <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            className="pl-9"
            placeholder="Search products"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Button variant={lowOnly ? 'default' : 'outline'} onClick={() => setLowOnly((v) => !v)}>
          <AlertTriangleIcon />
          Low stock only
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        isLoading={levels.isLoading}
        error={levels.error}
        hasMore={levels.hasNextPage}
        loadingMore={levels.isFetchingNextPage}
        onLoadMore={() => void levels.fetchNextPage()}
        empty={
          <EmptyState
            icon={<BoxesIcon />}
            title={lowOnly ? 'Nothing is low on stock' : 'No stock-tracked products'}
          />
        }
      />
      <AdjustDialog level={adjusting} onClose={() => setAdjusting(null)} />
    </Card>
  )
}

const adjustSchema = z.object({
  reason: z.enum(REASONS.map((r) => r.value) as [string, ...string[]]),
  amount: z
    .string()
    .trim()
    .regex(/^-?\d+$/, 'Whole number'),
  note: z.string().max(500).optional(),
})
type AdjustValues = z.infer<typeof adjustSchema>

function AdjustDialog({ level, onClose }: { level: Level | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const form = useForm<AdjustValues>({
    resolver: zodResolver(adjustSchema),
    values: { reason: 'received', amount: '', note: '' },
  })
  const reason = useWatch({ control: form.control, name: 'reason' })
  const isCount = reason === 'count'
  const mutation = useMutation({
    mutationFn: (v: AdjustValues) => {
      const n = Number(v.amount)
      const sign = ['damaged', 'lost'].includes(v.reason) ? -Math.abs(n) : n
      return unwrap(
        api.POST('/api/v1/inventory/adjustments', {
          body: {
            product_id: level!.product_id,
            reason: v.reason as Schemas['AdjustmentIn']['reason'],
            note: v.note || null,
            ...(isCount ? { new_quantity: n } : { quantity_delta: sign }),
          },
        }),
      )
    },
    onSuccess: (result) => {
      toast.success(`Stock updated: ${result.product_name} now ${result.quantity}`)
      void queryClient.invalidateQueries({ queryKey: ['inventory'] })
      void queryClient.invalidateQueries({ queryKey: ['products'] })
      void queryClient.invalidateQueries({ queryKey: ['pos'] })
      onClose()
    },
  })
  return (
    <Dialog open={!!level} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            {level?.product_name} — currently <strong>{level?.quantity}</strong> on hand.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
          noValidate
        >
          <Field label="Reason" htmlFor="reason">
            <NativeSelect id="reason" {...form.register('reason')}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field
            label={isCount ? 'Counted quantity' : 'Quantity change'}
            htmlFor="amount"
            error={form.formState.errors.amount?.message}
            hint={
              isCount
                ? 'The new on-hand quantity'
                : ['damaged', 'lost'].includes(reason)
                  ? 'Will be removed from stock'
                  : 'Use a negative number to remove stock'
            }
          >
            <Input id="amount" inputMode="numeric" autoFocus {...form.register('amount')} />
          </Field>
          <Field label="Note (optional)" htmlFor="note">
            <Input id="note" {...form.register('note')} />
          </Field>
          {mutation.error ? <ErrorAlert error={mutation.error} /> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              Save adjustment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Movements() {
  const { tenant } = useTenantMe()
  const movements = useInfiniteQuery({
    queryKey: ['inventory', 'movements'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      unwrap(api.GET('/api/v1/inventory/movements', { params: { query: { cursor: pageParam } } })),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
  const rows = useMemo(() => movements.data?.pages.flatMap((p) => p.items) ?? [], [movements.data])
  const columns = useMemo<ColumnDef<Movement, unknown>[]>(
    () => [
      {
        id: 'when',
        header: 'When',
        cell: ({ row }) => formatDateTime(row.original.created_at, tenant.timezone, tenant.locale),
      },
      { id: 'product', header: 'Product', cell: ({ row }) => row.original.product_name },
      {
        id: 'reason',
        header: 'Reason',
        cell: ({ row }) => REASON_LABEL[row.original.reason] ?? row.original.reason,
      },
      {
        id: 'delta',
        header: 'Change',
        meta: { className: 'text-right' },
        cell: ({ row: { original: m } }) => (
          <span className={m.quantity_delta < 0 ? 'text-destructive' : 'text-success'}>
            {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
          </span>
        ),
      },
      {
        id: 'balance',
        header: 'Balance',
        meta: { className: 'text-right' },
        cell: ({ row }) => row.original.balance_after,
      },
      { id: 'by', header: 'By', cell: ({ row }) => row.original.actor_name ?? 'System' },
      {
        id: 'note',
        header: 'Note',
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.note ?? ''}</span>,
      },
    ],
    [tenant.timezone, tenant.locale],
  )
  return (
    <Card>
      <DataTable
        columns={columns}
        data={rows}
        isLoading={movements.isLoading}
        error={movements.error}
        hasMore={movements.hasNextPage}
        loadingMore={movements.isFetchingNextPage}
        onLoadMore={() => void movements.fetchNextPage()}
        empty={<EmptyState title="No stock movements yet" />}
      />
    </Card>
  )
}
