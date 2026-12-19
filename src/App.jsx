import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  ChevronDown,
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  ArrowLeft,
  ArrowRight,
  X,
  Boxes,
  Printer,
  ShieldCheck,
  Bike,
  ChevronLeft,
  MapPin,
  Info,
  Check,
  Layers,
  PrinterCheck,
  Store,
} from "lucide-react";
import "@fontsource-variable/heebo";
import "./style.css";
import {
  areas,
  roles,
  products,
  money,
  seedPrinters,
  initial,
} from "./domain.mjs";
import { mock, request } from "./api";
import { Dialog, Area } from "./components";
import Create from "./Create";
import Desk from "./Desk";
const flows = [
  ["upload", "העלאת קובץ STL", "הצעת מחיר מיידית לקובץ מוכן"],
  ["ai", "יצירה עם AI", "מתיאור או תמונה למודל תלת־ממד"],
  ["custom", "בקשה אישית", "מתכננים יחד עם מדפיס מקומי"],
];
const icons = [UserRound, Printer, ShieldCheck, Bike];
const samplePrices = [50, 41, 35, 35, 44, 26];
function App() {
  const [data, setData] = useState(mock),
    [role, setRole] = useState("client"),
    [pid, setPid] = useState(1),
    [page, setPage] = useState("store"),
    [pop, setPop] = useState(""),
    [job, setJob] = useState(),
    [search, setSearch] = useState(""),
    [favOnly, setFavOnly] = useState(false),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [offline, setOffline] = useState(false);
  const timer = useRef(),
    serial = useRef(0),
    lock = useRef(false);
  function toast(t) {
    setNote(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(""), 4400);
  }
  async function refresh() {
    const id = ++serial.current;
    try {
      let d = await request("state");
      if (serial.current === id) {
        setData(d);
        setOffline(false);
      }
    } catch {
      if (serial.current === id) setOffline(true);
    }
  }
  useEffect(() => {
    refresh();
    const i = setInterval(() => {
      if (!document.hidden && !lock.current) refresh();
    }, 3500);
    return () => clearInterval(i);
  }, []);
  async function act(path, body = {}, files = [], then) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    serial.current++;
    try {
      const r = await request(path, { ...body, role, pid }, files);
      serial.current++;
      setData(r.state);
      setOffline(false);
      then?.(r);
      return r;
    } catch (e) {
      toast(e.message);
      refresh();
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function close() {
    setNote("");
    setPop("");
  }
  function open(key, params) {
    setNote("");
    setPop(key);
    if (params !== undefined) setJob(params);
  }
  function navigate(r, p = "desk", id) {
    setRole(r);
    setPage(p);
    setJob(id);
    setSearch("");
    close();
    scrollTo(0, 0);
  }
  const home = () => navigate("client", "store");
  const props = {
    data,
    pid,
    setPid,
    role,
    job,
    setJob,
    act,
    busy,
    open,
    close,
    toast,
    navigate,
    home,
  };
  const active = data.orders.filter(
    (o) => !["done", "cancelled", "refunded"].includes(o.status),
  );
  const RoleIcon = icons[Object.keys(roles).indexOf(role)];
  return (
    <>
      <nav>
        <div className="wrap top">
          <button className="brand" aria-label="חזרה לחנות" onClick={home}>
            <img alt="Wolt" src="./art/wolt.svg" />
            <span>דמו עצמאי</span>
          </button>
          <button className="location" onClick={() => open("area")}>
            <MapPin />
            <span>{areas[data.area][0]}</span>
            <ChevronDown size={17} />
          </button>
          {page === "store" ? (
            <label className="search">
              <Search size={21} />
              <input
                type="search"
                placeholder="חיפוש דגמים להדפסה"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button aria-label="ניקוי חיפוש" onClick={() => setSearch("")}>
                  <X />
                </button>
              )}
            </label>
          ) : (
            <button className="link return" onClick={home}>
              <Store /> חזרה לחנות
            </button>
          )}
          <div className="tools">
            <button
              className="profile"
              aria-label={"החלפת תפקיד · " + roles[role]}
              onClick={() => open("roles")}
              title="החלפת תפקיד בדמו"
            >
              <RoleIcon size={21} />
              <span>{role === "client" ? "מצב לקוח" : roles[role]}</span>
              <ChevronDown size={16} />
            </button>
            <button
              className="orders"
              onClick={() => navigate("client")}
              aria-label="ההזמנות שלי"
            >
              <ShoppingBag size={21} />
              <span>ההזמנות שלי</span>
              {active.length > 0 && <b>{active.length}</b>}
            </button>
          </div>
        </div>
      </nav>
      <main className="wrap">
        {offline && (
          <div className="warn" role="alert">
            {PUBLIC_DEMO
              ? "לא ניתן לגשת לאחסון המקומי. נסו לאפשר שמירה בדפדפן."
              : "אין חיבור לשרת המקומי. מנסים להתחבר מחדש…"}
          </div>
        )}
        {page === "store" ? (
          <Storefront
            {...props}
            search={search}
            favOnly={favOnly}
            setFavOnly={setFavOnly}
          />
        ) : (
          <Desk {...props} />
        )}
        <div className="foot">
          <button onClick={() => open("about")}>
            <Layers size={18} /> Layer · הדגמת קונספט עצמאית ל־Wolt
          </button>
          <button onClick={() => open("roles")}>החלפת תפקיד</button>
          <button onClick={() => navigate("maker", "desk", "join")}>
            הצטרפות כמדפיסים
          </button>
          <a href="./guide.html" target="_blank">
            תכנית הפיילוט
          </a>
          <button onClick={() => open("how")}>איך זה עובד?</button>
        </div>
      </main>
      {pop === "area" && <Address {...props} />}
      {pop === "roles" && (
        <Dialog title="באיזה תפקיד לצפות?" onClose={close}>
          <p>כל התפקידים מחוברים לאותן הזמנות בדמו המקומי.</p>
          {Object.entries(roles).map(([k, v], i) => {
            const Icon = icons[i];
            return (
              <button
                key={k}
                className="option"
                onClick={() => {
                  let o = data.orders.find((o) => o.id === job);
                  if (k === "maker" && o?.pid) setPid(o.pid);
                  navigate(k, k === "client" && !o ? "store" : "desk", o?.id);
                }}
              >
                <Icon />
                <div>
                  <b>{v}</b>
                  <small>
                    {
                      [
                        "חנות, יצירה ומעקב",
                        "קבלת עבודות, ציוד והכנסות",
                        "ניהול הרשת ופתרון בעיות",
                        "איסוף חבילות ומסירה",
                      ][i]
                    }
                  </small>
                </div>
                {role === k ? <Check /> : <ChevronLeft />}
              </button>
            );
          })}
          <button className="link pad" onClick={() => open("about")}>
            על ההדגמה והשיתוף המוצע
          </button>
        </Dialog>
      )}
      {["how", "about"].includes(pop) && (
        <Dialog
          title={pop === "how" ? "איך זה עובד?" : "Layer בתוך Wolt"}
          onClose={close}
          action={
            <button className="primary" onClick={close}>
              הבנתי
            </button>
          }
        >
          {pop === "how" ? (
            <div className="stack">
              {[
                [
                  "בוחרים מה להדפיס",
                  "מעלים STL, יוצרים דגם או פונים למדפיס עם רעיון ותמונות. אפשר גם להתחיל מדגם בספרייה.",
                ],
                [
                  "רואים מחיר ובוחרים צבע",
                  "המערכת בודקת מידות, מלאי ועומס אצל מדפיסים באזור שלך. המחיר כולל משלוח לדוגמה.",
                ],
                [
                  "עוקבים עד המסירה",
                  "מתכתבים עם המדפיס ועוקבים אחרי הייצור, בדיקת האיכות והמשלוח במסך ההזמנות.",
                ],
              ].map(([t, d], i) => (
                <div className="row" key={t}>
                  <img
                    width="68"
                    alt=""
                    src={"./art/route" + [0, 2, 1][i] + ".webp"}
                  />
                  <div>
                    <h3>{t}</h3>
                    <p>{d}</p>
                  </div>
                </div>
              ))}
              <button className="link" onClick={() => open("roles")}>
                להתנסות בתור מדפיס או שליח
              </button>
            </div>
          ) : (
            <div className="stack">
              <h3>הצעה לשיתוף פעולה</h3>
              <p>
                חנות אחת לייצור מקומי לפי דרישה. Layer מטפלת בקובץ, בהתאמה ליצרן
                ובבקרת האיכות. אחרי אריזה אפשר יהיה לתאם איסוף באמצעות Wolt
                Drive בכפוף להסכם.
              </p>
              <p>
                זו הדגמה עצמאית ללא קשר מסחרי עם Wolt. המדפיסים, המחירים,
                התשלומים והמשלוחים להמחשה. המידע והקבצים נשמרים מקומית וגלויים
                לכל תפקידי הדמו. נא להשתמש בנתוני דוגמה בלבד.
              </p>
              <a href="./guide.html" target="_blank">
                פתיחת תכנית הפיילוט והארכיטקטורה
              </a>
            </div>
          )}
        </Dialog>
      )}
      {["upload", "ai", "custom", "product"].includes(pop) && (
        <Create
          {...props}
          kind={pop}
          product={pop === "product" ? products[job] : null}
        />
      )}
      {note && <Toast text={note} />}
    </>
  );
}
function Toast({ text }) {
  const elem = useRef();
  useEffect(() => {
    elem.current.showPopover?.();
  }, [text]);
  return (
    <div className="toast" popover="manual" ref={elem} role="status">
      {text}
    </div>
  );
}
function Address({ data, act, busy, close }) {
  const [area, set] = useState(data.area);
  return (
    <Dialog
      title="איפה להדפיס?"
      onClose={close}
      action={
        <button
          className="primary"
          disabled={busy}
          onClick={() => act("area", { area }, [], close)}
        >
          שמירת האזור
        </button>
      }
    >
      <div className="stack">
        <p>
          נחפש מדפסות זמינות בטווח של 8 ק״מ ממרכז האזור. כתובת לדוגמה תתבקש
          בסיום ההזמנה.
        </p>
        <Area value={area} onChange={set} />
      </div>
    </Dialog>
  );
}
function Storefront({ open, search, data, act, favOnly, setFavOnly }) {
  const rail = useRef(),
    [edges, setEdges] = useState([true, false]);
  const list = products.filter(
    (p) =>
      (!favOnly || data.favorites.includes(p.id)) &&
      (
        p.name +
        " " +
        [
          "ואזה אגרטל פרחים עציץ",
          "נייד סמארטפון",
          "חיות פסל",
          "קישוט פסל",
          "מעמד עטים כוס",
          "תכשיטים מגש",
        ][p.id]
      ).includes(search.trim()),
  );
  const check = () => {
    const e = rail.current;
    if (e)
      setEdges([
        Math.abs(e.scrollLeft) < 4,
        Math.abs(e.scrollLeft) + e.clientWidth >= e.scrollWidth - 4,
      ]);
  };
  useEffect(() => {
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [search, favOnly]);
  return (
    <>
      {!search && (
        <>
          <section className="hero">
            <div>
              <h1>הדפסה בתלת־ממד</h1>
              <p>מדפיסים קרוב אליך ומביאים עד הבית</p>
              <button onClick={() => open("how")}>
                <Info size={18} /> איך זה עובד?
              </button>
            </div>
          </section>
          <section>
            <h2>איך מתחילים?</h2>
            <div className="flows">
              {flows.map(([k, t, d], i) => (
                <button
                  key={k}
                  className={"flow flow" + i}
                  onClick={() => open(k)}
                >
                  <img src={"./art/route" + i + ".webp"} alt="" />
                  <div>
                    <h3>{t}</h3>
                    <p>{d}</p>
                  </div>
                  <ArrowLeft />
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      <section className="shelf">
        <div className="split shelfhead">
          <h2>
            {search
              ? "תוצאות חיפוש"
              : favOnly
                ? "הדגמים שאהבתי"
                : "דגמים פופולריים"}
          </h2>
          <div className="row tight">
            <button
              className={"favefilter " + (favOnly ? "selected" : "")}
              onClick={() => setFavOnly(!favOnly)}
              aria-pressed={favOnly}
            >
              <Heart size={18} fill={favOnly ? "currentColor" : "none"} />
              <span>אהבתי</span>
            </button>
            {[ArrowRight, ArrowLeft].map((I, i) => (
              <button
                key={i}
                aria-label={i ? "הדגמים הבאים" : "הדגמים הקודמים"}
                className="round"
                disabled={edges[i]}
                onClick={() =>
                  rail.current.scrollBy({
                    left: (i ? -1 : 1) * rail.current.clientWidth * 0.73,
                    behavior: window.matchMedia(
                      "(prefers-reduced-motion: reduce)",
                    ).matches
                      ? "instant"
                      : "smooth",
                  })
                }
              >
                <I />
              </button>
            ))}
          </div>
        </div>
        <div className="rail" ref={rail} onScroll={check}>
          {list.map((p) => {
            const f = data.favorites.includes(p.id);
            return (
              <article key={p.id}>
                <button
                  className="product"
                  onClick={() => open("product", p.id)}
                >
                  <div>
                    <img src={p.img} alt="" />
                  </div>
                  <h3>{p.name}</h3>
                  <span>החל מ־{money(samplePrices[p.id])} להדפסה</span>
                </button>
                <button
                  className="heart round"
                  aria-label={"שמירה של " + p.name}
                  aria-pressed={f}
                  onClick={() => act("favorite", { id: p.id })}
                >
                  <Heart
                    fill={f ? "#e5445b" : "none"}
                    color={f ? "#e5445b" : "currentColor"}
                  />
                </button>
              </article>
            );
          })}
        </div>
        {!list.length && (
          <div className="empty">
            <Boxes />
            <h3>{favOnly ? "אין כאן דגמים שמורים" : "אין דגם כזה בספרייה"}</h3>
            <button
              className="link"
              onClick={() => (favOnly ? setFavOnly(false) : open("custom"))}
            >
              {favOnly ? "לכל הדגמים" : "שליחת בקשה אישית"}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
