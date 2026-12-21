import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangleIcon,
  BanknoteIcon,
  PackageIcon,
  ReceiptIcon,
  ShoppingBasketIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, ErrorAlert, Skeleton } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { api, unwrap } from '@/lib/api/client'
import { formatDateTime } from '@/lib/format'
import { formatMoney, formatMoneyCompact } from '@/lib/money'
import { SalesBarChart } from './SalesBarChart'

export function DashboardPage() {
  const { currency, locale, me, tenant, hasModule } = useTenantMe()
  const dashboard = useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => unwrap(api.GET('/api/v1/reports/dashboard')),
    refetchInterval: 60_000,
  })
  const money = (minor: number) => formatMoney(minor, currency, locale)
  const d = dashboard.data
  const last30 = d?.last_30_days.reduce((sum, p) => sum + p.total_minor, 0) ?? 0

  return (
    <>
      <PageHeader
        title={`Welcome back${me.user ? `, ${me.user.full_name.split(' ')[0]}` : ''}`}
        description="Here's how your shop is doing today."
      />
      {dashboard.error ? <ErrorAlert error={dashboard.error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {d ? (
          <>
            <StatCard
              label="Sales today"
              value={money(d.today.total_minor)}
              icon={<BanknoteIcon />}
              hint={`${d.today.sales_count} receipts`}
            />
            <StatCard
              label="Average sale"
              value={money(d.today.average_sale_minor)}
              icon={<ReceiptIcon />}
              hint="Today"
            />
            <StatCard
              label="Items sold today"
              value={d.today.items_sold}
              icon={<ShoppingBasketIcon />}
            />
            <StatCard
              label="Low-stock products"
              value={
                hasModule('inventory') ? (
                  <Link className="hover:underline" to="/app/inventory">
                    {d.low_stock_count}
                  </Link>
                ) : (
                  d.low_stock_count
                )
              }
              icon={<AlertTriangleIcon />}
              tone={d.low_stock_count > 0 ? 'warning' : 'default'}
              hint={d.low_stock_count > 0 ? 'Need reordering' : 'All good'}
            />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)
        )}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Daily sales</CardTitle>
            <CardDescription>
              Last 30 days · {money(last30)}
              {d?.rollups_computed_at
                ? ` · history updated ${formatDateTime(d.rollups_computed_at, tenant.timezone, locale)}`
                : ' · history appears after the nightly rollup'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {d ? (
              <SalesBarChart
                data={d.last_30_days}
                formatValue={money}
                formatAxis={(minor) => formatMoneyCompact(minor, currency, locale)}
              />
            ) : (
              <Skeleton className="h-52" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top products</CardTitle>
            <CardDescription>By revenue, last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            {d && d.top_products.length === 0 ? (
              <EmptyState
                icon={<PackageIcon />}
                title="No sales yet"
                description="Open the POS to record your first sale."
              />
            ) : (
              <ol className="grid gap-3">
                {d?.top_products.map((p, i) => (
                  <li key={p.product_id} className="flex items-center gap-3">
                    <span className="bg-primary-soft text-accent-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.product_name}</p>
                      <p className="text-muted-foreground text-xs">{p.quantity} sold</p>
                    </div>
                    <span className="text-sm font-medium">{money(p.total_minor)}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
