import { Link, Outlet } from 'react-router'
import { Brand } from '@/components/Brand'
import { Badge } from '@/components/ui/badge'
import { useMe } from '@/features/auth/useMe'
import { UserMenu } from './UserMenu'

export function PlatformLayout() {
  const { data: me } = useMe()
  return (
    <div className="flex h-full flex-col">
      <header className="bg-sidebar flex h-14 shrink-0 items-center justify-between border-b px-6">
        <div className="flex items-center gap-3">
          <Link to="/platform">
            <Brand inverted tagline={false} />
          </Link>
          <Badge variant="secondary">Platform admin</Badge>
        </div>
        <div className="text-sidebar-foreground flex items-center gap-4">
          {me?.tenant ? (
            <Link to="/app" className="text-sm hover:text-white">
              My business
            </Link>
          ) : null}
          <div className="[&_button]:text-sidebar-foreground [&_p]:text-sidebar-foreground">
            <UserMenu />
          </div>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto p-4 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
