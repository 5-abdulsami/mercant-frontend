import { useMutation } from '@tanstack/react-query'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ErrorAlert, Spinner } from '@/components/ui/misc'
import { api, unwrap } from '@/lib/api/client'
import { useCategories, useInvalidateCatalog } from './api'

export function CategoriesDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const categories = useCategories()
  const invalidate = useInvalidateCatalog()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)

  const create = useMutation({
    mutationFn: (value: string) =>
      unwrap(api.POST('/api/v1/catalog/categories', { body: { name: value } })),
    onSuccess: () => {
      setName('')
      return invalidate()
    },
  })
  const rename = useMutation({
    mutationFn: (c: { id: string; name: string }) =>
      unwrap(
        api.PATCH('/api/v1/catalog/categories/{category_id}', {
          params: { path: { category_id: c.id } },
          body: { name: c.name },
        }),
      ),
    onSuccess: () => {
      setEditing(null)
      return invalidate()
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.DELETE('/api/v1/catalog/categories/{category_id}', {
          params: { path: { category_id: id } },
        }),
      ),
    onSuccess: () => invalidate(),
  })
  const error = create.error ?? rename.error ?? remove.error

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
          <DialogDescription>
            Deleting a category keeps its products (they become uncategorised).
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) create.mutate(name.trim())
          }}
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category name"
            maxLength={80}
          />
          <Button type="submit" disabled={create.isPending || !name.trim()}>
            Add
          </Button>
        </form>
        {error ? <ErrorAlert error={error} /> : null}
        {categories.isLoading ? (
          <Spinner />
        ) : (
          <ul className="divide-y rounded-md border">
            {categories.data?.map((c) => (
              <li key={c.id} className="flex items-center gap-2 px-3 py-2">
                {editing?.id === c.id ? (
                  <form
                    className="flex flex-1 gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      rename.mutate(editing)
                    }}
                  >
                    <Input
                      autoFocus
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      className="h-8"
                    />
                    <Button size="sm" type="submit">
                      Save
                    </Button>
                  </form>
                ) : (
                  <>
                    <span className="flex-1 text-sm">{c.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {c.product_count} products
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Rename ${c.name}`}
                      onClick={() => setEditing({ id: c.id, name: c.name })}
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => {
                        if (window.confirm(`Delete category “${c.name}”?`)) remove.mutate(c.id)
                      }}
                    >
                      <Trash2Icon />
                    </Button>
                  </>
                )}
              </li>
            ))}
            {categories.data?.length === 0 ? (
              <li className="text-muted-foreground px-3 py-6 text-center text-sm">
                No categories yet
              </li>
            ) : null}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
