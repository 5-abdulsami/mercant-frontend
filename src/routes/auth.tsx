import type { RouteObject } from 'react-router'
import { RequireAuth } from './guards'

export const authRoutes: RouteObject[] = [
  {
    path: '/login',
    lazy: () => import('@/features/auth/LoginPage').then((m) => ({ Component: m.LoginPage })),
  },
  {
    path: '/auth/callback',
    lazy: () => import('@/features/auth/CallbackPage').then((m) => ({ Component: m.CallbackPage })),
  },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/onboarding',
        lazy: () =>
          import('@/features/onboarding/OnboardingPage').then((m) => ({
            Component: m.OnboardingPage,
          })),
      },
    ],
  },
]
