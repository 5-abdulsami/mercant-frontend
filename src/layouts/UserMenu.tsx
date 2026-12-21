import { useQueryClient } from '@tanstack/react-query'
import { LogOutIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { signOut } from '@/features/auth/session'
import { useMe } from '@/features/auth/useMe'

const ROLE_LABELS: Record<string, string> = {
  business_owner: 'Owner',
  manager: 'Manager',
  cashier: 'Cashier',
}

export function UserMenu({ compact }: { compact?: boolean }) {
  const { data: me } = useMe()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const name = me?.user?.full_name ?? me?.email ?? ''
  return (
    <div className="flex items-center gap-3">
      {!compact ? (
        <div className="hidden text-right leading-tight sm:block">
          <p className="text-sm font-medium">{name}</p>
          <p className="text-muted-foreground text-xs">
            {me?.role ? ROLE_LABELS[me.role] : me?.is_platform_admin ? 'Platform admin' : ''}
          </p>
        </div>
      ) : null}
      <Button
        variant="ghost"
        size="icon"
        title="Sign out"
        aria-label="Sign out"
        onClick={async () => {
          await signOut()
          queryClient.clear()
          navigate('/login', { replace: true })
        }}
      >
        <LogOutIcon />
      </Button>
    </div>
  )
}
