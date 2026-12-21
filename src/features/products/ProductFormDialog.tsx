import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { UploadIcon } from 'lucide-react'
import { useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { MoneyInput } from '@/components/MoneyInput'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, NativeSelect } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ErrorAlert } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { api, unwrap } from '@/lib/api/client'
import { uploadPresigned } from '@/lib/upload'
import { useCategories, useInvalidateCatalog, useSaveProduct, type Product } from './api'
import { ProductImage } from './ProductImage'

const optionalInt = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d+$/.test(v), 'Whole number')

const schema = z.object({
  name: z.string().trim().min(1, 'Required').max(200),
  sku: z.string().trim().max(64),
  barcode: z.string().trim().max(64),
  category_id: z.string(),
  price_minor: z.number({ error: 'Enter a valid price' }).int().min(0),
  cost_minor: z.number().int().min(0).nullable(),
  low_stock_threshold: optionalInt,
  initial_stock: optionalInt,
  track_inventory: z.boolean(),
  is_active: z.boolean(),
})
type Values = z.infer<typeof schema>

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export function ProductFormDialog({
  product,
  open,
  onOpenChange,
}: {
  product: Product | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { currency } = useTenantMe()
  const categories = useCategories()
  const save = useSaveProduct()
  const invalidate = useInvalidateCatalog()
  const fileRef = useRef<HTMLInputElement>(null)
  const isEdit = !!product

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      name: product?.name ?? '',
      sku: product?.sku ?? '',
      barcode: product?.barcode ?? '',
      category_id: product?.category_id ?? '',
      price_minor: product?.price_minor ?? (null as unknown as number),
      cost_minor: product?.cost_minor ?? null,
      low_stock_threshold: product?.low_stock_threshold?.toString() ?? '',
      initial_stock: '',
      track_inventory: product?.track_inventory ?? true,
      is_active: product?.is_active ?? true,
    },
  })

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!product) return
      if (!IMAGE_TYPES.includes(file.type as (typeof IMAGE_TYPES)[number]))
        throw new Error('Use a JPEG, PNG or WebP image')
      const presigned = await unwrap(
        api.POST('/api/v1/catalog/products/{product_id}/image-upload', {
          params: { path: { product_id: product.id } },
          body: { content_type: file.type as (typeof IMAGE_TYPES)[number], size_bytes: file.size },
        }),
      )
      await uploadPresigned(presigned, file)
      await unwrap(
        api.PUT('/api/v1/catalog/products/{product_id}/image', {
          params: { path: { product_id: product.id } },
          body: { object_key: presigned.object_key },
        }),
      )
    },
    onSuccess: async () => {
      await invalidate()
      toast.success('Image uploaded')
    },
  })

  const onSubmit = (values: Values) => {
    const body = {
      name: values.name,
      sku: values.sku || null,
      barcode: values.barcode || null,
      category_id: values.category_id || null,
      price_minor: values.price_minor,
      cost_minor: values.cost_minor,
      low_stock_threshold:
        values.low_stock_threshold === '' ? null : Number(values.low_stock_threshold),
      track_inventory: values.track_inventory,
      is_active: values.is_active,
      ...(isEdit
        ? {}
        : { initial_stock: values.initial_stock === '' ? 0 : Number(values.initial_stock) }),
    }
    save.mutate(
      { id: product?.id, body },
      {
        onSuccess: () => {
          toast.success(isEdit ? 'Product updated' : 'Product created')
          onOpenChange(false)
        },
      },
    )
  }

  const errors = form.formState.errors
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit product' : 'New product'}</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          {isEdit ? (
            <div className="flex items-center gap-4">
              <ProductImage
                key={product.image_url ?? 'none'}
                thumbnailUrl={product.thumbnail_url}
                imageUrl={product.image_url}
                className="size-20"
              />
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept={IMAGE_TYPES.join(',')}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) upload.mutate(file)
                    e.target.value = ''
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  disabled={upload.isPending}
                >
                  <UploadIcon />
                  {upload.isPending
                    ? 'Uploading…'
                    : product.image_url
                      ? 'Replace image'
                      : 'Upload image'}
                </Button>
                <p className="text-muted-foreground mt-1 text-xs">JPEG, PNG or WebP, up to 5 MB.</p>
                {upload.error ? <ErrorAlert error={upload.error} className="mt-2" /> : null}
              </div>
            </div>
          ) : null}
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input id="name" autoFocus {...form.register('name')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="SKU" htmlFor="sku" error={errors.sku?.message}>
              <Input id="sku" {...form.register('sku')} />
            </Field>
            <Field label="Barcode" htmlFor="barcode" error={errors.barcode?.message}>
              <Input id="barcode" {...form.register('barcode')} />
            </Field>
            <Field label="Category" htmlFor="category_id">
              <NativeSelect id="category_id" {...form.register('category_id')}>
                <option value="">— None —</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label={`Price (${currency})`}
              htmlFor="price"
              error={errors.price_minor?.message}
            >
              <Controller
                control={form.control}
                name="price_minor"
                render={({ field }) => (
                  <MoneyInput
                    id="price"
                    currency={currency}
                    value={field.value}
                    onChange={(v) => field.onChange(v)}
                    invalid={!!errors.price_minor}
                  />
                )}
              />
            </Field>
            <Field label={`Cost (${currency})`} htmlFor="cost" hint="Hidden from cashiers">
              <Controller
                control={form.control}
                name="cost_minor"
                render={({ field }) => (
                  <MoneyInput
                    id="cost"
                    currency={currency}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>
            <Field
              label="Low-stock alert at"
              htmlFor="low_stock_threshold"
              error={errors.low_stock_threshold?.message}
              hint="Empty = business default"
            >
              <Input
                id="low_stock_threshold"
                inputMode="numeric"
                {...form.register('low_stock_threshold')}
              />
            </Field>
          </div>
          {!isEdit ? (
            <Field
              label="Opening stock"
              htmlFor="initial_stock"
              error={errors.initial_stock?.message}
            >
              <Input
                id="initial_stock"
                inputMode="numeric"
                placeholder="0"
                {...form.register('initial_stock')}
              />
            </Field>
          ) : null}
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-primary size-4"
                {...form.register('track_inventory')}
              />
              Track stock
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-primary size-4"
                {...form.register('is_active')}
              />
              Active (available at POS)
            </label>
          </div>
          {save.error ? <ErrorAlert error={save.error} /> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save product'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
