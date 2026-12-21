import type { RouteObject } from 'react-router'
import { PlatformLayout } from '@/layouts/PlatformLayout'
import { RequireAuth, RequirePlatformAdmin } from './guards'

export const platformRoutes: RouteObject[] = [
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequirePlatformAdmin />,
        children: [
          {
            path: '/platform',
            element: <PlatformLayout />,
            children: [
              {
                index: true,
                lazy: () =>
                  import('@/features/platform-admin/TenantsPage').then((m) => ({
                    Component: m.TenantsPage,
                  })),
              },
              {
                path: 'tenants/:tenantId',
                lazy: () =>
                  import('@/features/platform-admin/TenantDetailPage').then((m) => ({
                    Component: m.TenantDetailPage,
                  })),
              },
            ],
          },
        ],
      },
    ],
  },
]
