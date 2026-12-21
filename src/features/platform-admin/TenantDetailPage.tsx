import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeftIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, NativeSelect } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorAlert, FullPageSpinner } from '@/components/ui/misc'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { formatDate } from '@/lib/format'

type Detail = Schemas['TenantDetailOut']

export function TenantDetailPage() {
  const { tenantId = '' } = useParams()
  const queryClient = useQueryClient()
  const key = ['platform', 'tenant', tenantId]
  const detail = useQuery({
    queryKey: key,
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/platform/tenants/{tenant_id}', {
          params: { path: { tenant_id: tenantId } },
        }),
      ),
  })
  const onSaved = (data: Detail) => {
    queryClient.setQueryData(key, data)
    void queryClient.invalidateQueries({ queryKey: ['platform', 'tenants'] })
    toast.success('Saved')
  }
  if (detail.isLoading) return <FullPageSpinner />
  if (detail.error || !detail.data) return <ErrorAlert error={detail.error} />
  const t = detail.data

  return (
    <>
      <PageHeader
        title={t.name}
        description={`${t.id} · owner ${t.owner_email ?? '—'} · ${t.currency_code} · ${t.timezone}`}
        actions={
          <Button asChild variant="outline">
            <Link to="/platform">
              <ArrowLeftIcon />
              All businesses
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active users" value={t.active_users} />
        <StatCard label="Products" value={t.product_count} />
        <StatCard label="Sales (30 days)" value={t.sales_last_30_days} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <StatusCard tenant={t} onSaved={onSaved} />
        <SubscriptionCard tenant={t} onSaved={onSaved} />
        <ModulesCard tenant={t} onSaved={onSaved} />
      </div>
    </>
  )
}

function StatusCard({ tenant, onSaved }: { tenant: Detail; onSaved: (d: Detail) => void }) {
  const [reason, setReason] = useState('')
  const next = tenant.status === 'active' ? 'suspended' : 'active'
  const mutation = useMutation({
    mutationFn: () =>
      unwrap(
        api.PUT('/api/v1/platform/tenants/{tenant_id}/status', {
          params: { path: { tenant_id: tenant.id } },
          body: { status: next, reason },
        }),
      ),
    onSuccess: (d) => {
      setReason('')
      onSaved(d)
    },
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status</CardTitle>
        <CardDescription>
          Currently{' '}
          <Badge variant={tenant.status === 'active' ? 'success' : 'destructive'}>
            {tenant.status}
          </Badge>
          {tenant.status_reason ? (
            <span className="mt-1 block">Reason: {tenant.status_reason}</span>
          ) : null}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Field label="Reason (audited)" htmlFor="reason">
          <Input
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Unpaid invoice"
          />
        </Field>
        {mutation.error ? <ErrorAlert error={mutation.error} /> : null}
        <Button
          variant={next === 'suspended' ? 'destructive' : 'default'}
          disabled={reason.trim().length < 3 || mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {next === 'suspended' ? 'Suspend business' : 'Reactivate business'}
        </Button>
      </CardContent>
    </Card>
  )
}

function SubscriptionCard({ tenant, onSaved }: { tenant: Detail; onSaved: (d: Detail) => void }) {
  const plans = useQuery({
    queryKey: ['platform', 'plans'],
    queryFn: () => unwrap(api.GET('/api/v1/platform/plans')),
  })
  const [plan, setPlan] = useState(tenant.plan_code)
  const [status, setStatus] = useState(
    tenant.subscription_status as Schemas['SubscriptionUpdate']['status'],
  )
  const [renews, setRenews] = useState(tenant.renews_on ?? '')
  const [notes, setNotes] = useState(tenant.subscription_notes ?? '')
  const mutation = useMutation({
    mutationFn: () =>
      unwrap(
        api.PUT('/api/v1/platform/tenants/{tenant_id}/subscription', {
          params: { path: { tenant_id: tenant.id } },
          body: { plan_code: plan, status, renews_on: renews || null, notes: notes || null },
        }),
      ),
    onSuccess: onSaved,
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription</CardTitle>
        <CardDescription>
          Manual billing. {tenant.renews_on ? `Renews ${formatDate(tenant.renews_on)}.` : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Field label="Plan" htmlFor="plan">
          <NativeSelect id="plan" value={plan} onChange={(e) => setPlan(e.target.value)}>
            {plans.data?.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name} ({p.max_users ?? '∞'} users, {p.max_products ?? '∞'} products)
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Status" htmlFor="sub-status">
          <NativeSelect
            id="sub-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            {['trialing', 'active', 'expired', 'cancelled'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Renews on" htmlFor="renews">
          <Input
            id="renews"
            type="date"
            value={renews}
            onChange={(e) => setRenews(e.target.value)}
          />
        </Field>
        <Field label="Notes" htmlFor="notes">
          <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {mutation.error ? <ErrorAlert error={mutation.error} /> : null}
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          Save subscription
        </Button>
      </CardContent>
    </Card>
  )
}

function ModulesCard({ tenant, onSaved }: { tenant: Detail; onSaved: (d: Detail) => void }) {
  const mutation = useMutation({
    mutationFn: (modules: Record<string, boolean>) =>
      unwrap(
        api.PUT('/api/v1/platform/tenants/{tenant_id}/modules', {
          params: { path: { tenant_id: tenant.id } },
          body: { modules },
        }),
      ),
    onSuccess: onSaved,
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Modules</CardTitle>
        <CardDescription>Dependencies are validated by the server.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        {tenant.modules.map((m) => (
          <label
            key={m.key}
            className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
          >
            <span>
              {m.name}
              {m.depends_on.length ? (
                <span className="text-muted-foreground block text-xs">
                  needs {m.depends_on.join(', ')}
                </span>
              ) : null}
            </span>
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={m.enabled}
              disabled={m.core || mutation.isPending}
              onChange={(e) => mutation.mutate({ [m.key]: e.target.checked })}
            />
          </label>
        ))}
        {mutation.error ? <ErrorAlert error={mutation.error} /> : null}
      </CardContent>
    </Card>
  )
}
