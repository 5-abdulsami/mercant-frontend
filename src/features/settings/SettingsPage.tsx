import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckIcon, LockIcon, UserPlusIcon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { PageHeader } from '@/components/PageHeader'
import { Tabs } from '@/components/Tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, NativeSelect } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorAlert, FullPageSpinner } from '@/components/ui/misc'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { meQueryKey, useTenantMe } from '@/features/auth/useMe'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { formatDate } from '@/lib/format'

type Tab = 'business' | 'team' | 'plan'

export function SettingsPage() {
  const { can } = useTenantMe()
  const [tab, setTab] = useState<Tab>('business')
  const tabs: { value: Tab; label: string }[] = [
    { value: 'business', label: 'Business' },
    ...(can('users:read') ? [{ value: 'team' as const, label: 'Team' }] : []),
    { value: 'plan', label: 'Modules & plan' },
  ]
  return (
    <>
      <PageHeader
        title="Settings"
        description="Business details, receipts, tax, staff and modules."
      />
      <Tabs value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'business' ? <BusinessSettings /> : tab === 'team' ? <Team /> : <Plan />}
    </>
  )
}

const businessSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().max(40),
  address: z.string().max(300),
  receipt_header: z.string().max(300),
  receipt_footer: z.string().max(300),
  tax_percent: z.string().regex(/^\d{1,3}(\.\d{1,2})?$/, 'e.g. 17 or 17.5'),
  low_stock_threshold_default: z.string().regex(/^\d+$/, 'Whole number'),
  allow_negative_stock: z.boolean(),
})
type BusinessValues = z.infer<typeof businessSchema>

/** "17.5" -> 1750 basis points, string-based (no float arithmetic). */
function percentToBp(value: string): number {
  const [whole = '0', frac = ''] = value.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}
function bpToPercent(bp: number): string {
  return bp % 100 === 0
    ? String(bp / 100)
    : `${Math.floor(bp / 100)}.${String(bp % 100).padStart(2, '0')}`
}

function BusinessSettings() {
  const { can } = useTenantMe()
  const canWrite = can('settings:write')
  const queryClient = useQueryClient()
  const settings = useQuery({
    queryKey: ['settings'],
    queryFn: () => unwrap(api.GET('/api/v1/settings')),
  })
  const s = settings.data
  const form = useForm<BusinessValues>({
    resolver: zodResolver(businessSchema),
    values: s
      ? {
          name: s.name,
          phone: s.settings.phone ?? '',
          address: s.settings.address ?? '',
          receipt_header: s.settings.receipt_header ?? '',
          receipt_footer: s.settings.receipt_footer ?? '',
          tax_percent: bpToPercent(s.settings.tax_rate_bp ?? 0),
          low_stock_threshold_default: String(s.settings.low_stock_threshold_default ?? 5),
          allow_negative_stock: s.settings.allow_negative_stock ?? false,
        }
      : undefined,
  })
  const save = useMutation({
    mutationFn: (v: BusinessValues) =>
      unwrap(
        api.PATCH('/api/v1/settings', {
          body: {
            name: v.name,
            phone: v.phone || null,
            address: v.address || null,
            receipt_header: v.receipt_header || null,
            receipt_footer: v.receipt_footer || null,
            tax_rate_bp: percentToBp(v.tax_percent),
            low_stock_threshold_default: Number(v.low_stock_threshold_default),
            allow_negative_stock: v.allow_negative_stock,
          },
        }),
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(['settings'], data)
      void queryClient.invalidateQueries({ queryKey: meQueryKey })
      toast.success('Settings saved')
    },
  })
  if (settings.isLoading || !s) return <FullPageSpinner />
  const errors = form.formState.errors

  return (
    <Card>
      <CardContent className="pt-5">
        <form className="grid gap-5" onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate>
          <fieldset disabled={!canWrite} className="grid gap-5 disabled:opacity-80">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" htmlFor="name" error={errors.name?.message}>
                <Input id="name" {...form.register('name')} />
              </Field>
              <Field label="Phone" htmlFor="phone">
                <Input id="phone" {...form.register('phone')} />
              </Field>
            </div>
            <Field label="Address" htmlFor="address" hint="Printed on receipts">
              <Input id="address" {...form.register('address')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Receipt header" htmlFor="receipt_header">
                <Input id="receipt_header" {...form.register('receipt_header')} />
              </Field>
              <Field label="Receipt footer" htmlFor="receipt_footer">
                <Input id="receipt_footer" {...form.register('receipt_footer')} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Sales tax (%)"
                htmlFor="tax"
                error={errors.tax_percent?.message}
                hint="Added on top of prices. 0 = no tax"
              >
                <Input id="tax" inputMode="decimal" {...form.register('tax_percent')} />
              </Field>
              <Field
                label="Default low-stock alert"
                htmlFor="lsd"
                error={errors.low_stock_threshold_default?.message}
              >
                <Input
                  id="lsd"
                  inputMode="numeric"
                  {...form.register('low_stock_threshold_default')}
                />
              </Field>
              <Field
                label="Currency / timezone"
                htmlFor="cur"
                hint="Currency is fixed once sales exist"
              >
                <Input id="cur" value={`${s.currency_code} · ${s.timezone}`} disabled readOnly />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-primary size-4"
                {...form.register('allow_negative_stock')}
              />
              Allow selling when stock is zero (negative stock)
            </label>
          </fieldset>
          {save.error ? <ErrorAlert error={save.error} /> : null}
          {canWrite ? (
            <div>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : 'Save settings'}
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <LockIcon className="size-4" /> Only the business owner can change these settings.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  )
}

type Member = Schemas['MemberOut']
const ROLE_LABEL: Record<string, string> = {
  business_owner: 'Owner',
  manager: 'Manager',
  cashier: 'Cashier',
}

function Team() {
  const { me, can } = useTenantMe()
  const queryClient = useQueryClient()
  const [adding, setAdding] = useState(false)
  const members = useQuery({
    queryKey: ['members'],
    queryFn: () => unwrap(api.GET('/api/v1/users')),
  })
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Schemas['MemberUpdate'] }) =>
      unwrap(
        api.PATCH('/api/v1/users/{membership_id}', {
          params: { path: { membership_id: id } },
          body,
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['members'] }),
    onError: (e) => toast.error(e.message),
  })
  const canWrite = can('users:write')
  const isOwner = me.role === 'business_owner'
  const editable = (m: Member) =>
    canWrite &&
    m.role !== 'business_owner' &&
    m.user_id !== me.user?.id &&
    (isOwner || m.role === 'cashier')

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between">
        <div>
          <CardTitle>Team</CardTitle>
          <CardDescription className="mt-1">
            People who can sign in to your business.{' '}
            {isOwner ? '' : 'Managers can add and manage cashiers.'}
          </CardDescription>
        </div>
        {canWrite ? (
          <Button onClick={() => setAdding(true)}>
            <UserPlusIcon />
            Add person
          </Button>
        ) : null}
      </CardHeader>
      {members.error ? <ErrorAlert error={members.error} className="mx-5 mb-4" /> : null}
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.data?.map((m) => (
            <TableRow key={m.membership_id}>
              <TableCell>
                <p className="font-medium">{m.full_name}</p>
                <p className="text-muted-foreground text-xs">{m.email}</p>
              </TableCell>
              <TableCell>
                {editable(m) && isOwner ? (
                  <NativeSelect
                    className="h-8 w-32"
                    value={m.role}
                    aria-label={`Role of ${m.full_name}`}
                    onChange={(e) =>
                      update.mutate({
                        id: m.membership_id,
                        body: { role: e.target.value as Member['role'] },
                      })
                    }
                  >
                    <option value="manager">Manager</option>
                    <option value="cashier">Cashier</option>
                  </NativeSelect>
                ) : (
                  ROLE_LABEL[m.role]
                )}
              </TableCell>
              <TableCell>
                {m.is_active ? (
                  <Badge variant="success">Active</Badge>
                ) : (
                  <Badge variant="secondary">Deactivated</Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                {editable(m) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      update.mutate({ id: m.membership_id, body: { is_active: !m.is_active } })
                    }
                  >
                    {m.is_active ? 'Deactivate' : 'Reactivate'}
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <AddMemberDialog open={adding} onOpenChange={setAdding} canAddManager={isOwner} />
    </Card>
  )
}

const memberSchema = z.object({
  email: z.email('Valid email required'),
  full_name: z.string().trim().min(1, 'Required').max(120),
  role: z.enum(['manager', 'cashier']),
})
type MemberValues = z.infer<typeof memberSchema>

function AddMemberDialog({
  open,
  onOpenChange,
  canAddManager,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  canAddManager: boolean
}) {
  const queryClient = useQueryClient()
  const form = useForm<MemberValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: { email: '', full_name: '', role: 'cashier' },
  })
  const add = useMutation({
    mutationFn: (v: MemberValues) => unwrap(api.POST('/api/v1/users', { body: v })),
    onSuccess: (m) => {
      toast.success(`${m.full_name} can now sign in with ${m.email}`)
      void queryClient.invalidateQueries({ queryKey: ['members'] })
      form.reset()
      onOpenChange(false)
    },
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a person</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={form.handleSubmit((v) => add.mutate(v))} noValidate>
          <Field
            label="Full name"
            htmlFor="full_name"
            error={form.formState.errors.full_name?.message}
          >
            <Input id="full_name" autoFocus {...form.register('full_name')} />
          </Field>
          <Field
            label="Email"
            htmlFor="member_email"
            error={form.formState.errors.email?.message}
            hint="They sign in with this email"
          >
            <Input id="member_email" type="email" {...form.register('email')} />
          </Field>
          <Field label="Role" htmlFor="role">
            <NativeSelect id="role" {...form.register('role')}>
              <option value="cashier">Cashier — sells at the POS</option>
              {canAddManager ? <option value="manager">Manager — runs the shop</option> : null}
            </NativeSelect>
          </Field>
          {add.error ? <ErrorAlert error={add.error} /> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={add.isPending}>
              Add person
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Plan() {
  const { can, locale } = useTenantMe()
  const modules = useQuery({
    queryKey: ['modules'],
    queryFn: () => unwrap(api.GET('/api/v1/settings/modules')),
  })
  const subscription = useQuery({
    queryKey: ['subscription'],
    queryFn: () => unwrap(api.GET('/api/v1/settings/subscription')),
    enabled: can('settings:write'),
  })
  const sub = subscription.data
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Modules</CardTitle>
          <CardDescription>Contact support to enable or disable modules.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2">
            {modules.data?.map((m) => (
              <li
                key={m.key}
                className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
              >
                <span>
                  {m.name}
                  {m.core ? <span className="text-muted-foreground ml-2 text-xs">core</span> : null}
                </span>
                {m.enabled ? (
                  <Badge variant="success">
                    <CheckIcon className="mr-1 size-3" />
                    Enabled
                  </Badge>
                ) : (
                  <Badge variant="secondary">Off</Badge>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      {sub ? (
        <Card>
          <CardHeader>
            <CardTitle>Plan</CardTitle>
            <CardDescription>Plans are managed by Mercant support.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <p className="text-2xl font-semibold">{sub.plan.name}</p>
            <p>
              Status: <Badge>{sub.status}</Badge>
              {sub.renews_on ? (
                <span className="text-muted-foreground ml-2">
                  until {formatDate(sub.renews_on, locale)}
                </span>
              ) : null}
            </p>
            <p className="text-muted-foreground">
              Up to {sub.plan.max_users ?? 'unlimited'} team members ·{' '}
              {sub.plan.max_products ?? 'unlimited'} products
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
