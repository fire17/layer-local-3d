import { request } from "./api";
import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Printer,
  ShoppingBag,
  Check,
  Truck,
  MessageCircle,
  Send,
  Box,
  BadgeCheck,
  Settings2,
  Star,
  Plus,
  Download,
  Paperclip,
  ShieldCheck,
  MapPin,
  FileBox,
  UserRound,
  RefreshCw,
  Clock,
  Layers,
} from "lucide-react";
import { Dialog, Files, Area, Breakdown, Swatches } from "./components";
import {
  areas,
  roles,
  colors,
  materials,
  states,
  money,
  duration,
  initial,
  price,
  findPrinters,
} from "./domain.mjs";
import { parseMesh } from "./mesh.mjs";
import Viewer from "./Viewer";
const done = ["cancelled", "refunded", "done"];
const fmt = (t) =>
  new Date(t).toLocaleString("he-IL", {
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const headlines = {
  client: "ההזמנות שלי",
  maker: "סטודיו ההדפסה",
  ops: "ניהול הרשת",
  courier: "משלוחים",
};
const actions = {
  client: {
    offer: [
      ["acceptOffer", "אישור ההצעה"],
      ["revise", "בקשת שינוי"],
    ],
    pending: [["cancel", "ביטול ההזמנה"]],
    brief: [["cancel", "ביטול הבקשה"]],
    unmatched: [["cancel", "ביטול ההזמנה"]],
  },
  maker: {
    pending: [
      ["accept", "קבלת העבודה"],
      ["decline", "העברה למדפיס אחר"],
    ],
    brief: [
      ["quote", "הכנת הצעה"],
      ["decline", "העברה למדפיס אחר"],
    ],
    accepted: [["start", "התחלת הדפסה"]],
    printing: [["finish", "ההדפסה הסתיימה"]],
    quality: [["pack", "הדגם נבדק ונארז"]],
  },
  courier: {
    ready: [["pickup", "אישור איסוף"]],
    shipping: [["deliver", "אישור מסירה"]],
  },
  ops: {
    issue: [
      ["refund", "ביטול או זיכוי"],
      ["reprint", "הדפסה חוזרת"],
    ],
    unmatched: [
      ["rematch", "חיפוש מדפיס מחדש"],
      ["refund", "ביטול או זיכוי"],
    ],
  },
};
function Equipment({ p, act, busy, close, joined }) {
  const [f, set] = useState(
    p || {
      name: "",
      model: "",
      area: 0,
      size: [220, 220, 240],
      stock: { "PLA:lilac": 500 },
      online: true,
    },
  );
  const [mat, M] = useState("PLA"),
    [col, C] = useState("lilac");
  const k = mat + ":" + col;
  const upd = (o) => set({ ...f, ...o });
  return (
    <Dialog
      title={p ? "מכונה ומלאי" : "הצטרפות לרשת"}
      onClose={close}
      action={
        <button
          className="primary"
          disabled={busy || !f.name.trim() || !f.model.trim()}
          onClick={() =>
            act("printer", { printer: f }, [], (r) => joined(r.id))
          }
        >
          {p ? "שמירת השינויים" : "שליחה לאישור התפעול"}
        </button>
      }
    >
      <div className="stack">
        {!p && (
          <p>
            מצרפים מדפסת FDM אחת לפרופיל דמו. אחרי בדיקת הצוות היא תופיע ברשת
            המקומית.
          </p>
        )}
        <div className="pair">
          <label>
            שם המדפיס
            <input
              maxLength={35}
              value={f.name}
              onChange={(e) => upd({ name: e.target.value })}
            />
          </label>
          <label>
            דגם המדפסת
            <input
              maxLength={45}
              value={f.model}
              placeholder="Bambu Lab A1"
              onChange={(e) => upd({ model: e.target.value })}
            />
          </label>
        </div>
        <Area value={f.area} onChange={(area) => upd({ area })} />
        <div>
          <b>נפח הדפסה במ״מ</b>
          <div className="row">
            {f.size.map((v, i) => (
              <label key={i}>
                {"XYZ"[i]}
                <input
                  type="number"
                  min="30"
                  max="1000"
                  value={v || ""}
                  onChange={(e) =>
                    upd({
                      size: f.size.map((a, j) =>
                        i === j ? +e.target.value : a,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
        </div>
        <label>
          חומר
          <select value={mat} onChange={(e) => M(e.target.value)}>
            {Object.keys(materials).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <Swatches value={col} change={C} />
        <label>
          מלאי בגרמים · {mat} {colors[col][0]}
          <input
            type="number"
            value={f.stock[k] || ""}
            placeholder="0"
            min="0"
            max="50000"
            onChange={(e) =>
              upd({ stock: { ...f.stock, [k]: +e.target.value } })
            }
          />
        </label>
        <small>
          {Object.entries(f.stock)
            .filter((a) => a[1])
            .map(
              ([k, v]) =>
                k.split(":")[0] +
                " " +
                colors[k.split(":")[1]][0] +
                " " +
                v +
                " גרם",
            )
            .join(" · ")}
        </small>
      </div>
    </Dialog>
  );
}
export default function Desk(props) {
  const {
    role,
    job,
    pid,
    setPid,
    data,
    home,
    act,
    busy,
    setJob,
    navigate,
    open,
    toast,
  } = props;
  const [tab, T] = useState("work"),
    [edit, E] = useState(false);
  useEffect(() => {
    T("work");
  }, [role]);
  const maker = role === "maker",
    ops = role === "ops",
    client = role === "client",
    delivery = role === "courier";
  const p = data.printers.find((a) => a.id === pid);
  const visible = data.orders.filter(
    (o) =>
      client ||
      ops ||
      (maker && o.pid === pid) ||
      (delivery && ["ready", "shipping", "done"].includes(o.status)),
  );
  const current = visible.find((a) => a.id === job),
    active = visible.filter((a) => !done.includes(a.status)),
    completed = visible.filter((a) => a.status === "done");
  const tabs = {
    work: client ? "כל ההזמנות" : "עבודות פעילות",
    archive: "היסטוריה",
    ...(ops ? { network: "מדפסות" } : {}),
    ...(ops || maker ? { money: "התחשבנות" } : {}),
  };
  const list =
    tab === "archive"
      ? visible.filter((a) => done.includes(a.status))
      : client
        ? visible
        : active;
  function dismiss() {
    E(false);
    setJob(null);
  }
  return (
    <div className="desk">
      {(edit || job === "join") && (
        <Equipment
          p={edit ? p : null}
          {...props}
          close={dismiss}
          joined={(id) => {
            setPid(id);
            toast(edit ? "המלאי עודכן" : "הבקשה נשלחה לאישור");
            dismiss();
          }}
        />
      )}
      {current ? (
        <Order key={current.id + role} {...props} o={current} />
      ) : (
        <>
          <div className="split deskhead">
            <h1>{headlines[role]}</h1>
            {client && (
              <button className="secondary" onClick={home}>
                <Plus />
                הזמנה חדשה
              </button>
            )}
            {maker && (
              <button className="secondary" onClick={() => setJob("join")}>
                <Plus />
                מדפסת חדשה
              </button>
            )}
          </div>
          {maker && p && (
            <div className="toolbox">
              <div className="row">
                <Printer />
                <div>
                  <select
                    aria-label="בחירת מדפיס"
                    value={pid}
                    onChange={(e) => setPid(+e.target.value)}
                  >
                    {data.printers.map((a) => (
                      <option value={a.id} key={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <small>
                    {p.model} · {areas[p.area][0]}
                  </small>
                </div>
              </div>
              <div className="row">
                <button className="secondary" onClick={() => E(true)}>
                  <Settings2 />
                  מכונה ומלאי
                </button>
                <button
                  className="secondary"
                  disabled={busy || !p.approved}
                  onClick={() =>
                    act("printer", { printer: { ...p, online: !p.online } })
                  }
                >
                  {!p.approved
                    ? "ממתינה לאישור"
                    : p.online
                      ? "זמינה · השהיה"
                      : "מושהית · הפעלה"}
                </button>
              </div>
            </div>
          )}
          {ops && (
            <p>
              {data.printers.filter((a) => a.online && a.approved).length}{" "}
              מדפסות זמינות · {active.length} עבודות פעילות ·{" "}
              {
                active.filter((a) => ["issue", "unmatched"].includes(a.status))
                  .length
              }{" "}
              דורשות טיפול
            </p>
          )}
          {delivery && (
            <p>
              הדמיית שליח מקומית. יופיעו כאן רק חבילות אחרי בדיקת איכות ואריזה.
            </p>
          )}
          {!client && (
            <div className="tabs">
              {Object.entries(tabs).map(([k, t]) => (
                <button
                  key={k}
                  className={tab === k ? "on" : ""}
                  onClick={() => T(k)}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          {tab === "network" ? (
            data.printers.map((a) => (
              <div className="option" key={a.id}>
                <Printer />
                <div>
                  <b>
                    {a.name} · {a.model}
                  </b>
                  <small>
                    {areas[a.area][0]} · {a.size.join(" × ")} מ״מ ·{" "}
                    {a.online ? "זמינה" : "מושהית"}
                  </small>
                </div>
                <button
                  disabled={busy}
                  className="secondary"
                  onClick={() =>
                    act("approve", { id: a.id, approved: !a.approved })
                  }
                >
                  {a.approved ? "השעיה" : "אישור מדפסת"}
                </button>
              </div>
            ))
          ) : tab === "money" ? (
            <div className="stack">
              <h2>
                {money(
                  completed.reduce(
                    (s, o) => s + (maker ? o.q.net : o.q.subtotal - o.q.net),
                    0,
                  ),
                )}{" "}
                {maker ? "לזכותך" : "חלק הפלטפורמה"}
              </h2>
              <p>
                חישוב לדוגמה לעבודות שנמסרו בלבד. המדפיס מקבל 80% מההדפסה
                והתכנון, לפני הוצאותיו. המשלוח מחושב בנפרד. אין העברה בנקאית.
              </p>
              {completed.map((o) => (
                <button
                  className="option"
                  key={o.id}
                  onClick={() => setJob(o.id)}
                >
                  <b>
                    #{o.id} · {o.title}
                  </b>
                  <strong>
                    {money(maker ? o.q.net : o.q.subtotal - o.q.net)}
                  </strong>
                </button>
              ))}
            </div>
          ) : list.length ? (
            list.map((o) => (
              <button
                className="option orderline"
                key={o.id}
                onClick={() => setJob(o.id)}
              >
                <span
                  className="mini"
                  style={{ background: colors[o.cfg.color][1] }}
                >
                  <Box />
                </span>
                <div>
                  <b>{o.title}</b>
                  <small>
                    #{o.id} · {fmt(o.created)} · {areas[o.cfg.area][0]}
                  </small>
                </div>
                <strong>{states[o.status]}</strong>
                <ChevronLeft />
              </button>
            ))
          ) : (
            <div className="empty">
              <ShoppingBag />
              <h2>{client ? "עוד אין הזמנות" : "אין עבודות להצגה"}</h2>
              <p>
                {client
                  ? "אפשר להתחיל מדגם מוכן או להעלות קובץ משלך."
                  : "המסך יתעדכן כשתתקבל עבודה מתאימה."}
              </p>
              <button className="link" onClick={home}>
                לחנות ההדפסות
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
function Order({ o, data, role, act, busy, open, setJob, navigate, toast }) {
  const p = data.printers.find((a) => a.id === o.pid),
    q = o.q,
    c = o.cfg;
  const [msg, S] = useState(""),
    [mode, M] = useState(""),
    [reason, R] = useState(""),
    [mesh, V] = useState(null);
  const maker = role === "maker",
    client = role === "client",
    courier = role === "courier",
    ops = role === "ops";
  const submit = (action, extra = {}, files = []) =>
    act(
      "action",
      { id: o.id, revision: o.revision, action, ...extra },
      files,
      (r) => {
        M("");
        S("");
        R("");
        if (action === "decline") setJob(null);
        toast(action === "message" ? "נשלח" : "העדכון נשמר");
      },
    );
  const buttons = actions[role][o.status] || [];
  const disabled =
    o.status === "issue" || ["refunded", "cancelled"].includes(o.status);
  const model = o.files.find((f) => f.model);
  const next = {
    pending: "maker",
    brief: "maker",
    offer: "client",
    accepted: "maker",
    printing: "maker",
    quality: "maker",
    ready: "courier",
    shipping: "courier",
    issue: "ops",
    unmatched: "ops",
    done: "client",
  }[o.status];
  async function download(f) {
    try {
      const blob = new Blob([await request("file", { id: f.id })], {
        type: "application/octet-stream",
      });
      const a = document.createElement("a");
      a.download = f.name;
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2500);
    } catch {
      toast("לא ניתן להוריד את הקובץ");
    }
  }
  async function view() {
    try {
      const b = await request("file", { id: model.id });
      V(parseMesh(b.slice().buffer));
    } catch (e) {
      toast(e.message);
    }
  }
  return (
    <>
      <button className="link" onClick={() => setJob(null)}>
        <ArrowRight />
        {headlines[role]}
      </button>
      <div className="split deskhead">
        <h1>
          {o.title} <small>#{o.id}</small>
        </h1>
        {next && next !== role && (
          <button className="secondary" onClick={() => open("roles")}>
            <RefreshCw />
            המשך בתור {roles[next]}
          </button>
        )}
      </div>
      <div className="ordergrid">
        <div className="stack">
          <div className="info stack">
            <h2>{states[o.status]}</h2>
            <p>
              {p
                ? p.name + " · " + areas[p.area][0] + " · " + p.model
                : "טרם שובצה מדפסת"}
            </p>
            {q && !courier && (
              <div>
                <b>
                  {colors[c.color][0]} · {c.mat} · {c.qty} יח׳ · מילוי{" "}
                  {c.infill}% · {c.scale}%
                </b>
                <p dir="ltr" style={{ textAlign: "right" }}>
                  {q.dims.join(" × ")} mm
                </p>
                <p>
                  {duration(q.mins)} · {q.g} גרם ·{" "}
                  {maker ? "לזכותך " + money(q.net) : money(q.total)}
                </p>
              </div>
            )}
            {courier && (
              <b>
                איסוף בדמו · {p?.name} · {areas[p?.area || 0][0]}
              </b>
            )}
            {!maker && (
              <div className="row tight">
                <MapPin size={18} />
                {areas[c.area][0]} · {o.address}
              </div>
            )}
            {buttons.map(([a, t], i) =>
              a === "reprint" && !o.produced ? null : (
                <button
                  key={a}
                  disabled={busy}
                  className={i === 0 ? "primary" : "secondary"}
                  onClick={() =>
                    [
                      "quote",
                      "revise",
                      "cancel",
                      "decline",
                      "refund",
                      "deliver",
                      "pack",
                      "acceptOffer",
                      "reprint",
                    ].includes(a)
                      ? M(a)
                      : submit(a)
                  }
                >
                  {t}
                </button>
              ),
            )}
            {client && o.status === "offer" && (
              <button className="link" onClick={() => M("cancel")}>
                ביטול הבקשה
              </button>
            )}
            {client && o.status === "done" && (
              <div>
                {o.rating ? (
                  <b>הדירוג שלך · {o.rating} מתוך 5</b>
                ) : (
                  <>
                    <h3>איך הייתה ההדפסה?</h3>
                    <div className="row">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          aria-label={n + " כוכבים"}
                          onClick={() => submit("rate", { rating: n })}
                        >
                          <Star fill="#ffcf41" />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          {!courier && (
            <>
              <div>
                <h3>פרטי הבקשה</h3>
                <p>{o.text || "הדפסה מקובץ תלת־ממד"}</p>
                <p>{o.note}</p>
              </div>
              {o.files.map((f) => (
                <div key={f.id} className="split">
                  <button
                    className="link attachment"
                    onClick={() => download(f)}
                  >
                    <Download size={18} /> <bdi>{f.name}</bdi>
                  </button>
                  {!!f.model && (
                    <button className="link" onClick={view}>
                      תצוגה תלת־ממדית
                    </button>
                  )}
                </div>
              ))}
              {q && !maker && <Breakdown q={q} />}
            </>
          )}
          {!disabled && o.status !== "unmatched" && (
            <button className="link danger" onClick={() => M("issue")}>
              דיווח על בעיה
            </button>
          )}
        </div>
        <div className="stack">
          <h3>מעקב הזמנה</h3>
          <div className="timeline">
            {o.events
              .filter((e) => !e.chat)
              .slice()
              .reverse()
              .map((e, i) => (
                <div key={i}>
                  <b>{e.title}</b>
                  <small>
                    {fmt(e.time)} · {roles[e.role]}
                  </small>
                </div>
              ))}
          </div>
          {!courier && (
            <>
              <h3 className="row tight">
                <MessageCircle />
                שיחה על ההזמנה
              </h3>
              <div className="chat" aria-live="polite">
                {o.events
                  .filter((e) => e.chat)
                  .map((e, i) => (
                    <div className={role === e.role ? "mine" : ""} key={i}>
                      <small>
                        {roles[e.role]} · {fmt(e.time)}
                      </small>
                      {e.title}
                    </div>
                  ))}
                {!o.events.some((e) => e.chat) && (
                  <small>
                    כאן אפשר לשאול שאלות על המידות, הצבע או זמן ההכנה.
                  </small>
                )}
              </div>
              <form
                className="row tight"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (msg.trim()) submit("message", { message: msg });
                }}
              >
                <input
                  maxLength={600}
                  value={msg}
                  placeholder="כתיבת הודעה…"
                  onChange={(e) => S(e.target.value)}
                />
                <button
                  className="send"
                  aria-label="שליחה"
                  disabled={busy || !msg.trim()}
                >
                  <Send />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      {mode === "quote" ? (
        <Propose submit={submit} o={o} busy={busy} close={() => M("")} />
      ) : (
        mode && (
          <Dialog
            title={
              {
                issue: "דיווח על בעיה",
                revise: "בקשת שינוי",
                cancel: "ביטול ההזמנה",
                decline: "העברת העבודה",
                refund: "סגירת ההזמנה",
                deliver: "אישור מסירה",
                pack: "אישור בקרת איכות",
                acceptOffer: "אישור הצעת מחיר",
                reprint: "אישור הדפסה חוזרת",
              }[mode]
            }
            onClose={() => M("")}
            action={
              <button
                className="primary"
                disabled={
                  busy || (["issue", "revise"].includes(mode) && !reason.trim())
                }
                onClick={() => submit(mode, { reason })}
              >
                אישור
              </button>
            }
          >
            {["issue", "revise"].includes(mode) ? (
              <textarea
                placeholder="מה קרה או מה צריך לשנות?"
                value={reason}
                maxLength={500}
                onChange={(e) => R(e.target.value)}
              />
            ) : (
              <p>
                {
                  {
                    pack: "בדקתי מידות, צבע וגימור מול המפרט וארזתי את החבילה.",
                    deliver: "החבילה נמסרה ליעד בדמו.",
                    acceptOffer:
                      "הקובץ וההצעה אושרו על ידי. סה״כ " +
                      money(q?.total) +
                      " כולל משלוח, ללא חיוב בדמו.",
                    decline: "המערכת תחפש מדפיס זמין אחר.",
                    cancel: "העבודה תבוטל ושריון המלאי ישוחרר.",
                    refund: "ההזמנה תיסגר. תשלום דמו קיים יזוכה.",
                    reprint:
                      "הייצור יתחיל מחדש עם חומר נוסף, ללא חיוב נוסף ללקוח.",
                  }[mode]
                }
              </p>
            )}
          </Dialog>
        )
      )}
      {mesh && (
        <Dialog title={o.title} onClose={() => V(null)}>
          <Viewer
            mesh={mesh}
            color={colors[c.color][1]}
            name={o.title}
            scale={c.scale}
          />
        </Dialog>
      )}
    </>
  );
}
function Propose({ submit, o, busy, close }) {
  const [files, F] = useState([]),
    [design, D] = useState(45),
    [cfg, C] = useState(o.cfg),
    [mesh, V] = useState(null),
    [err, E] = useState("");
  async function choose(a) {
    V(null);
    F(a);
    E("");
    if (a[0])
      try {
        if (a[0].size > 12000000) throw Error("קובץ גדול מדי");
        V(parseMesh(await a[0].arrayBuffer()));
      } catch (e) {
        E(e.message);
      }
  }
  const q = mesh ? price(mesh.info, cfg) : null;
  return (
    <Dialog
      title="הצעה לתכנון והדפסה"
      onClose={close}
      action={
        <button
          className="primary"
          disabled={busy || !q}
          onClick={() => submit("quote", { design, cfg }, files)}
        >
          שליחת הצעה {q && money(q.total + design)}
        </button>
      }
    >
      <div className="stack">
        <Files files={files} onChange={choose} model />
        {err && <p className="warn">{err}</p>}
        <div className="pair">
          <label>
            שכר תכנון בש״ח
            <input
              type="number"
              min="0"
              max="2000"
              value={design}
              onChange={(e) => D(+e.target.value)}
            />
          </label>
          <label>
            חומר
            <select
              value={cfg.mat}
              onChange={(e) => C({ ...cfg, mat: e.target.value })}
            >
              {Object.keys(materials).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
        <Swatches value={cfg.color} change={(color) => C({ ...cfg, color })} />
        {q && <Breakdown q={{ ...q, design, total: q.total + design }} />}
      </div>
    </Dialog>
  );
}
