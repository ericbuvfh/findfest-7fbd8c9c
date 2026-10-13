import { supabase } from "@/integrations/supabase/client";
import { localDb, type QueuedPost } from "./localDb";
import { connectivity } from "./connectivity";
import { uploadWithProgress } from "./uploadWithProgress";

type Listener = () => void;
const changeListeners = new Set<Listener>();
export const onLocalChange = (l: Listener) => { changeListeners.add(l); return () => { changeListeners.delete(l); }; };
const notify = () => changeListeners.forEach((l) => l());

export async function refreshPending() {
  const q = await localDb.getAll<QueuedPost>("sync_queue");
  connectivity.setPending(q.length);
  return q;
}

export async function queuePost(p: Omit<QueuedPost, "id" | "attempts" | "created_at" | "action">) {
  const item: QueuedPost = { ...p, id: crypto.randomUUID(), action: "create_post", attempts: 0, created_at: new Date().toISOString() };
  await localDb.put("sync_queue", item);
  await refreshPending();
  notify();
  if (connectivity.isCloud()) void flushQueue();
  return item;
}

let flushing = false;
export async function flushQueue() {
  if (flushing || !connectivity.isCloud()) return;
  flushing = true;
  try {
    const queue = (await localDb.getAll<QueuedPost>("sync_queue")).sort((a, b) => a.created_at.localeCompare(b.created_at));
    for (const item of queue) {
      if (!connectivity.isCloud()) break;
      try {
        let imageUrl = item.image_url ?? null;
        if (item.photo) {
          const ext = (item.photo_type || "image/webp").split("/")[1] || "webp";
          imageUrl = await uploadWithProgress({
            bucket: "event-images",
            path: `${item.user_id}/${Date.now()}.${ext}`,
            file: item.photo as File,
            contentType: item.photo_type || "image/webp",
            onProgress: () => {},
          });
        }
        const title = (item.description.trim().split(/\s+/).slice(0, 6).join(" ") || "Post").slice(0, 80).toUpperCase();
        const { error } = await supabase.from("events").insert({
          user_id: item.user_id, title, description: item.description, image_url: imageUrl,
          date: null, end_date: null, time: null, location: "", category: "Community", price: "Free",
          ticket_link: null, video_url: item.video_url ?? null, slideshow_data: item.slideshow_data ?? null,
        } as never);
        if (error) throw error;
        await localDb.delete("sync_queue", item.id);
      } catch (e) {
        console.warn("[sync] failed, will retry", e);
        await localDb.put("sync_queue", { ...item, attempts: item.attempts + 1 });
      }
    }
  } finally {
    flushing = false;
    await refreshPending();
    notify();
  }
}

let started = false;
export function startSyncEngine(onSynced?: () => void) {
  if (started) return;
  started = true;
  if (onSynced) onLocalChange(onSynced);
  let wasCloud = connectivity.isCloud();
  connectivity.subscribe(() => {
    const now = connectivity.isCloud();
    if (now && !wasCloud) void flushQueue();
    wasCloud = now;
  });
  void refreshPending().then(() => flushQueue());
  setInterval(() => void flushQueue(), 30000);
}
