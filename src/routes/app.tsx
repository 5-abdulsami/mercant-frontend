import type { RouteObject } from 'react-router'
import { AppLayout } from '@/layouts/AppLayout'
import { RequireAuth, RequireTenant } from './guards'

export const appRoutes: RouteObject[] = [
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequireTenant />,
        children: [
          {
            path: '/app',
            element: <AppLayout />,
            children: [
              {
                element: <RequireTenant module="reports" permission="reports:read" />,
                children: [
                  {
                    index: true,
                    lazy: () =>
                      import('@/features/reports/DashboardPage').then((m) => ({
                        Component: m.DashboardPage,
                      })),
                  },
                  {
                    path: 'reports',
                    lazy: () =>
                      import('@/features/reports/ReportsPage').then((m) => ({
                        Component: m.ReportsPage,
                      })),
                  },
                ],
              },
              {
                path: 'products',
                lazy: () =>
                  import('@/features/products/ProductsPage').then((m) => ({
                    Component: m.ProductsPage,
                  })),
              },
              {
                element: <RequireTenant module="inventory" permission="inventory:read" />,
                children: [
                  {
                    path: 'inventory',
                    lazy: () =>
                      import('@/features/inventory/InventoryPage').then((m) => ({
                        Component: m.InventoryPage,
                      })),
                  },
                ],
              },
              {
                element: <RequireTenant module="sales" />,
                children: [
                  {
                    path: 'sales',
                    lazy: () =>
                      import('@/features/sales/SalesPage').then((m) => ({
                        Component: m.SalesPage,
                      })),
                  },
                  {
                    path: 'sales/:saleId',
                    lazy: () =>
                      import('@/features/sales/SaleDetailPage').then((m) => ({
                        Component: m.SaleDetailPage,
                      })),
                  },
                ],
              },
              {
                element: (
                  <RequireTenant module="imports_exports" permission="imports_exports:manage" />
                ),
                children: [
                  {
                    path: 'imports-exports',
                    lazy: () =>
                      import('@/features/imports-exports/ImportsExportsPage').then((m) => ({
                        Component: m.ImportsExportsPage,
                      })),
                  },
                ],
              },
              {
                path: 'settings',
                lazy: () =>
                  import('@/features/settings/SettingsPage').then((m) => ({
                    Component: m.SettingsPage,
                  })),
              },
            ],
          },
        ],
      },
    ],
  },
]
