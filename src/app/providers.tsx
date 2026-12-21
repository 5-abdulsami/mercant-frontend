import { QueryClientProvider } from '@tanstack/react-query'
import type * as React from 'react'
import { Toaster } from 'sonner'
import { queryClient } from './query-client'

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  )
}
