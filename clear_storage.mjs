import { createClient } from '@supabase/supabase-js';
const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Missing env'); process.exit(1); }
const sb = createClient(url, key);
async function clearBucket(bucket) {
  let total = 0;
  while (true) {
    const { data, error } = await sb.storage.from(bucket).list('', { limit: 1000 });
    if (error) { console.error(bucket, error.message); break; }
    if (!data || data.length === 0) break;
    // Recursively list sub-paths too
    const allPaths = [];
    for (const item of data) {
      if (item.id === null) {
        // folder - recurse
        const sub = await sb.storage.from(bucket).list(item.name, { limit: 1000 });
        for (const f of sub.data || []) allPaths.push(`${item.name}/${f.name}`);
      } else {
        allPaths.push(item.name);
      }
    }
    if (allPaths.length === 0) break;
    const { error: delErr } = await sb.storage.from(bucket).remove(allPaths);
    if (delErr) { console.error(delErr.message); break; }
    total += allPaths.length;
    if (allPaths.length < 1000) break;
  }
  console.log(`Cleared ${total} files from ${bucket}`);
}
await clearBucket('event-images');
