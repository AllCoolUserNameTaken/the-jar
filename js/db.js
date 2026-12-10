// Accès IndexedDB minimal.
const DB_NAME = 'the-jar';
const DB_VERSION = 1; // ne jamais faire redescendre ce numéro
const STORES = {
  kv: { keyPath: 'k' },                              // brouillon, bocaux ouverts, date de sauvegarde
  jar: { keyPath: 'id', idx: ['date', 'annee'] },    // souvenirs (contenu encodé)
  jarMedias: { keyPath: 'id', idx: ['souvenir'] },   // photos et vidéos (Blob)
};
let dbp = null;
export function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, def] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) {
          const os = db.createObjectStore(name, { keyPath: def.keyPath });
          (def.idx || []).forEach((i) => os.createIndex(i, i));
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbp = null; reject(req.error); };
  });
  return dbp;
}
function tx(store, mode, fn) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    let out;
    const r = fn(t.objectStore(store));
    if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}
export const get = (s, k) => tx(s, 'readonly', (os) => os.get(k));
export const put = (s, v) => tx(s, 'readwrite', (os) => os.put(v)).then(() => v);
export const del = (s, k) => tx(s, 'readwrite', (os) => os.delete(k));
export const all = (s) => tx(s, 'readonly', (os) => os.getAll());
export const byIndex = (s, i, v) => tx(s, 'readonly', (os) => os.index(i).getAll(v));
export const kvGet = async (k, def = null) => { const r = await get('kv', k); return r ? r.v : def; };
export const kvSet = (k, v) => put('kv', { k, v });
