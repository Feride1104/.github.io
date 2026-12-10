/* ДентКарта — локальная база данных (IndexedDB). Все данные хранятся только на устройстве. */
'use strict';

const DB = (() => {
  const NAME = 'dentkarta', VERSION = 1;
  const STORES = ['patients', 'appointments', 'visits', 'payments', 'services', 'plans', 'files', 'settings'];
  let dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of STORES) {
          if (!db.objectStoreNames.contains(s)) {
            const st = db.createObjectStore(s, { keyPath: 'id' });
            if (['appointments', 'visits', 'payments', 'plans', 'files'].includes(s)) st.createIndex('patientId', 'patientId');
            if (s === 'appointments' || s === 'visits' || s === 'payments') st.createIndex('date', 'date');
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode), st = t.objectStore(store);
      let out;
      Promise.resolve(fn(st)).then(r => { out = r; });
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }
  const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  return {
    uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    all: store => tx(store, 'readonly', st => reqP(st.getAll())),
    get: (store, id) => tx(store, 'readonly', st => reqP(st.get(id))),
    put: (store, obj) => tx(store, 'readwrite', st => reqP(st.put(obj))).then(() => obj),
    del: (store, id) => tx(store, 'readwrite', st => reqP(st.delete(id))),
    byPatient: (store, pid) => tx(store, 'readonly', st => reqP(st.index('patientId').getAll(pid))),
    clear: store => tx(store, 'readwrite', st => reqP(st.clear())),
    STORES,
    async exportAll() {
      const out = { app: 'dentkarta', version: VERSION, exportedAt: new Date().toISOString(), data: {} };
      for (const s of STORES) {
        const rows = await this.all(s);
        if (s === 'files') {
          out.data[s] = await Promise.all(rows.map(async f => ({ ...f, blob: undefined, dataUrl: f.blob ? await blobToDataUrl(f.blob) : null })));
        } else out.data[s] = rows;
      }
      return out;
    },
    async importAll(json) {
      if (!json || json.app !== 'dentkarta') throw new Error('Это не файл резервной копии ДентКарты');
      for (const s of STORES) {
        await this.clear(s);
        for (const row of (json.data[s] || [])) {
          if (s === 'files' && row.dataUrl) { row.blob = await (await fetch(row.dataUrl)).blob(); delete row.dataUrl; }
          await this.put(s, row);
        }
      }
    },
  };
  function blobToDataUrl(blob) {
    return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  }
})();
