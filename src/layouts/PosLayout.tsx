import { LayoutGridIcon } from 'lucide-react'
import { Link, Outlet } from 'react-router'
import { BrandMark } from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { useTenantMe } from '@/features/auth/useMe'
import { UserMenu } from './UserMenu'

/** POS: full-height, keyboard-first, minimal chrome and no animation. */
export function PosLayout() {
  const { me, tenant } = useTenantMe()
  const canUseApp = me.role !== 'cashier'
  return (
    <div className="flex h-full flex-col">
      <header className="bg-card flex h-12 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-3">
          <BrandMark className="size-7" />
          <div className="leading-tight">
            <p className="text-sm font-semibold">{tenant.name}</p>
            <p className="text-muted-foreground text-xs">
              {me.pos_register?.name} · {me.user?.full_name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canUseApp ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/app">
                <LayoutGridIcon />
                Back office
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to="/app/sales">My sales</Link>
            </Button>
          )}
          <UserMenu compact />
        </div>
      </header>
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
