import React, { useEffect, useRef } from "react";
import { X, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { areas, colors, money, duration } from "./domain.mjs";
export function Dialog({ title, onClose, back, wide, children, action }) {
  const box = useRef(null);
  useEffect(() => {
    const d = box.current;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={box}
      className={wide ? "wide" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === box.current) onClose();
      }}
    >
      <div className="sheet">
        <header>
          {back && (
            <button className="round" aria-label="חזרה" onClick={back}>
              <ArrowRight />
            </button>
          )}
          <h2>{title}</h2>
          <button className="round" aria-label="סגירה" onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="content">{children}</div>
        {action && <footer>{action}</footer>}
      </div>
    </dialog>
  );
}
export const Area = ({ value, onChange }) => (
  <label>
    אזור השירות
    <select value={value} onChange={(e) => onChange(+e.target.value)}>
      {areas.map(([name], i) => (
        <option key={name} value={i}>
          {name}
        </option>
      ))}
    </select>
  </label>
);
export const Swatches = ({ value, change }) => (
  <div className="swatches">
    {Object.entries(colors).map(([key, [name, hex]]) => (
      <button
        key={key}
        title={name}
        aria-label={name}
        aria-pressed={value === key}
        className={value === key ? "chosen" : ""}
        style={{ background: hex }}
        onClick={() => change(key)}
      >
        {value === key && (
          <Check
            size={18}
            color={["black", "blue"].includes(key) ? "white" : "#17191b"}
          />
        )}
      </button>
    ))}
  </div>
);
export const Stepper = ({ value, min = 1, max = 10, onChange }) => (
  <div className="stepper" dir="ltr">
    <button
      aria-label="הפחתה"
      disabled={value <= min}
      onClick={() => onChange(value - 1)}
    >
      <Minus />
    </button>
    {value}
    <button
      aria-label="הוספה"
      disabled={value >= max}
      onClick={() => onChange(value + 1)}
    >
      <Plus />
    </button>
  </div>
);
export function Breakdown({ q }) {
  return (
    <div className="breakdown">
      {[
        ["הכנה ובקרה", q.base],
        ["חומר גלם · " + q.g + " גרם", q.plastic],
        ["זמן מכונה · " + duration(q.mins), q.machine],
        ["תכנון אישי", q.design],
        ["משלוח לדוגמה", q.delivery],
        ["סה״כ", q.total],
      ]
        .filter((a) => a[1])
        .map(([k, n]) => (
          <div className="split" key={k}>
            <span>{k}</span>
            <b dir="ltr">{money(n)}</b>
          </div>
        ))}
    </div>
  );
}
export function Files({ files = [], onChange, model = false }) {
  return (
    <div className="stack tight">
      <label className="file">
        {model ? "צירוף דגם STL" : "צירוף תמונות או סרטונים"}
        <input
          type="file"
          multiple={!model}
          accept={
            model
              ? ".stl"
              : "image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm"
          }
          onChange={(e) => onChange([...e.target.files])}
        />
      </label>
      {files.length > 0 && (
        <div className="split">
          <small>{files.map((f) => f.name).join(" · ")}</small>
          <button className="link" onClick={() => onChange([])}>
            הסרה
          </button>
        </div>
      )}
    </div>
  );
}
