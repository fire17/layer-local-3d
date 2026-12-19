// GitHub Pages never receives a user's files or order requests.
import { Buffer } from "buffer";
import { ready } from "./browser-sql.js";
import { createStore } from "../server/store.mjs";
import { generate } from "../server/ai.mjs";
const dbName = "layer.demo.1";
const conn = new Promise((resolve, reject) => {
  const r = indexedDB.open(dbName, 1);
  r.onupgradeneeded = () => r.result.createObjectStore("demo");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function bytes(value) {
  const db = await conn;
  return await new Promise((resolve, reject) => {
    const trans = db.transaction("demo", value ? "readwrite" : "readonly"),
      s = trans.objectStore("demo");
    const req = value ? s.put(value, 1) : s.get(1);
    trans.oncomplete = () => resolve(req.result);
    trans.onabort = () => reject(trans.error);
  });
}
let store,
  serial = 0;
const updates =
  typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(dbName) : null;
if (updates) updates.onmessage = () => serial++;
let version = -1;
const lock = (fn) =>
  navigator.locks ? navigator.locks.request(dbName, fn) : fn();
export async function request(path, data, files = []) {
  if (path === "generate") return generate(data.text, false);
  return lock(async () => {
    if (!store || version !== serial || data || !updates) {
      const SQL = await ready();
      store?.close();
      store = createStore({ SQL, bytes: await bytes() });
      version = serial;
    }
    if (path === "state") return store.state();
    if (path === "file") {
      const file = store.file(data.id);
      return file.content;
    }
    const fs = await Promise.all(
      files.map(async (f) => ({
        originalname: Buffer.from(f.name).toString("latin1"),
        mimetype: f.type,
        buffer: Buffer.from(await f.arrayBuffer()),
      })),
    );
    try {
      const r = store.write(path, data, fs);
      await bytes(store.export());
      updates?.postMessage("changed");
      return r;
    } catch (e) {
      version = -1;
      throw e;
    }
  });
}
