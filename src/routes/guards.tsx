/**
 * Route guards shape navigation only. Authorization is enforced by the backend on every request.
 */
import { Navigate, Outlet, isRouteErrorResponse, useLocation, useRouteError } from 'react-router'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { ErrorAlert, FullPageSpinner } from '@/components/ui/misc'
import { signOut, useSession } from '@/features/auth/session'
import { useMe, type Me } from '@/features/auth/useMe'

export function homePathFor(me: Me): string {
  if (me.needs_onboarding) return me.is_platform_admin ? '/platform' : '/onboarding'
  const permissions = new Set(me.permissions)
  const modules = new Set(me.modules)
  if (me.role === 'cashier' && modules.has('pos')) return '/pos'
  if (permissions.has('reports:read') && modules.has('reports')) return '/app'
  return '/app/products'
}

export function RequireAuth() {
  const authenticated = useSession((s) => s.authenticated)
  const location = useLocation()
  if (!authenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

function CenteredMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <Brand />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-muted-foreground max-w-md">{body}</p>
      <Button variant="outline" onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  )
}

/** Requires an onboarded, active business (optionally a module and permission). */
export function RequireTenant({ module, permission }: { module?: string; permission?: string }) {
  const { data: me, isLoading, error } = useMe()
  if (isLoading) return <FullPageSpinner />
  if (error || !me) return <ErrorAlert error={error} className="m-6" />
  if (me.needs_onboarding || !me.tenant) return <Navigate to="/onboarding" replace />
  if (me.tenant.status !== 'active')
    return (
      <CenteredMessage
        title="Account suspended"
        body="This business account is currently suspended. Please contact Mercant support."
      />
    )
  if (
    (module && !me.modules?.includes(module)) ||
    (permission && !me.permissions?.includes(permission))
  )
    return <Navigate to={homePathFor(me)} replace />
  return <Outlet />
}

export function RequirePlatformAdmin() {
  const { data: me, isLoading } = useMe()
  if (isLoading) return <FullPageSpinner />
  if (!me?.is_platform_admin) return <Navigate to="/" replace />
  return <Outlet />
}

export function HomeRedirect() {
  const authenticated = useSession((s) => s.authenticated)
  const { data: me, isLoading, error } = useMe()
  if (!authenticated) return <Navigate to="/login" replace />
  if (isLoading) return <FullPageSpinner />
  if (error || !me) return <ErrorAlert error={error} className="m-6" />
  return <Navigate to={homePathFor(me)} replace />
}

export function NotFoundPage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-primary text-5xl font-semibold">404</p>
      <p className="text-muted-foreground">This page does not exist.</p>
      <Button asChild variant="outline">
        <a href="/">Go home</a>
      </Button>
    </div>
  )
}

export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unexpected error'
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground max-w-md text-sm">{message}</p>
      <Button onClick={() => window.location.assign('/')}>Reload</Button>
    </div>
  )
}
