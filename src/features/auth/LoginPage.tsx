import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorAlert } from '@/components/ui/misc'
import { AuthShell } from './AuthShell'
import { authProvider, signInCognito, signInMock, useSession } from './session'

const schema = z.object({ email: z.email('Enter a valid email address') })
type Values = z.infer<typeof schema>

const DEMO_ACCOUNTS = [
  { email: 'owner@example.com', label: 'Owner' },
  { email: 'cashier@example.com', label: 'Cashier' },
  { email: 'admin@example.com', label: 'Platform admin' },
]

export function LoginPage() {
  const authenticated = useSession((s) => s.authenticated)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<unknown>(null)
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } })

  if (authenticated) return <Navigate to="/" replace />

  const login = async (email: string) => {
    setError(null)
    try {
      await signInMock(email)
      queryClient.clear()
      navigate('/', { replace: true })
    } catch (e) {
      setError(e)
    }
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="text-muted-foreground mt-1 mb-6 text-sm">
        New here? Sign in with your email and set up your shop in a minute.
      </p>
      {authProvider === 'cognito' ? (
        <Button className="w-full" size="lg" onClick={() => void signInCognito()}>
          Continue to sign in
        </Button>
      ) : (
        <>
          <form
            className="grid gap-4"
            onSubmit={form.handleSubmit((values) => login(values.email))}
            noValidate
          >
            <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                {...form.register('email')}
              />
            </Field>
            {error ? <ErrorAlert error={error} /> : null}
            <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <div className="mt-8 rounded-lg border border-dashed p-4">
            <p className="text-muted-foreground mb-2 text-xs font-medium uppercase">
              Local development · demo accounts
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <Button
                  key={account.email}
                  variant="outline"
                  size="sm"
                  onClick={() => void login(account.email)}
                >
                  {account.label}
                </Button>
              ))}
            </div>
          </div>
        </>
      )}
    </AuthShell>
  )
}
