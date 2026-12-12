# Sudarshan AI — Setup Guide

## 1. Supabase Setup
1. Create project at https://app.supabase.com
2. Go to SQL Editor → New Query → paste contents of `backend/supabase_schema.sql` → Run
3. Go to Settings → API → copy Project URL and anon key
4. Paste into `frontend/.env.local` as NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
5. Go to Authentication → Providers → Email → disable "Confirm email" for easy testing

## 2. Cloudflare R2 Setup
1. Go to https://dash.cloudflare.com → R2 → Create bucket named `sudarshan-ai`
2. Create API Token → R2 Token → Read+Write → copy Access Key ID and Secret
3. Enable public access on the bucket → copy Public URL
4. Paste all into `frontend/.env.local`

## 3. Mappls Setup
1. Go to https://apis.mappls.com/console → Whitelisted Domains → add `localhost`
2. Copy `frontend/.env.example` to `frontend/.env.local` and set `NEXT_PUBLIC_MAPPLS_REST_KEY`

## 4. Run
```bash
cd PLOS/frontend
npm install
npm run dev
# Open http://localhost:3000
```
