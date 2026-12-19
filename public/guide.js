const fields = [
  ["מחיר ייצור ותכנון", 50],
  ["עמלת הפלטפורמה באחוזים", 20, 100],
  ["משלוח שנגבה", 15],
  ["עלות שליח", 15],
  ["סליקה באחוזים", 2, 100],
  ["תמיכה להזמנה", 2],
  ["שיעור תקלות באחוזים", 5, 100],
  ["עלות תקלה", 55],
  ["הוצאות קבועות לחודש", 8000],
];
const element = (id) => document.getElementById(id);
const inputs = fields.map(([name, value, max = 1000000]) => {
  const label = document.createElement("label");
  label.textContent = name;
  const field = document.createElement("input");
  Object.assign(field, { type: "number", min: 0, max, value, step: "any" });
  label.append(field);
  element("inputs").append(label);
  field.oninput = compute;
  return field;
});
const ils = new Intl.NumberFormat("he-IL", {
  style: "currency",
  currency: "ILS",
});
function compute() {
  const [price, fee, charge, delivery, payment, support, rate, claim, fixed] =
    inputs.map((i) => Math.min(+i.max, Math.max(0, +i.value)));
  const revenue = (price * fee) / 100;
  const margin =
    revenue +
    charge -
    delivery -
    ((price + charge) * payment) / 100 -
    support -
    (rate * claim) / 100;
  element("margin").textContent = ils.format(margin);
  element("line").textContent =
    "תשלום הלקוח הוא " +
    ils.format(price + charge) +
    " וחלק הפלטפורמה לפני עלויות הוא " +
    ils.format(revenue) +
    ".";
  element("maker").textContent =
    "למדפיס לפני עלויות הייצור שלו יישארו " + ils.format(price - revenue) + ".";
  element("breakeven").textContent =
    margin > 0
      ? "לאיזון חודשי דרושות כ־" +
        Math.ceil(fixed / margin).toLocaleString("he-IL") +
        " הזמנות בתנאים האלה."
      : "אין נקודת איזון כל עוד התרומה להזמנה אינה חיובית.";
}
compute();
