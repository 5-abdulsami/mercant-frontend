import {
  ArrowLeftRightIcon,
  BarChart3Icon,
  BoxesIcon,
  LayoutDashboardIcon,
  MenuIcon,
  PackageIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldIcon,
  ShoppingCartIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/ui/button'
import { useTenantMe } from '@/features/auth/useMe'
import { cn } from '@/lib/utils'
import { UserMenu } from './UserMenu'

interface NavItem {
  to: string
  label: string
  icon: React.ReactNode
  module?: string
  permission?: string
  end?: boolean
}

const NAV: NavItem[] = [
  {
    to: '/app',
    label: 'Dashboard',
    icon: <LayoutDashboardIcon />,
    module: 'reports',
    permission: 'reports:read',
    end: true,
  },
  { to: '/app/products', label: 'Products', icon: <PackageIcon />, module: 'catalog' },
  {
    to: '/app/inventory',
    label: 'Inventory',
    icon: <BoxesIcon />,
    module: 'inventory',
    permission: 'inventory:read',
  },
  { to: '/app/sales', label: 'Sales', icon: <ReceiptIcon />, module: 'sales' },
  {
    to: '/app/reports',
    label: 'Reports',
    icon: <BarChart3Icon />,
    module: 'reports',
    permission: 'reports:read',
  },
  {
    to: '/app/imports-exports',
    label: 'Imports & exports',
    icon: <ArrowLeftRightIcon />,
    module: 'imports_exports',
    permission: 'imports_exports:manage',
  },
  { to: '/app/settings', label: 'Settings', icon: <SettingsIcon /> },
]

export function AppLayout() {
  const { me, tenant, can, hasModule } = useTenantMe()
  const [open, setOpen] = useState(false)
  const items = NAV.filter(
    (item) =>
      (!item.module || hasModule(item.module)) && (!item.permission || can(item.permission)),
  )

  const nav = (
    <nav className="flex flex-col gap-1 px-3">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors [&_svg]:size-4',
              isActive
                ? 'bg-white/10 font-medium text-white'
                : 'text-sidebar-foreground/80 hover:bg-white/5 hover:text-white',
            )
          }
        >
          {item.icon}
          {item.label}
        </NavLink>
      ))}
      {me.is_platform_admin ? (
        <NavLink
          to="/platform"
          className="text-sidebar-foreground/80 mt-4 flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-white/5 [&_svg]:size-4"
        >
          <ShieldIcon />
          Platform admin
        </NavLink>
      ) : null}
    </nav>
  )

  return (
    <div className="flex h-full">
      <aside
        className={cn(
          'bg-sidebar fixed inset-y-0 left-0 z-40 flex w-60 flex-col gap-6 py-5 transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="px-5">
          <Brand inverted />
        </div>
        {nav}
      </aside>
      {open ? (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-card flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 lg:px-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Menu"
            >
              <MenuIcon />
            </Button>
            <p className="truncate font-medium">{tenant.name}</p>
          </div>
          <div className="flex items-center gap-2">
            {hasModule('pos') && can('sales:create') ? (
              <Button asChild size="sm">
                <Link to="/pos">
                  <ShoppingCartIcon />
                  Open POS
                </Link>
              </Button>
            ) : null}
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
