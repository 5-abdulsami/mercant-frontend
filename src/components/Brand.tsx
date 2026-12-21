import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0f766e" />
      <path d="M8 23V9h3.2l4.8 7 4.8-7H24v14h-3.2v-8.6L16 21l-4.8-6.6V23z" fill="#fff" />
    </svg>
  )
}

export function Brand({ tagline = true, inverted }: { tagline?: boolean; inverted?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark />
      <div className="leading-tight">
        <p className={cn('font-semibold tracking-tight', inverted && 'text-white')}>Mercant</p>
        {tagline ? (
          <p
            className={cn(
              'text-xs',
              inverted ? 'text-sidebar-foreground/70' : 'text-muted-foreground',
            )}
          >
            Run Your Retail.
          </p>
        ) : null}
      </div>
    </div>
  )
}
