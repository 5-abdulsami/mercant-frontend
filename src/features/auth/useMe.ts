import { useQuery } from '@tanstack/react-query'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { useSession } from './session'

export type Me = Schemas['MeOut']

export const meQueryKey = ['me'] as const

export function useMe() {
  const authenticated = useSession((s) => s.authenticated)
  return useQuery({
    queryKey: meQueryKey,
    queryFn: () => unwrap(api.GET('/api/v1/me')),
    enabled: authenticated,
    staleTime: 60_000,
  })
}

/** For components rendered inside tenant routes (guards guarantee `me` is loaded). */
export function useTenantMe() {
  const { data } = useMe()
  if (!data?.tenant) throw new Error('useTenantMe used outside a tenant route')
  const permissions = new Set(data.permissions)
  const modules = new Set(data.modules)
  return {
    me: data,
    tenant: data.tenant,
    currency: data.tenant.currency_code,
    locale: data.tenant.locale,
    can: (permission: string) => permissions.has(permission),
    hasModule: (module: string) => modules.has(module),
  }
}
