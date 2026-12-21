import { useMutation, useQuery } from '@tanstack/react-query'
import { api, unwrap, type Schemas } from '@/lib/api/client'

export type Product = Schemas['ProductOut']
export type Sale = Schemas['SaleOut']
export type SaleCreate = Schemas['SaleCreate']

export function useBusinessSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => unwrap(api.GET('/api/v1/settings')),
    staleTime: 5 * 60_000,
  })
}

export function useProductSearch(q: string) {
  return useQuery({
    queryKey: ['pos', 'search', q],
    queryFn: () =>
      unwrap(api.GET('/api/v1/catalog/products/search', { params: { query: { q, limit: 12 } } })),
    enabled: q.trim().length > 0,
    staleTime: 10_000,
    placeholderData: (previous) => previous,
  })
}

export function useQuickProducts() {
  return useQuery({
    queryKey: ['pos', 'quick'],
    queryFn: () =>
      unwrap(api.GET('/api/v1/catalog/products', { params: { query: { limit: 24 } } })),
    staleTime: 60_000,
  })
}

export async function lookupByCode(code: string): Promise<Product | null> {
  const { data, response } = await api.GET('/api/v1/catalog/products/lookup', {
    params: { query: { code } },
  })
  return response.ok && data ? data : null
}

export function useCreateSale() {
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: SaleCreate; idempotencyKey: string }) =>
      unwrap(
        api.POST('/api/v1/sales', {
          body,
          params: { header: { 'Idempotency-Key': idempotencyKey } },
        }),
      ),
  })
}
