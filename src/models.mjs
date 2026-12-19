import { Shape, ExtrudeGeometry, TorusKnotGeometry } from "three";
import { binary } from "./mesh.mjs";
const { sin, cos, PI } = Math;
export function design(id, opts = {}) {
  let pts = [];
  const tri = (a, b, c) => pts.push(...a, ...b, ...c);
  function link(A, B) {
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      tri(A[i], A[j], B[j]);
      tri(A[i], B[j], B[i]);
    }
  }
  const circle = (n, fn) =>
    Array.from({ length: n }, (_, i) => fn((i * 2 * PI) / n, i));
  function loft(rings) {
    for (let r = 1; r < rings.length; r++) link(rings[r - 1], rings[r]);
    for (const [ring, top] of [
      [rings[0], false],
      [rings.at(-1), true],
    ])
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length],
          center = [0, 0, ring[0][2]];
        if (top) tri(center, a, b);
        else tri(center, b, a);
      });
  }
  if (id === 0 || id === 4) {
    const h = opts.height || (id === 0 ? 128 : 85),
      w = opts.width || 72,
      flutes = opts.ribs || (id === 0 ? 18 : 22),
      r = [];
    const ring = (z, inside) =>
      circle(180, (t) => {
        const u = z / h,
          curve =
            id === 0
              ? 0.83 +
                0.2 * sin(2 * PI * u + 0.22) +
                0.1 * cos(2 * PI * u + 0.7)
              : 1;
        const radius =
          w *
            0.475 *
            curve *
            (1 + 0.045 * cos(flutes * t - (id === 0 ? u * 22 : 0))) -
          (inside ? 2.2 : 0);
        return [radius * cos(t), radius * sin(t), z];
      });
    for (let i = 0; i <= 56; i++) r.push(ring((i * h) / 56, false));
    for (let i = 56; i >= 0; i--)
      r.push(ring(2.4 + (i * (h - 2.4)) / 56, true));
    loft(r);
  } else if (id === 1) {
    const shape = new Shape();
    shape.setFromPoints(
      [
        [0, 0],
        [70, 0],
        [42, 88],
        [36, 88],
        [10, 18],
        [5, 18],
        [5, 26],
        [0, 26],
        [0, 13],
        [14, 13],
        [39, 81],
        [63, 5],
        [0, 5],
      ].map(([x, y]) => ({ x, y })),
    );
    const geo = new ExtrudeGeometry(shape, { depth: 62, bevelEnabled: false });
    geo.rotateX(PI / 2);
    pts = geo.attributes.position.array;
  } else if (id === 2) {
    loft(
      [
        [0, 24, 20, 0],
        [19, 25, 21, 1],
        [45, 17, 15, 2],
        [51, 18, 16, -2],
        [62, 27, 22, -4],
        [76, 23, 19, -4],
        [81, 18, 15, -3],
      ].map(([z, rx, ry, dy], i) =>
        circle(10, (t) => [
          rx * cos(t + 0.13 * (i % 2)),
          dy + ry * sin(t + 0.13 * (i % 2)),
          z,
        ]),
      ),
    );
    for (let sign of [-1, 1]) {
      const x = sign * 17,
        a = [x - 7, -9, 77],
        b = [x + 7, -9, 77],
        c = [x, 6, 77],
        d = [x * 1.28, -7, 98];
      tri(a, c, b);
      tri(a, b, d);
      tri(b, c, d);
      tri(c, a, d);
    }
  } else if (id === 3) {
    const geo = new TorusKnotGeometry(26, 8, 192, 24, 2, 3).toNonIndexed();
    // Weld the periodic sweep seam.
    const p = geo.attributes.position.array;
    const orig = new TorusKnotGeometry(26, 8, 192, 24, 2, 3);
    const arr = orig.attributes.position.array;
    for (let i = 0; i < orig.index.count; i++) {
      const j = orig.index.array[i] % (192 * 25);
      const k = (j % 25 === 24 ? j - 24 : j) * 3;
      p.set(arr.subarray(k, k + 3), i * 3);
    }
    pts = p;
  } else {
    loft(
      [
        [0, 0.95],
        [3, 1],
        [16, 1],
        [16, 0.935],
        [3, 0.92],
      ].map(([z, s]) =>
        circle(100, (t) => [
          s * 48 * sin(t) ** 3,
          s * 3 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)),
          z,
        ]),
      ),
    );
  }
  return binary(pts);
}
export function relief(element) {
  const c = document.createElement("canvas"),
    n = 112;
  c.width = c.height = n;
  const ctx = c.getContext("2d"),
    w = element.videoWidth || element.naturalWidth,
    h = element.videoHeight || element.naturalHeight,
    m = Math.min(w, h);
  ctx.drawImage(element, (w - m) / 2, (h - m) / 2, m, m, 0, 0, n, n);
  const data = ctx.getImageData(0, 0, n, n).data,
    pts = [];
  const v = (x, y, top) => {
    const i = ((n - 1 - y) * n + x) * 4;
    return [
      x * 0.8,
      y * 0.8,
      top
        ? 2 +
          4 *
            (1 -
              (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255)
        : 0,
    ];
  };
  for (let x = 0; x < n - 1; x++)
    for (let y = 0; y < n - 1; y++) {
      const corn = [
        [x, y],
        [x + 1, y],
        [x + 1, y + 1],
        [x, y + 1],
      ];
      const [a, b, c, d] = corn.map((k) => v(...k, true)),
        [A, B, C, D] = corn.map((k) => v(...k, false));
      pts.push(
        ...a,
        ...b,
        ...c,
        ...a,
        ...c,
        ...d,
        ...A,
        ...C,
        ...B,
        ...A,
        ...D,
        ...C,
      );
      const side = (a, b, A, B) => pts.push(...b, ...a, ...A, ...b, ...A, ...B);
      if (!x) side(d, a, D, A);
      if (!y) side(a, b, A, B);
      if (x === n - 2) side(b, c, B, C);
      if (y === n - 2) side(c, d, C, D);
    }
  return binary(pts);
}
