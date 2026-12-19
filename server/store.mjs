import { Buffer } from "buffer";
import { DatabaseSync } from "node:sqlite";
import {
  areas,
  colors,
  materials,
  initial,
  seedPrinters,
  findPrinters,
  price,
  roles,
  states,
} from "../src/domain.mjs";
import { parseMesh } from "../src/mesh.mjs";
export function check(value, msg = "נתונים לא תקינים") {
  if (!value) throw Error(msg);
}
const num = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const str = (s, n = 200, min = 0) =>
  typeof s === "string" && s.length <= n && s.trim().length >= min;
const validArea = (n) => num(n, 0, areas.length - 1);
function setup(c) {
  check(
    c &&
      validArea(c.area) &&
      Object.hasOwn(colors, c.color) &&
      Object.hasOwn(materials, c.mat) &&
      num(c.qty, 1, 10) &&
      num(c.scale, 10, 400) &&
      [10, 20, 40, 60, 100].includes(c.infill),
  );
  return Object.fromEntries(Object.keys(initial).map((k) => [k, c[k]]));
}
function measure(f, c, design = 0) {
  check(f && /\.stl$/i.test(f.originalname), "יש לצרף קובץ STL");
  const { info } = parseMesh(
    f.buffer.buffer.slice(
      f.buffer.byteOffset,
      f.buffer.byteOffset + f.buffer.byteLength,
    ),
  );
  const q = price(info, c);
  check(
    q.dims.every((n) => n >= 0.1),
    "מידות קטנות מדי להדפסה",
  );
  q.subtotal += design;
  q.total += design;
  q.net = Math.round(q.subtotal * 0.8);
  return { ...q, design, info };
}
function media(f) {
  const b = f.buffer,
    t = b.toString("ascii", 0, 12);
  return (
    (b[0] === 255 && b[1] === 216 && b[2] === 255) ||
    (b[0] === 137 && t.slice(1, 4) === "PNG") ||
    (t.startsWith("RIFF") && t.endsWith("WEBP")) ||
    t.slice(4, 8) === "ftyp" ||
    b.subarray(0, 4).toString("hex") === "1a45dfa3"
  );
}
export function createStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS printers(id INTEGER PRIMARY KEY, body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, token TEXT UNIQUE, body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, job INTEGER REFERENCES orders(id), time INTEGER, title TEXT, role TEXT, chat INTEGER);
 CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY,job INTEGER REFERENCES orders(id), model INTEGER,name TEXT,content BLOB);
 CREATE TABLE IF NOT EXISTS prefs(key TEXT PRIMARY KEY,value TEXT);
 CREATE INDEX IF NOT EXISTS byjob ON events(job);
 CREATE INDEX IF NOT EXISTS jobfiles ON files(job);`);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  function savePrinter(p) {
    run("INSERT OR REPLACE INTO printers VALUES(?,?)", p.id, JSON.stringify(p));
  }
  if (!get("SELECT id FROM printers LIMIT 1"))
    seedPrinters().forEach(savePrinter);
  function state() {
    const prefs = Object.fromEntries(
      all("SELECT * FROM prefs").map((x) => [x.key, JSON.parse(x.value)]),
    );
    const orders = all("SELECT body FROM orders ORDER BY id DESC").map((r) =>
      JSON.parse(r.body),
    );
    for (const o of orders) {
      o.files = all("SELECT id,model,name FROM files WHERE job=?", o.id);
      o.events = all(
        "SELECT time,title,role,chat FROM events WHERE job=? ORDER BY id",
        o.id,
      );
    }
    return {
      orders,
      printers: all("SELECT body FROM printers").map((r) => JSON.parse(r.body)),
      area: 0,
      favorites: [],
      ...prefs,
    };
  }
  function mutate(route, b, files) {
    const { role, pid, id } = b;
    check(Object.hasOwn(roles, role));
    const { orders, printers, favorites } = state();
    if (route === "favorite" || route === "area") {
      if (route === "favorite") check(num(id, 0, 5));
      else check(validArea(b.area));
      run(
        "INSERT OR REPLACE INTO prefs VALUES (?,?)",
        route === "area" ? "area" : "favorites",
        JSON.stringify(
          route === "area"
            ? b.area
            : favorites.includes(id)
              ? favorites.filter((k) => k !== id)
              : [...favorites, id],
        ),
      );
      return;
    }
    if (route === "printer") {
      check(role === "maker");
      const p = b.printer,
        old = printers.find((a) => a.id === p.id);
      check(!p.id || (old && old.id === pid));
      check(
        str(p.name, 35, 1) &&
          str(p.model, 45, 1) &&
          validArea(p.area) &&
          Array.isArray(p.size) &&
          p.size.length === 3 &&
          p.size.every((a) => num(a, 30, 1000)),
        "בדקו שם ומידות בטווח 30–1000 מ״מ",
      );
      const stock = {};
      for (const [k, v] of Object.entries(p.stock)) {
        const [m, c] = k.split(":");
        check(
          Object.hasOwn(materials, m) &&
            Object.hasOwn(colors, c) &&
            k === m + ":" + c &&
            num(v, 0, 50000),
          "מלאי לא תקין",
        );
        stock[k] = v;
      }
      const reserved = {};
      for (const o of orders.filter(
        (o) =>
          o.pid === old?.id &&
          ["pending", "accepted", "printing", "quality", "offer"].includes(
            o.status,
          ),
      )) {
        check(
          old.area === p.area &&
            old.model === p.model &&
            o.q.dims.every((n, i) => n <= p.size[i]),
          "שינוי הציוד מתנגש עם עבודה פעילה",
        );
        if (o.consumed) continue;
        const k = o.cfg.mat + ":" + o.cfg.color;
        reserved[k] = (reserved[k] || 0) + o.q.g;
        check(stock[k] >= reserved[k], "המלאי הזה שמור להזמנות פעילות");
      }
      const key = old?.id ?? printers.length + 1;
      savePrinter({
        id: key,
        approved: old?.approved || false,
        name: p.name,
        model: p.model,
        area: p.area,
        size: p.size,
        stock,
        online: !!p.online,
      });
      return key;
    }
    if (route === "approve") {
      const p = printers.find((a) => a.id === id);
      check(role === "ops" && p && typeof b.approved === "boolean");
      check(
        b.approved ||
          !orders.some(
            (o) =>
              o.pid === id &&
              !["done", "cancelled", "refunded"].includes(o.status),
          ),
        "יש לסיים או להעביר עבודות פעילות לפני השעיה",
      );
      savePrinter({ ...p, approved: b.approved });
      return;
    }
    const isNew = route === "order";
    check(isNew || route === "action");
    let o;
    if (isNew) {
      check(role === "client" && str(b.key, 80, 12));
      const existing = get("SELECT id FROM orders WHERE token=?", b.key);
      if (existing) return existing.id;
      check(
        str(b.address, 95, 4) &&
          b.rights === true &&
          str(b.text, 1500) &&
          str(b.note, 400) &&
          str(b.title, 90, 1),
      );
      check(["custom", "upload", "product", "ai"].includes(b.kind));
      const cfg = setup(b.cfg),
        custom = b.kind === "custom";
      if (custom)
        check(
          str(b.text, 1500, 4) && files.every(media),
          "נדרש תיאור ומדיה תקינה",
        );
      else check(files.length === 1);
      const q = custom ? null : measure(files[0], cfg);
      const n = (orders[0]?.id || 1000) + 1;
      o = {
        id: n,
        q,
        cfg,
        title: b.title,
        kind: b.kind,
        created: Date.now(),
        address: b.address,
        text: b.text,
        note: b.note,
        revision: 0,
        skip: [],
        status: custom ? "brief" : "pending",
        consumed: false,
        produced: false,
      };
      const p = findPrinters(printers, orders, cfg, q)[0];
      check(p || custom, "כבר אין מדפסת מתאימה. בחרו חומר או מידה אחרים.");
      o.pid = p?.id || null;
      if (!p) o.status = "unmatched";
      run("INSERT INTO orders VALUES (?,?,?)", o.id, b.key, "{}");
    } else {
      o = orders.find((a) => a.id === id);
      check(
        o && o.revision === b.revision,
        "ההזמנה השתנתה. בדקו את העדכון ונסו שוב.",
      );
      check(role !== "maker" || o.pid === pid, "העבודה שייכת למדפיס אחר");
      delete o.events;
      delete o.files;
    }
    function event(title, chat = false) {
      run(
        "INSERT INTO events(job,time,title,role,chat) VALUES(?,?,?,?,?)",
        o.id,
        Date.now(),
        title,
        role,
        +chat,
      );
    }
    function attach(f, model) {
      let name = Buffer.from(f.originalname, "latin1")
        .toString("utf8")
        .replace(/[\x00-\x1f/\\]/g, "")
        .slice(-100);
      if (!model)
        name =
          name.replace(/\.[a-zA-Z0-9]{2,6}$/, "") +
          "." +
          (f.mimetype === "image/png"
            ? "png"
            : f.mimetype === "image/webp"
              ? "webp"
              : f.mimetype === "image/jpeg"
                ? "jpg"
                : f.mimetype === "video/webm"
                  ? "webm"
                  : "mp4");
      run(
        "INSERT INTO files(job,model,name,content) VALUES(?,?,?,?)",
        o.id,
        +model,
        name,
        f.buffer,
      );
    }
    const p = printers.find((p) => p.id === o.pid),
      others = orders.filter((a) => a.id !== o.id);
    const matches = () =>
      findPrinters(printers, others, o.cfg, o.q).some((a) => a.id === o.pid);
    const need = (r, statuses) =>
      check(
        r.includes(role) && statuses.includes(o.status),
        "הפעולה לא זמינה במצב הנוכחי",
      );
    const transition = (s, t) => {
      o.status = s;
      event(t || states[s]);
    };
    const reason = () => {
      check(str(b.reason, 500, 1), "נדרש פירוט");
      event(b.reason, true);
    };
    if (isNew) {
      files.forEach((f) => attach(f, !!o.q));
      event(
        o.status === "unmatched"
          ? states.unmatched
          : "הבקשה נשלחה אל " + p.name,
      );
    } else
      switch (b.action) {
        case "message":
          check(role !== "courier" && str(b.message, 600, 1));
          event(b.message, true);
          break;
        case "accept":
          need(["maker"], ["pending"]);
          check(matches(), "יש להפעיל את המדפסת ולבדוק מלאי");
          transition("accepted", "המדפיס אישר את העבודה");
          break;
        case "decline":
        case "rematch": {
          if (b.action === "decline") {
            need(["maker"], ["brief", "pending"]);
            o.skip.push(o.pid);
          } else {
            need(["ops"], ["unmatched"]);
            o.skip = [];
          }
          const next = findPrinters(printers, others, o.cfg, o.q, o.skip)[0];
          o.pid = next?.id || null;
          transition(
            next ? (o.q ? "pending" : "brief") : "unmatched",
            next ? "הועברה אל " + next.name : "לא נמצאה מדפסת חלופית",
          );
          break;
        }
        case "quote": {
          need(["maker"], ["brief"]);
          check(
            num(b.design, 0, 2000) && files.length === 1,
            "יש לצרף קובץ ודמי תכנון בין 0 ל־2,000 ₪",
          );
          o.cfg = setup({ ...o.cfg, color: b.cfg.color, mat: b.cfg.mat });
          o.q = measure(files[0], o.cfg, b.design);
          check(matches(), "בדקו שהמדפסת זמינה ושהמידות והמלאי מתאימים");
          run("DELETE FROM files WHERE job=? AND model=1", o.id);
          attach(files[0], true);
          transition("offer", "נשלחה הצעה על סך ₪" + o.q.total);
          break;
        }
        case "revise":
          need(["client"], ["offer"]);
          reason();
          transition("brief", "התבקש תיקון להצעה");
          o.q = null;
          break;
        case "acceptOffer":
          need(["client"], ["offer"]);
          check(matches(), "המדפסת אינה זמינה כעת. פנו למדפיס.");
          transition("accepted", "הלקוח אישר את ההצעה");
          break;
        case "start": {
          need(["maker"], ["accepted"]);
          const k = o.cfg.mat + ":" + o.cfg.color;
          check(
            p.approved &&
              p.stock[k] >= o.q.g &&
              p.size.every((n, i) => o.q.dims[i] <= n),
            "אין מלאי מתאים",
          );
          check(
            !others.some((a) => a.pid === p.id && a.status === "printing"),
            "המדפסת כבר בהדפסה. יש לסיים אותה תחילה.",
          );
          p.stock[k] -= o.q.g;
          savePrinter(p);
          o.produced = true;
          o.consumed = true;
          transition("printing", "ההדפסה התחילה");
          break;
        }
        case "finish":
          need(["maker"], ["printing"]);
          transition("quality");
          break;
        case "pack":
          need(["maker"], ["quality"]);
          transition("ready", "נבדקה ונארזה");
          break;
        case "pickup":
          need(["courier"], ["ready"]);
          transition("shipping", "החבילה נאספה");
          break;
        case "deliver":
          need(["courier"], ["shipping"]);
          transition("done");
          break;
        case "rate":
          need(["client"], ["done"]);
          check(num(b.rating, 1, 5) && !o.rating);
          o.rating = b.rating;
          event("ההדפסה דורגה " + o.rating + " מתוך 5");
          break;
        case "cancel":
          need(["client"], ["pending", "offer", "unmatched", "brief"]);
          transition("cancelled");
          break;
        case "issue":
          need(
            ["client", "maker", "ops", "courier"],
            [
              "brief",
              "offer",
              "pending",
              "accepted",
              "printing",
              "quality",
              "ready",
              "shipping",
              "done",
            ],
          );
          check(role !== "courier" || ["ready", "shipping"].includes(o.status));
          o.previous = o.status;
          reason();
          transition("issue");
          break;
        case "refund":
          need(["ops"], ["unmatched", "issue"]);
          transition(o.q && o.previous !== "offer" ? "refunded" : "cancelled");
          break;
        case "reprint":
          need(["ops"], ["issue"]);
          check(
            o.produced && matches(),
            "יש להפעיל את המדפסת ולוודא מלאי להדפסה חוזרת",
          );
          o.consumed = false;
          delete o.rating;
          transition("accepted", "אושרה הדפסה חוזרת ללא חיוב");
          break;
        default:
          throw Error("פעולה לא מוכרת");
      }
    o.revision++;
    run("UPDATE orders SET body=? WHERE id=?", JSON.stringify(o), o.id);
    return o.id;
  }
  return {
    state,
    export: () => db.export(),
    file: (id) => get("SELECT name,content FROM files WHERE id=?", id),
    close: () => db.close(),
    write(route, b, files = []) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const id = mutate(route, b, files);
        db.exec("COMMIT");
        return { id, state: state() };
      } catch (e) {
        try {
          db.exec("ROLLBACK");
        } catch {}
        throw e;
      }
    },
  };
}
