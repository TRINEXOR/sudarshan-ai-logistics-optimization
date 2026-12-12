export async function getUploadUrl(key: string): Promise<string> {
  const res = await fetch(`/api/r2/presign?key=${encodeURIComponent(key)}`)
  if (!res.ok) throw new Error('Failed to get presigned URL')
  const { url } = await res.json()
  return url
}
export function getFileUrl(key: string): string {
  return `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL || ''}/${key}`
}
