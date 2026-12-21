import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input, NativeSelect } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorAlert, FullPageSpinner } from '@/components/ui/misc'
import { AuthShell } from '@/features/auth/AuthShell'
import { meQueryKey, useMe } from '@/features/auth/useMe'
import { api, unwrap } from '@/lib/api/client'
import { SUPPORTED_CURRENCIES } from '@/lib/money'

const TIMEZONES = [
  'Asia/Karachi',
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Qatar',
  'Asia/Kolkata',
  'Asia/Dhaka',
  'Asia/Colombo',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Toronto',
  'Australia/Sydney',
  'UTC',
]

const schema = z.object({
  business_name: z.string().trim().min(2, 'At least 2 characters').max(120),
  owner_name: z.string().trim().min(1, 'Required').max(120),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(300).optional(),
  currency_code: z.string(),
  timezone: z.string(),
})
type Values = z.infer<typeof schema>

export function OnboardingPage() {
  const { data: me, isLoading } = useMe()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      business_name: '',
      owner_name: '',
      currency_code: 'PKR',
      timezone: 'Asia/Karachi',
    },
  })
  const mutation = useMutation({
    mutationFn: (values: Values) =>
      unwrap(
        api.POST('/api/v1/onboarding', {
          body: {
            ...values,
            phone: values.phone || null,
            address: values.address || null,
            locale: 'en-PK',
          },
        }),
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(meQueryKey, data)
      navigate('/', { replace: true })
    },
  })

  if (isLoading) return <FullPageSpinner />
  if (me && !me.needs_onboarding) return <Navigate to="/" replace />
  const errors = form.formState.errors

  return (
    <AuthShell>
      <h1 className="text-2xl font-semibold tracking-tight">Set up your shop</h1>
      <p className="text-muted-foreground mt-1 mb-6 text-sm">
        We'll create your business, a main branch and a register. You can change these later.
      </p>
      <form
        className="grid gap-4"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
        noValidate
      >
        <Field label="Business name" htmlFor="business_name" error={errors.business_name?.message}>
          <Input
            id="business_name"
            autoFocus
            placeholder="e.g. Hall Road Electronics"
            {...form.register('business_name')}
          />
        </Field>
        <Field label="Your name" htmlFor="owner_name" error={errors.owner_name?.message}>
          <Input id="owner_name" autoComplete="name" {...form.register('owner_name')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Currency" htmlFor="currency_code">
            <NativeSelect id="currency_code" {...form.register('currency_code')}>
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Timezone" htmlFor="timezone">
            <NativeSelect id="timezone" {...form.register('timezone')}>
              {TIMEZONES.map((tz) => (
                <option key={tz}>{tz}</option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <Field label="Phone (optional)" htmlFor="phone">
          <Input id="phone" autoComplete="tel" {...form.register('phone')} />
        </Field>
        <Field label="Address (optional)" htmlFor="address" hint="Printed on receipts">
          <Input id="address" {...form.register('address')} />
        </Field>
        {mutation.error ? <ErrorAlert error={mutation.error} /> : null}
        <Button type="submit" size="lg" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creating your shop…' : 'Create my shop'}
        </Button>
      </form>
    </AuthShell>
  )
}
