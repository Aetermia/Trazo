const DB_NAME = "trazo-offline";
const DB_VERSION = 1;
export const QUEUE_STORE = "queue";
export const SAVED_STORE = "saved";

export interface QueuedRouteCompletion {
  key: string; // `route:${slug}`
  routeId: string;
  routeVersion: number;
  stopIds: string[];
  rating: number | undefined;
  wouldRecommend: boolean | undefined;
}

export interface SavedRoute {
  slug: string;
  title: string;
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(SAVED_STORE)) {
        db.createObjectStore(SAVED_STORE, { keyPath: "slug" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function put(store: string, value: unknown): Promise<void> {
  return withDb((db) =>
    new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      tx.objectStore(store).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    }),
  );
}

function getAll<T>(store: string): Promise<T[]> {
  return withDb(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readonly");
        const request = tx.objectStore(store).getAll();
        request.onsuccess = () => resolve(request.result as T[]);
        request.onerror = () => reject(request.error);
      }),
  );
}

async function withDb<T>(fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await openDb();
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}

export const idb = {
  queueCompletion: (completion: QueuedRouteCompletion) => put(QUEUE_STORE, completion),
  listQueue: () => getAll<QueuedRouteCompletion>(QUEUE_STORE),
  removeQueued: (key: string) => deleteFrom(QUEUE_STORE, key),
  markSaved: (route: SavedRoute) => put(SAVED_STORE, route),
  listSaved: () => getAll<SavedRoute>(SAVED_STORE),
};

function deleteFrom(store: string, key: string): Promise<void> {
  return withDb(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }),
  );
}
