import type { RouteObject } from 'react-router'
import { PosLayout } from '@/layouts/PosLayout'
import { RequireAuth, RequireTenant } from './guards'

export const posRoutes: RouteObject[] = [
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequireTenant module="pos" permission="sales:create" />,
        children: [
          {
            path: '/pos',
            element: <PosLayout />,
            children: [
              {
                index: true,
                lazy: () =>
                  import('@/features/pos/PosPage').then((m) => ({ Component: m.PosPage })),
              },
            ],
          },
        ],
      },
    ],
  },
]
