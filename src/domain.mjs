export const areas = [
  ["לב תל אביב", 32.07, 34.777],
  ["הצפון הישן", 32.089, 34.779],
  ["פלורנטין", 32.055, 34.77],
  ["יפו", 32.049, 34.755],
  ["רמת גן", 32.083, 34.815],
  ["גבעתיים", 32.07, 34.81],
  ["הרצליה", 32.166, 34.844],
  ["בת ים", 32.02, 34.75],
];
export const colors = {
  lilac: ["לילך", "#b08aec"],
  orange: ["כתום", "#ff872b"],
  mint: ["מנטה", "#56c7aa"],
  yellow: ["צהוב", "#ffd239"],
  blue: ["כחול", "#3371ef"],
  pink: ["ורוד", "#ff92ab"],
  white: ["לבן", "#fafafa"],
  black: ["שחור", "#33363c"],
};
export const materials = {
  PLA: "לדגמי נוי ושימוש ביתי",
  PETG: "לחלקים עמידים יותר",
  TPU: "לחלקים גמישים",
};
export const products = [
  "אגרטל ספירלה",
  "מעמד לטלפון",
  "חתול גיאומטרי",
  "פסל קשר",
  "כלי לעפרונות",
  "צלוחית לב",
].map((name, id) => ({
  name,
  id,
  color: Object.keys(colors)[id],
  img: "./art/product" + id + ".webp",
}));
export const states = {
  brief: "בקשה לתכנון",
  offer: "ממתינה לאישורך",
  pending: "ממתינה למדפיס",
  unmatched: "נדרש שיבוץ",
  accepted: "ממתינה להדפסה",
  printing: "בהדפסה",
  quality: "בבדיקת איכות",
  ready: "מוכנה לאיסוף",
  shipping: "בדרך אליך",
  done: "נמסרה",
  issue: "בטיפול הצוות",
  cancelled: "בוטלה",
  refunded: "זוכתה",
};
export const roles = {
  client: "לקוח",
  maker: "מדפיס",
  ops: "תפעול",
  courier: "שליח",
};
export const money = (n) =>
  "₪" + Number(n).toLocaleString("he-IL", { maximumFractionDigits: 2 });
export const duration = (m) =>
  m < 60
    ? m + " דק׳"
    : Math.floor(m / 60) + " שע׳" + (m % 60 ? " ו־" + (m % 60) + " דק׳" : "");
export const initial = {
  mat: "PLA",
  color: "lilac",
  infill: 20,
  qty: 1,
  scale: 100,
  area: 0,
};
export function price(mesh, cfg) {
  const { qty, mat, infill, scale } = cfg,
    s = scale / 100;
  const dims = mesh.dims.map((n) => Math.round(n * s * 100) / 100);
  const shell = Math.min(mesh.volume * s ** 3, mesh.area * s * s * 0.85);
  const vol = (shell + ((mesh.volume * s ** 3 - shell) * infill) / 100) / 1000;
  const g = Math.ceil(
    vol * qty * { PLA: 1.24, PETG: 1.27, TPU: 1.2 }[mat] * 1.1,
  );
  const mins = Math.ceil((g / (mat === "TPU" ? 9 : 18)) * 60 + qty * 8);
  const plastic = Math.ceil(g * { PLA: 0.23, PETG: 0.29, TPU: 0.43 }[mat]),
    machine = Math.ceil((mins / 60) * 5),
    base = 12,
    delivery = 15;
  const subtotal = base + plastic + machine;
  return {
    dims,
    g,
    mins,
    plastic,
    machine,
    base,
    delivery,
    subtotal,
    total: subtotal + delivery,
    net: Math.round(subtotal * 0.8),
  };
}
export const distance = (a, b) =>
  Math.round(
    10 *
      Math.hypot(
        (areas[a][1] - areas[b][1]) * 111,
        (areas[a][2] - areas[b][2]) * 94,
      ),
  ) / 10;
export function findPrinters(printers, orders, cfg, q, skip = []) {
  return printers
    .flatMap((p) => {
      const km = distance(cfg.area, p.area);
      if (!p.approved || !p.online || skip.includes(p.id) || km > 8) return [];
      const other = orders.filter(
        (o) =>
          o.pid === p.id &&
          ["accepted", "printing", "quality", "pending", "offer"].includes(
            o.status,
          ),
      );
      const reserved = other.reduce(
        (n, o) =>
          n +
          (!o.consumed && o.cfg.mat === cfg.mat && o.cfg.color === cfg.color
            ? o.q.g
            : 0),
        0,
      );
      if (
        q &&
        (!q.dims.every((n, i) => n <= p.size[i]) ||
          !(p.stock[cfg.mat + ":" + cfg.color] >= q.g + reserved))
      )
        return [];
      const wait = other.reduce((n, o) => n + o.q.mins, 0);
      return [{ ...p, km, wait, score: km * 12 + wait }];
    })
    .sort((a, b) => a.score - b.score || a.id - b.id);
}
export function seedPrinters() {
  return [
    "נועה לוי",
    "אורי כהן",
    "תמר רז",
    "דן שחר",
    "שירה גל",
    "אביב לוי",
    "יעל טל",
    "גל שרון",
  ].map((name, i) => {
    const stock = {};
    for (const [k, mat] of Object.keys(materials).entries())
      for (const [j, col] of Object.keys(colors).entries()) {
        if (
          k === 0 ||
          (k === 1 && (i + j) % 2 === 0) ||
          (k === 2 && i % 3 === 0 && j >= 4)
        )
          stock[mat + ":" + col] = 750;
      }
    const d = [256, 220, 180, 300][i % 4];
    return {
      id: i + 1,
      name,
      model: ["Bambu Lab A1", "Ender 3 V3", "Prusa MINI+", "K1 Max"][i % 4],
      area: i,
      size: [d, d, d],
      stock,
      approved: true,
      online: true,
    };
  });
}
