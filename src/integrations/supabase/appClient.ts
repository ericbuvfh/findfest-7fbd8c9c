import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase as generatedClient } from "./client";
import type { Database } from "./appDatabase";

// Reuse the managed client and its authentication storage; only schema typing changes.
export const supabase = generatedClient as unknown as SupabaseClient<Database>;