# AI Finance Starter

This is a starter full-stack web application using **Next.js**, **Supabase**, and **D3.js**.
It includes:
- Authentication with Supabase
- Postgres schema + Row-Level Security examples
- A server API route that calls an AI model (placeholder / example)
- An interactive D3 cashflow chart React component

## Quick start

1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Copy the environment variables into `.env.local` (see `.env.example`).
3. Install dependencies and run locally:

```bash
npm install
npm run dev
```

4. Create a `user_profiles` mapping in Supabase to link an auth user to a company.

## Files of interest

- `supabase/schema.sql` - DB schema and RLS policy examples
- `pages/api/forecast.ts` - server route that aggregates transactions and calls an AI endpoint
- `components/D3CashflowChart.tsx` - D3.js interactive chart
- `lib/supabaseClient.ts`, `lib/supabaseAdmin.ts` - Supabase clients (browser and server)

## Notes

- Replace the AI call in `pages/api/forecast.ts` with your provider and secure key.
- Do NOT expose `SUPABASE_SERVICE_ROLE_KEY` in frontend or public repos.

