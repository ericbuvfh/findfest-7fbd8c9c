# Architecture rules

- Keep the app’s Supabase `Database` type in `src/integrations/supabase/appDatabase.ts`, separate from generated `types.ts`, so checked-in schema typing remains available when generated types are empty.