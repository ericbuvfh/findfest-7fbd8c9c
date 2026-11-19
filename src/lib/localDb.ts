// Blaze local data engine — IndexedDB, zero dependencies.
const DB_NAME = "net-local";
const DB_VERSION = 2;
export const STORES = ["posts", "sync_queue", "peers", "cached_media", "messages", "seen_posts"] as const;
export type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve((req ? req.result : undefined) as T);
        t.onerror = () => reject(t.error);
      }),
  );
}

export const localDb = {
  getAll: <T>(store: StoreName) => tx<T[]>(store, "readonly", (s) => s.getAll()),
  get: <T>(store: StoreName, id: string) => tx<T | undefined>(store, "readonly", (s) => s.get(id)),
  put: <T>(store: StoreName, value: T) => tx<IDBValidKey>(store, "readwrite", (s) => s.put(value)),
  putMany: <T>(store: StoreName, values: T[]) =>
    tx<void>(store, "readwrite", (s) => { values.forEach((v) => s.put(v)); }),
  delete: (store: StoreName, id: string) => tx<void>(store, "readwrite", (s) => s.delete(id)),
  clear: (store: StoreName) => tx<void>(store, "readwrite", (s) => s.clear()),
};

export interface QueuedPost {
  id: string;
  action: "create_post";
  user_id: string;
  description: string;
  photo?: Blob | null;
  photo_type?: string;
  video_url?: string | null;
  image_url?: string | null;
  slideshow_data?: unknown;
  author_name?: string;
  author_avatar?: string | null;
  attempts: number;
  created_at: string;
}

// Seen posts: once a post has been on screen, it is hidden from the home feed next time.
export const markPostSeen = (id: string) => { localDb.put("seen_posts", { id, at: Date.now() }).catch(() => {}); };
export const getSeenPostIds = async () => new Set((await localDb.getAll<{ id: string }>("seen_posts").catch(() => [])).map((r) => r.id));
