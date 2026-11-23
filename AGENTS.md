# Architecture rules

- Keep the app’s Supabase `Database` type in `src/integrations/supabase/appDatabase.ts`, separate from generated `types.ts`, so checked-in schema typing remains available when generated types are empty.
- Keep public discovery crawls bounded by rotating a small topic batch and capping image reviews and posts per invocation, because feed scrolling can trigger the edge function.