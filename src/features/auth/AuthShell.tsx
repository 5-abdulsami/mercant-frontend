import type * as React from 'react'
import { Brand } from '@/components/Brand'

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid h-full lg:grid-cols-2">
      <div className="bg-sidebar text-sidebar-foreground hidden flex-col justify-between p-10 lg:flex">
        <Brand inverted />
        <div>
          <p className="text-3xl leading-tight font-semibold text-white">
            Sell faster. Know your stock.
            <br />
            Run your retail.
          </p>
          <p className="text-sidebar-foreground/80 mt-4 max-w-md">
            Point of sale, products, inventory and reports for independent shops — from any browser.
          </p>
        </div>
        <p className="text-sidebar-foreground/60 text-xs">© Mercant</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
