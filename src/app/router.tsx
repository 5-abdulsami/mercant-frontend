import { createBrowserRouter } from 'react-router'
import { FullPageSpinner } from '@/components/ui/misc'
import { appRoutes } from '@/routes/app'
import { authRoutes } from '@/routes/auth'
import { platformRoutes } from '@/routes/platform'
import { posRoutes } from '@/routes/pos'
import { HomeRedirect, NotFoundPage, RouteErrorPage } from '@/routes/guards'

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <FullPageSpinner />,
    children: [
      { path: '/', element: <HomeRedirect /> },
      ...authRoutes,
      ...posRoutes,
      ...appRoutes,
      ...platformRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
