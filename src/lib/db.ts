// Minimal IndexedDB wrapper: app state and voice recordings stay on the device.
const DB = "qadam";
type Store = "kv" | "audio";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("kv");
      req.result.createObjectStore("audio");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(store: Store, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(store, mode).objectStore(store));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export const dbGet = <T>(store: Store, key: string) => run<T | undefined>(store, "readonly", (s) => s.get(key));
export const dbSet = (store: Store, key: string, value: unknown) => run<void>(store, "readwrite", (s) => s.put(value, key));
export const dbDel = (store: Store, key: string) => run<void>(store, "readwrite", (s) => s.delete(key));
export const dbClear = (store: Store) => run<void>(store, "readwrite", (s) => s.clear());
export const dbKeys = (store: Store) => run<string[]>(store, "readonly", (s) => s.getAllKeys());
