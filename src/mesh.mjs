// Binary and ASCII STL. Coordinates are interpreted as millimeters.
export function parseMesh(buf) {
  const v = new DataView(buf),
    count = buf.byteLength >= 84 ? v.getUint32(80, true) : 0;
  let pos;
  if (count > 0 && 84 + 50 * count === buf.byteLength) {
    if (count > 150000)
      throw Error("המודל מורכב מדי. יש לפשט לעד 150,000 משולשים.");
    pos = new Float32Array(count * 9);
    for (let i = 0; i < count; i++)
      for (let j = 0; j < 9; j++)
        pos[i * 9 + j] = v.getFloat32(96 + i * 50 + 4 * j, true);
  } else {
    const ascii = new TextDecoder().decode(buf);
    if (!/^\s*solid/i.test(ascii)) throw Error("הקובץ אינו STL תקין");
    const pts = [];
    for (const m of ascii.matchAll(/\bvertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) {
      pts.push(+m[1], +m[2], +m[3]);
      if (pts.length > 1350000) throw Error("יש לפשט את המודל");
    }
    pos = Float32Array.from(pts);
  }
  if (pos.length < 36 || pos.length % 9)
    throw Error("לא נמצאו מספיק משולשים בקובץ");
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity],
    vert = new Map(),
    edges = new Map();
  let area = 0,
    vol = 0;
  function vertex(i) {
    const key = [0, 1, 2].map((j) => Math.round(pos[i + j] * 10000)).join();
    if (!vert.has(key)) vert.set(key, vert.size);
    return vert.get(key);
  }
  function edge(a, b) {
    if (a === b) return;
    const k = Math.min(a, b) * 1000000 + Math.max(a, b);
    const n = edges.get(k);
    const sign = a < b ? 1 : -1;
    if (n === undefined) edges.set(k, sign);
    else if (n === -sign) edges.set(k, 0);
    else throw Error("נמצאה חפיפה או כיווניות לא אחידה. יש לתקן את רשת המודל.");
  }
  for (let i = 0; i < pos.length; i += 9) {
    for (let j = 0; j < 9; j++) {
      const n = pos[i + j];
      if (!Number.isFinite(n) || Math.abs(n) > 100000)
        throw Error("ערכי קואורדינטות לא תקינים");
      lo[j % 3] = Math.min(lo[j % 3], n);
      hi[j % 3] = Math.max(hi[j % 3], n);
    }
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2],
      a = pos[i + 3] - x,
      b = pos[i + 4] - y,
      c = pos[i + 5] - z,
      d = pos[i + 6] - x,
      e = pos[i + 7] - y,
      f = pos[i + 8] - z;
    const nx = b * f - c * e,
      ny = c * d - a * f,
      nz = a * e - b * d;
    area += Math.hypot(nx, ny, nz) / 2;
    vol += (x * nx + y * ny + z * nz) / 6;
    const u = vertex(i),
      w = vertex(i + 3),
      t = vertex(i + 6);
    if (u !== w && w !== t && t !== u) {
      edge(u, w);
      edge(w, t);
      edge(t, u);
    }
  }
  if ([...edges.values()].some((n) => n !== 0))
    throw Error("הרשת פתוחה. יש לסגור חורים במודל ולנסות שוב.");
  if (Math.abs(vol) < 1 || hi.some((n, i) => n - lo[i] < 0.1))
    throw Error("נפח זעיר או שטוח. בדקו שהיחידות הן מ״מ.");
  return {
    pos,
    info: {
      area,
      volume: Math.abs(vol),
      dims: hi.map((n, i) => n - lo[i]),
      triangles: pos.length / 9,
    },
  };
}
export function binary(points) {
  const buf = new ArrayBuffer(84 + (50 * points.length) / 9),
    v = new DataView(buf);
  v.setUint32(80, points.length / 9, true);
  for (let i = 0; i < points.length; i += 9) {
    const off = 84 + (i / 9) * 50;
    const [x, y, z, a, b, c, d, e, f] = points.slice(i, i + 9);
    const n = [
      (b - y) * (f - z) - (c - z) * (e - y),
      (c - z) * (d - x) - (a - x) * (f - z),
      (a - x) * (e - y) - (b - y) * (d - x),
    ];
    n.forEach((v1, j) =>
      v.setFloat32(off + j * 4, v1 / (Math.hypot(...n) || 1), true),
    );
    for (let j = 0; j < 9; j++)
      v.setFloat32(off + 12 + j * 4, points[i + j], true);
  }
  return buf;
}
