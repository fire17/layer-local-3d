import React, { useEffect, useState, useMemo, useRef } from "react";
import {
  UploadCloud,
  ArrowLeft,
  Sparkles,
  ImagePlus,
  Box,
  Printer,
  ShieldCheck,
  Check,
  Clock,
  FileBox,
  MapPin,
} from "lucide-react";
import {
  Dialog,
  Files,
  Stepper,
  Swatches,
  Area,
  Breakdown,
} from "./components";
import {
  initial,
  areas,
  colors,
  materials,
  money,
  price,
  findPrinters,
  duration,
  products,
} from "./domain.mjs";
import { design, relief } from "./models.mjs";
import { parseMesh } from "./mesh.mjs";
import Viewer from "./Viewer";
import { request } from "./api";
const defaults = {
  0: "אגרטל לילך בגובה 120 מ״מ עם 16 צלעות",
  1: "מעמד כתום לטלפון",
  4: "כלי כחול לעפרונות בגובה 90 מ״מ",
  5: "צלוחית לב ורודה",
};
function inputFile(buf, name) {
  return new File([buf], name + ".stl", { type: "model/stl" });
}
export default function Create({
  kind,
  product,
  close,
  act,
  busy,
  data,
  navigate,
  toast,
}) {
  const [step, setStep] = useState(kind),
    [cfg, setCfg] = useState({
      ...initial,
      area: data.area,
      color: product?.color || "lilac",
    }),
    [designState, setDesign] = useState(null),
    [src, setSrc] = useState([]),
    [text, setText] = useState(""),
    [address, setAddress] = useState(""),
    [note, setNote] = useState(""),
    [rights, setRights] = useState(false),
    [loading, setLoading] = useState(false),
    [draft, setDraft] = useState(),
    [error, setError] = useState(""),
    [drag, setDrag] = useState(false);
  const visual = useRef(),
    key = useRef(crypto.randomUUID());
  const update = (o) => setCfg((x) => ({ ...x, ...o }));
  function show(buf, title, desc = "") {
    try {
      let mesh = parseMesh(buf);
      setDesign({ mesh, file: inputFile(buf, title), title, desc });
      setError("");
      setStep("config");
    } catch (e) {
      setError(e.message);
    }
  }
  function sample(p) {
    update({ color: p.color });
    show(design(p.id), p.name, "דגם להמחשה. הקובץ שיודפס מוצג כאן בתלת־ממד.");
  }
  useEffect(() => {
    if (product) sample(product);
  }, []);
  async function load(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".stl") || file.size > 12000000)
      return setError("יש לבחור קובץ STL עד 12MB.");
    show(
      await file.arrayBuffer(),
      file.name.replace(/\.stl$/i, "").slice(0, 74),
    );
  }
  const srcURL = useMemo(
    () => (src[0] ? URL.createObjectURL(src[0]) : null),
    [src],
  );
  useEffect(
    () => () => {
      if (srcURL) URL.revokeObjectURL(srcURL);
    },
    [srcURL],
  );
  function add(files) {
    if (
      files.length > 4 ||
      files.some((f) => f.size > 12000000) ||
      files.reduce((s, f) => s + f.size, 0) > 24000000
    )
      return setError("אפשר לצרף עד 4 קבצים, עד 12MB לקובץ ו־24MB יחד.");
    setError("");
    setSrc(files);
  }
  async function generate() {
    setError("");
    setLoading(true);
    try {
      if (src.length) {
        const el = visual.current;
        if (!(el?.videoWidth || el?.naturalWidth))
          throw Error("לא הצלחנו לקרוא את המדיה. נסו תמונה או סרטון אחר.");
        el.pause?.();
        setDraft(null);
        show(
          relief(el),
          "תבליט אישי",
          "תבליט לפי בהירות ריבוע מרכזי בתמונה. כהה בולט יותר.",
        );
      } else {
        const d = await request("generate", { text });
        if (d.id === null)
          throw Error(
            "לא זוהה דגם נתמך. נסו אגרטל, מעמד לטלפון, כלי לעפרונות או צלוחית לב, או עברו לתכנון אישי.",
          );
        setDraft(d);
        update({ color: d.color });
        show(
          design(d.id, d),
          products[d.id].name,
          d.source === "local"
            ? "הצעת AI מקומי על בסיס תבנית. בדקו מידות לפני אישור."
            : "הצעה מתבנית לפי מילות מפתח. בדקו מידות לפני אישור.",
        );
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  const q = designState ? price(designState.mesh.info, cfg) : null;
  const choices = q ? findPrinters(data.printers, data.orders, cfg, q) : [],
    first = choices[0];
  const submit = () =>
    act(
      "order",
      {
        key: key.current,
        cfg,
        kind: step === "custom" ? "custom" : kind,
        title: step === "custom" ? "בקשה אישית" : designState.title,
        text,
        note,
        address,
        rights,
      },
      step === "custom" ? src : [designState.file],
      (r) => navigate("client", "desk", r.id),
    );
  const checkout = (
    <>
      <Area value={cfg.area} onChange={(area) => update({ area })} />
      <label>
        כתובת למשלוח בדמו
        <input
          placeholder="לדוגמה, רחוב הדוגמה 12"
          value={address}
          maxLength={95}
          onChange={(e) => setAddress(e.target.value)}
        />
      </label>
      <label className="agree">
        <input
          type="checkbox"
          checked={rights}
          onChange={(e) => setRights(e.target.checked)}
        />
        יש לי הרשאה להשתמש בקבצים והדגם מיועד לשימוש בטוח.
      </label>
      <small>
        הדגמה בלבד. אין להזין פרטים אמיתיים. לא יתבצע חיוב ולא יוזמן משלוח.
      </small>
    </>
  );
  const valid = rights && address.trim().length >= 4;
  function change(s) {
    setError("");
    setStep(s);
  }
  let title, action, body, back;
  if (step === "upload") {
    title = "העלאת קובץ STL";
    body = (
      <div className="stack">
        <label
          className={"drop " + (drag ? "active" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            load(e.dataTransfer.files[0]);
          }}
        >
          <UploadCloud size={42} />
          <h3>גררו קובץ לכאן או לחצו לבחירה</h3>
          <p>STL עד 12MB · יחידות במילימטרים</p>
          <input
            type="file"
            accept=".stl"
            onChange={(e) => load(e.target.files[0])}
          />
        </label>
        <button className="option" onClick={() => sample(products[0])}>
          <img width="70" src={products[0].img} alt="" />
          <div>
            <b>רק רוצים להתנסות?</b>
            <small>פתיחת קובץ לדוגמה · אגרטל ספירלה</small>
          </div>
          <ArrowLeft />
        </button>
      </div>
    );
  } else if (step === "ai") {
    title = "יצירת דגם";
    body = (
      <div className="stack">
        <p>
          {PUBLIC_DEMO
            ? "בדמו הציבורי משתמשים במילות מפתח ובארבע תבניות. מודל השפה זמין בגרסת השרת המקומית."
            : "מודל שפה מקומי מציע מאפיינים מתוך ארבע תבניות. אם הוא לא זמין, ניעזר במילות מפתח."}{" "}
          מתמונה או מסרטון אפשר ליצור תבליט.
        </p>
        {!src.length && (
          <>
            <label>
              מה ליצור?
              <textarea
                maxLength={350}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={defaults[0]}
              />
            </label>
            <div className="chips">
              {Object.entries(defaults).map(([i, s]) => (
                <button key={i} onClick={() => setText(s)}>
                  {products[i].name}
                </button>
              ))}
            </div>
          </>
        )}
        {srcURL &&
          (src[0].type.startsWith("video") ? (
            <>
              <video
                key={srcURL}
                controls
                playsInline
                muted
                ref={visual}
                src={srcURL}
              />
              <small>עצרו על הפריים הרצוי ולחצו על יצירה.</small>
            </>
          ) : (
            <img
              alt="תמונה לתבליט"
              className="source"
              ref={visual}
              src={srcURL}
            />
          ))}
        <Files files={src} onChange={(a) => add(a.slice(0, 1))} />
        <button className="link" onClick={() => change("custom")}>
          לדגם אחר, עוברים לתכנון עם מדפיס
        </button>
      </div>
    );
    action = (
      <button
        disabled={loading || (!text.trim() && !src.length)}
        className="primary"
        onClick={generate}
      >
        <Sparkles />
        {loading
          ? "יוצרים דגם…"
          : src.length
            ? "יצירת תבליט מהתמונה"
            : "יצירת דגם מהתיאור"}
      </button>
    );
  } else if (step === "custom") {
    title = "בקשה אישית";
    body = (
      <div className="stack">
        <p>
          מדפיס מהאזור יקבל את הבקשה ויוכל לשלוח שאלות, קובץ והצעת מחיר דרך
          ההזמנות שלי.
        </p>
        <label>
          מה תרצו להדפיס?
          <textarea
            maxLength="1500"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="מה השימוש, מה המידות ואיך זה אמור להיראות?"
          />
        </label>
        <Files files={src} onChange={add} />
        <small>עד 4 קובצי תמונה או וידאו, 12MB לקובץ, עד 24MB יחד.</small>
        {checkout}
      </div>
    );
    action = (
      <button
        className="primary"
        disabled={busy || !valid || text.trim().length < 4}
        onClick={submit}
      >
        שליחת בקשה להצעה ללא חיוב
      </button>
    );
  } else if (step === "config" && q) {
    const { mesh, title: t, desc } = designState;
    title = t;
    back = !product ? () => change(kind) : null;
    body = (
      <div className="config">
        <div className="stack">
          <Viewer
            name={t}
            mesh={mesh}
            color={colors[cfg.color][1]}
            scale={cfg.scale}
          />
          <div className="split">
            <b dir="ltr">{q.dims.map((n) => +n.toFixed(1)).join(" × ")} mm</b>
            <small>{mesh.info.triangles.toLocaleString()} משולשים</small>
          </div>
          {desc && <small>{desc}</small>}
          {draft && [0, 4].includes(draft.id) && (
            <div className="pair">
              {[
                ["height", "גובה במ״מ", 35, 195],
                ["ribs", "צלעות", 6, 32],
              ].map(([k, t, min, max]) => (
                <label key={k}>
                  {t} · {draft[k]}
                  <input
                    type="range"
                    value={draft[k]}
                    min={min}
                    max={max}
                    onChange={(e) => {
                      const d = { ...draft, [k]: +e.target.value };
                      setDraft(d);
                      show(design(d.id, d), products[d.id].name, desc);
                    }}
                  />
                </label>
              ))}
            </div>
          )}
          <details>
            <summary>פירוט האומדן</summary>
            <Breakdown q={q} />
            <small>אומדן גאומטרי לפני חיתוך ובדיקת תמיכות.</small>
          </details>
        </div>
        <div className="stack">
          <label>
            חומר להדפסה
            <select
              value={cfg.mat}
              onChange={(e) => update({ mat: e.target.value })}
            >
              {Object.entries(materials).map(([k, d]) => (
                <option value={k} key={k}>
                  {k} · {d}
                </option>
              ))}
            </select>
          </label>
          <div>
            <b>צבע · {colors[cfg.color][0]}</b>
            <Swatches value={cfg.color} change={(color) => update({ color })} />
          </div>
          <div className="pair">
            <label>
              קנה מידה באחוזים
              <input
                type="number"
                min="10"
                max="400"
                value={cfg.scale || ""}
                onChange={(e) => update({ scale: +e.target.value })}
              />
            </label>
            <label>
              מילוי פנימי
              <select
                value={cfg.infill}
                onChange={(e) => update({ infill: +e.target.value })}
              >
                {[10, 20, 40, 60, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="split">
            <b>כמות</b>
            <Stepper value={cfg.qty} onChange={(qty) => update({ qty })} />
          </div>
          {cfg.scale < 10 || cfg.scale > 400 || !Number.isInteger(cfg.scale) ? (
            <p className="warn">יש לבחור אחוז שלם בין 10 ל־400.</p>
          ) : first ? (
            <div className="info">
              <div className="row tight">
                <Printer />
                <b>{choices.length} מדפסות מתאימות באזור</b>
              </div>
              <p>
                {first.model} · {areas[first.area][0]}
              </p>
              <small>
                זמן משוער כולל תור ומשלוח · {duration(first.wait + q.mins + 55)}
              </small>
            </div>
          ) : (
            <div className="warn">
              אין התאמה למידות ולמלאי באזור. נסו צבע אחר, קנה מידה קטן יותר או{" "}
              <button className="link" onClick={() => change("custom")}>
                בקשה אישית
              </button>
              .
            </div>
          )}
        </div>
      </div>
    );
    action = (
      <button
        className="primary split"
        disabled={
          !first ||
          cfg.scale < 10 ||
          cfg.scale > 400 ||
          !Number.isInteger(cfg.scale)
        }
        onClick={() => change("checkout")}
      >
        <span>המשך להזמנה</span>
        <span>{money(q.total)} כולל משלוח</span>
      </button>
    );
  } else if (step === "checkout") {
    title = "סיכום הזמנה";
    back = () => change("config");
    body = (
      <div className="stack">
        <div className="row">
          <FileBox />
          <b>
            {designState.title} × {cfg.qty}
          </b>
          <span>
            {cfg.mat} · {colors[cfg.color][0]}
          </span>
        </div>
        <Breakdown q={q} />
        {first ? (
          <div className="info">
            <b>התאמה מוצעת · {first.name}</b>
            <p>
              {first.model} · {areas[first.area][0]} · כ־
              {duration(first.wait + q.mins + 55)} עד המסירה
            </p>
          </div>
        ) : (
          <p className="warn">
            אין כרגע מדפסת מתאימה באזור הזה. אפשר לחזור לשינוי המפרט.
          </p>
        )}
        <label>
          הערה למדפיס (רשות)
          <input
            maxLength={400}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {checkout}
      </div>
    );
    action = (
      <button
        className="primary"
        disabled={busy || !first || !valid}
        onClick={submit}
      >
        אישור הזמנת דמו · {money(q.total)}
      </button>
    );
  }
  return (
    <Dialog
      key={step}
      title={title || "טוענים דגם…"}
      onClose={close}
      back={back}
      wide={step === "config"}
      action={action}
    >
      {body}
      {error && (
        <div role="alert" className="warn">
          {error}
        </div>
      )}
    </Dialog>
  );
}
