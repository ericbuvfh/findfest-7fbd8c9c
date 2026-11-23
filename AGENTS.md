# Architecture rules

- Keep the app’s Supabase `Database` type in `src/integrations/supabase/appDatabase.ts`, separate from generated `types.ts`, so checked-in schema typing remains available when generated types are empty.
- Bound discovery, scraping, and AI edge work per call with input, result, and time limits so repeated or oversized requests cannot exhaust workers.