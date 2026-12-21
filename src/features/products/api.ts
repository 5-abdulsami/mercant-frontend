import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap, type Schemas } from '@/lib/api/client'

export type Product = Schemas['ProductOut']
export type Category = Schemas['CategoryOut']

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => unwrap(api.GET('/api/v1/catalog/categories')),
  })
}

export function useProducts(filters: {
  q?: string
  category_id?: string
  include_inactive?: boolean
}) {
  return useInfiniteQuery({
    queryKey: ['products', filters],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      unwrap(
        api.GET('/api/v1/catalog/products', {
          params: {
            query: {
              q: filters.q || undefined,
              category_id: filters.category_id || undefined,
              include_inactive: filters.include_inactive,
              cursor: pageParam,
              limit: 50,
            },
          },
        }),
      ),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  })
}

export function useInvalidateCatalog() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [['products'], ['categories'], ['pos'], ['inventory']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}

export function useSaveProduct() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id?: string
      body: Schemas['ProductCreate'] | Schemas['ProductUpdate']
    }) =>
      id
        ? unwrap(
            api.PATCH('/api/v1/catalog/products/{product_id}', {
              params: { path: { product_id: id } },
              body: body as Schemas['ProductUpdate'],
            }),
          )
        : unwrap(api.POST('/api/v1/catalog/products', { body: body as Schemas['ProductCreate'] })),
    onSuccess: () => invalidate(),
  })
}
