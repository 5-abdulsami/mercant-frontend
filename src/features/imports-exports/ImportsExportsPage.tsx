import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DownloadIcon, FileSpreadsheetIcon, UploadIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, NativeSelect } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { EmptyState, ErrorAlert } from '@/components/ui/misc'
import { useTenantMe } from '@/features/auth/useMe'
import { api, unwrap, type Schemas } from '@/lib/api/client'
import { formatDateTime } from '@/lib/format'
import { uploadPresigned } from '@/lib/upload'

type ImportJob = Schemas['ImportJobOut']
type ExportJob = Schemas['ExportJobOut']

const MAX_BYTES = 5 * 1024 * 1024
const ACTIVE = new Set(['awaiting_upload', 'queued', 'processing'])

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === 'succeeded'
      ? 'success'
      : status === 'failed'
        ? 'destructive'
        : status === 'expired'
          ? 'secondary'
          : 'warning'
  return <Badge variant={variant}>{status.replace('_', ' ')}</Badge>
}

export function ImportsExportsPage() {
  return (
    <>
      <PageHeader
        title="Imports & exports"
        description="Bulk-load products from CSV and download your data as CSV or Excel. Jobs run in the background."
      />
      <div className="grid gap-6">
        <ImportsCard />
        <ExportsCard />
      </div>
    </>
  )
}

function ImportsCard() {
  const { tenant, locale } = useTenantMe()
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const imports = useQuery({
    queryKey: ['imports'],
    queryFn: () => unwrap(api.GET('/api/v1/imports')),
    refetchInterval: (query) =>
      query.state.data?.items.some((j) => ACTIVE.has(j.status)) ? 2000 : false,
  })
  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Choose a .csv file')
      if (file.size > MAX_BYTES) throw new Error('The file is larger than 5 MB')
      const created = await unwrap(
        api.POST('/api/v1/imports', { body: { filename: file.name, size_bytes: file.size } }),
      )
      await uploadPresigned(created.upload, file)
      return unwrap(
        api.POST('/api/v1/imports/{job_id}/start', {
          params: { path: { job_id: created.job.id } },
        }),
      )
    },
    onSuccess: () => {
      toast.success('Import started. You can keep working; we will update the status here.')
      void queryClient.invalidateQueries({ queryKey: ['imports'] })
    },
  })
  const downloadTemplate = async () => {
    const { data } = await api.GET('/api/v1/imports/template', { parseAs: 'text' })
    if (!data) return
    const url = URL.createObjectURL(new Blob([data as unknown as string], { type: 'text/csv' }))
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: 'mercant-products-template.csv',
    })
    a.click()
    URL.revokeObjectURL(url)
  }
  const succeeded = imports.data?.items.filter((j) => j.status === 'succeeded').length ?? 0
  useEffect(() => {
    // a finished import changes the catalog: refresh product/stock views next time they render
    if (succeeded) void queryClient.invalidateQueries({ queryKey: ['products'] })
  }, [succeeded, queryClient])

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Import products (CSV)</CardTitle>
          <CardDescription className="mt-1">
            Columns: name, price (required) · sku, barcode, category, cost, quantity,
            low_stock_threshold, active. Rows are matched by SKU, then barcode, then name —
            re-importing a file is safe.
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void downloadTemplate()}>
            <DownloadIcon />
            Template
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) upload.mutate(file)
              e.target.value = ''
            }}
          />
          <Button onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
            <UploadIcon />
            {upload.isPending ? 'Uploading…' : 'Upload CSV'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {upload.error ? <ErrorAlert error={upload.error} className="mb-3" /> : null}
        {imports.error ? <ErrorAlert error={imports.error} /> : null}
        {imports.data?.items.length === 0 ? (
          <EmptyState icon={<FileSpreadsheetIcon />} title="No imports yet" />
        ) : (
          <ul className="divide-y rounded-md border">
            {imports.data?.items.map((job: ImportJob) => (
              <li key={job.id} className="px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{job.filename}</p>
                    <p className="text-muted-foreground text-xs">
                      {formatDateTime(job.created_at, tenant.timezone, locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {job.status === 'succeeded' ? (
                      <span className="text-muted-foreground text-xs">
                        {job.succeeded_rows} imported · {job.failed_rows} with errors
                      </span>
                    ) : null}
                    <StatusBadge status={job.status} />
                  </div>
                </div>
                {job.error_message ? (
                  <p className="text-destructive mt-2 text-xs">{job.error_message}</p>
                ) : null}
                {job.row_errors.length ? (
                  <details className="mt-2">
                    <summary className="text-muted-foreground cursor-pointer text-xs">
                      Show row errors
                    </summary>
                    <ul className="mt-1 max-h-40 overflow-y-auto text-xs">
                      {job.row_errors.map((e) => (
                        <li key={e.row}>
                          Row {e.row}: {e.message}
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function ExportsCard() {
  const { tenant, locale } = useTenantMe()
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<ExportJob['kind']>('products')
  const [format, setFormat] = useState<ExportJob['format']>('xlsx')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const exports = useQuery({
    queryKey: ['exports'],
    queryFn: () => unwrap(api.GET('/api/v1/exports')),
    refetchInterval: (query) =>
      query.state.data?.items.some((j) => ACTIVE.has(j.status)) ? 2000 : false,
  })
  const create = useMutation({
    mutationFn: () =>
      unwrap(
        api.POST('/api/v1/exports', {
          body: {
            kind,
            format,
            date_from: kind === 'sales' && from ? from : null,
            date_to: kind === 'sales' && to ? to : null,
          },
        }),
      ),
    onSuccess: () => {
      toast.success('Export requested')
      void queryClient.invalidateQueries({ queryKey: ['exports'] })
    },
  })
  const download = useMutation({
    mutationFn: (id: string) =>
      unwrap(api.GET('/api/v1/exports/{job_id}', { params: { path: { job_id: id } } })),
    onSuccess: (job) => {
      if (job.download_url) window.location.assign(job.download_url)
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Export data</CardTitle>
        <CardDescription>
          Files are kept for 7 days. Download links are short-lived and generated on click.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Data" htmlFor="kind">
            <NativeSelect
              id="kind"
              className="w-40"
              value={kind}
              onChange={(e) => setKind(e.target.value as ExportJob['kind'])}
            >
              <option value="products">Products</option>
              <option value="stock">Stock levels</option>
              <option value="sales">Sales</option>
            </NativeSelect>
          </Field>
          <Field label="Format" htmlFor="format">
            <NativeSelect
              id="format"
              className="w-32"
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportJob['format'])}
            >
              <option value="xlsx">Excel</option>
              <option value="csv">CSV</option>
            </NativeSelect>
          </Field>
          {kind === 'sales' ? (
            <>
              <Field label="From" htmlFor="export-from">
                <Input
                  id="export-from"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </Field>
              <Field label="To" htmlFor="export-to">
                <Input
                  id="export-to"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </Field>
            </>
          ) : null}
          <Button onClick={() => create.mutate()} disabled={create.isPending}>
            Create export
          </Button>
        </div>
        {create.error ? <ErrorAlert error={create.error} className="mb-3" /> : null}
        {download.error ? <ErrorAlert error={download.error} className="mb-3" /> : null}
        {exports.data?.items.length === 0 ? (
          <EmptyState title="No exports yet" />
        ) : (
          <ul className="divide-y rounded-md border">
            {exports.data?.items.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium capitalize">
                    {job.kind} · {job.format.toUpperCase()}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatDateTime(job.created_at, tenant.timezone, locale)}
                    {job.row_count != null ? ` · ${job.row_count} rows` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={job.status} />
                  {job.status === 'succeeded' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => download.mutate(job.id)}
                      disabled={download.isPending}
                    >
                      <DownloadIcon />
                      Download
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
