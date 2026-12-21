/** Upload a file straight to S3 with a presigned POST (files never pass through the API). */
export async function uploadPresigned(
  upload: { url: string; fields: Record<string, string> },
  file: Blob,
): Promise<void> {
  const form = new FormData()
  for (const [key, value] of Object.entries(upload.fields)) form.append(key, value)
  form.append('file', file)
  const response = await fetch(upload.url, { method: 'POST', body: form })
  if (!response.ok) throw new Error(`Upload failed (${response.status})`)
}
