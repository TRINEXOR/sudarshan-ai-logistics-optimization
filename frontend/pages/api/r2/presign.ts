import type { NextApiRequest, NextApiResponse } from 'next'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
const r2 = new S3Client({ region:'auto', endpoint:process.env.R2_ENDPOINT||'', credentials:{ accessKeyId:process.env.R2_ACCESS_KEY_ID||'', secretAccessKey:process.env.R2_SECRET_ACCESS_KEY||'' } })
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const key = req.query.key as string
  if (!key) return res.status(400).json({ error:'key required' })
  try {
    const url = await getSignedUrl(r2, new PutObjectCommand({ Bucket:process.env.R2_BUCKET_NAME||'sudarshan-ai', Key:key }), { expiresIn:300 })
    res.json({ url })
  } catch (e:any) { res.status(500).json({ error:e.message }) }
}
