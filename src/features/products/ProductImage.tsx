import { ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

/** Shows the thumbnail (made asynchronously by Lambda), falling back to the original. */
export function ProductImage({
  thumbnailUrl,
  imageUrl,
  className,
}: {
  thumbnailUrl?: string | null
  imageUrl?: string | null
  className?: string
}) {
  const [src, setSrc] = useState(thumbnailUrl ?? imageUrl ?? null)
  if (!src)
    return (
      <div
        className={cn(
          'bg-muted text-muted-foreground flex items-center justify-center rounded-md',
          className,
        )}
      >
        <ImageIcon className="size-4" />
      </div>
    )
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      className={cn('bg-muted rounded-md object-cover', className)}
      onError={() => setSrc(src === thumbnailUrl && imageUrl ? imageUrl : null)}
    />
  )
}
