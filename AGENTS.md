# Architecture rules

- Keep the app’s Supabase `Database` type in `src/integrations/supabase/appDatabase.ts`, separate from generated `types.ts`, so checked-in schema typing remains available when generated types are empty.
- Resolve the application's database client alias to `appClient.ts` in TypeScript, Vite, and Vitest; this typed adapter reuses the managed singleton without editing generated files or duplicating auth sessions.
- Bound discovery, scraping, and AI edge work per call with input, result, and time limits so repeated or oversized requests cannot exhaust workers.