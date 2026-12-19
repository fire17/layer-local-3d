import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createStore } from "../server/store.mjs";
import { generate } from "../server/ai.mjs";
import { parseMesh, binary } from "../src/mesh.mjs";
import { design } from "../src/models.mjs";
import { price, initial, seedPrinters, findPrinters } from "../src/domain.mjs";
const stl = { originalname: "sample.stl", buffer: Buffer.from(design(1)) };
const base = () => ({
  kind: "upload",
  role: "client",
  title: "Test",
  key: randomUUID(),
  text: "",
  address: "test address",
  note: "",
  rights: true,
  cfg: { ...initial },
});
function context(t) {
  const s = createStore(":memory:");
  t.after(s.close);
  const one = (params = {}) =>
    s.write(
      "order",
      { ...base(), ...params },
      params.kind === "custom" ? [] : [stl],
    ).state.orders[0];
  const step = (o, role, action, extra = {}, files = []) =>
    s
      .write(
        "action",
        { role, action, id: o.id, pid: o.pid, revision: o.revision, ...extra },
        files,
      )
      .state.orders.find((a) => a.id === o.id);
  return { s, one, step };
}
test("six models can be read, measured and priced", () => {
  for (let i = 0; i < 6; i++) {
    const info = parseMesh(design(i)).info;
    const q = price(info, initial);
    assert.equal(q.subtotal, [50, 41, 35, 35, 44, 26][i]);
    assert.ok(info.volume > 0 && info.area > 0);
    assert.ok(price(info, { ...initial, qty: 2 }).g > q.g);
  }
});
test("ASCII and binary yield the same tetrahedron volume. Reject open shells and invalid coordinates", () => {
  const a = [0, 0, 0],
    b = [10, 0, 0],
    c = [0, 10, 0],
    d = [0, 0, 10];
  const tris = [
    [a, c, b],
    [a, b, d],
    [a, d, c],
    [b, c, d],
  ];
  const file =
    "solid test\n" +
    tris
      .map(
        (t) =>
          "facet normal 0 0 0\nouter loop\n" +
          t.map((v) => "vertex " + v.join(" ")).join("\n") +
          "\nendloop\nendfacet",
      )
      .join("\n") +
    "\nendsolid test";
  for (const buf of [
    new TextEncoder().encode(file).buffer,
    binary(tris.flat(2)),
  ]) {
    assert.ok(Math.abs(parseMesh(buf).info.volume - 1000 / 6) < 0.0001);
  }
  const pts = tris.flat(2);
  pts[0] = 3;
  assert.throws(() => parseMesh(binary(pts)));
  pts[0] = NaN;
  assert.throws(() => parseMesh(binary(pts)));
});
test("distance, queue, color, bed size and availability drive matching", () => {
  const p = seedPrinters(),
    q = price(parseMesh(design(1)).info, initial);
  const list = findPrinters(p, [], initial, q);
  assert.equal(list[0].id, 1);
  assert.equal(
    list.some((x) => x.area === 6),
    false,
  );
  p[0].online = false;
  p[1].size = [30, 30, 30];
  p[2].stock["PLA:lilac"] = 0;
  p[3].approved = false;
  assert.equal(
    findPrinters(p, [], initial, q).some((x) => x.id <= 4),
    false,
  );
});
test("idempotent creation, role checks, stale edits, physical consumption and delivery", (t) => {
  const { s, one, step } = context(t),
    params = base();
  let o = one(params);
  const before = s.state().printers[0].stock["PLA:lilac"];
  assert.equal(one(params).id, o.id);
  assert.equal(s.state().orders.length, 1);
  assert.throws(() => step(o, "client", "accept"));
  assert.throws(() => step(o, "maker", "accept", { pid: 2 }));
  assert.throws(() => step(o, "courier", "deliver"));
  const stale = o;
  o = step(o, "maker", "accept");
  assert.throws(() => step(stale, "client", "cancel"));
  for (const a of ["start", "finish", "pack"]) o = step(o, "maker", a);
  assert.equal(s.state().printers[0].stock["PLA:lilac"], before - o.q.g);
  o = step(o, "courier", "pickup");
  o = step(o, "courier", "deliver");
  o = step(o, "client", "rate", { rating: 5 });
  assert.equal(o.status, "done");
  assert.throws(() => step(o, "client", "rate", { rating: 1 }));
});
test("reservation prevents a second booking. Cancel releases it, retry reroutes", (t) => {
  const { s, one, step } = context(t);
  const [p] = s.state().printers;
  p.stock["PLA:lilac"] = 54;
  const save = () =>
    s.write("printer", { role: "maker", pid: p.id, printer: p });
  save();
  const first = one(),
    second = one();
  assert.notEqual(first.pid, second.pid);
  p.stock["PLA:lilac"] = 0;
  assert.throws(save);
  step(first, "client", "cancel");
  const third = one();
  assert.equal(third.pid, 1);
  assert.notEqual(step(third, "maker", "decline").pid, 1);
});
test("manual design includes a real model and must be approved after revision", (t) => {
  const { one, step } = context(t);
  let o = one({ kind: "custom", text: "Please print a device stand" });
  const propose = () =>
    step(o, "maker", "quote", { cfg: o.cfg, design: 20 }, [stl]);
  o = propose();
  assert.equal(o.q.total, 76);
  assert.throws(() => step(o, "maker", "start"));
  o = step(o, "client", "revise", { reason: "change the color" });
  assert.equal(o.q, null);
  o = propose();
  assert.equal(o.files.length, 1);
  o = step(o, "client", "acceptOffer");
  assert.equal(o.status, "accepted");
});
test("issue freezes fulfillment. Operations can reprint or refund", (t) => {
  const { one, step } = context(t);
  let o = one();
  for (const a of ["accept", "start", "finish"]) o = step(o, "maker", a);
  o = step(o, "maker", "issue", { reason: "warping" });
  assert.throws(() => step(o, "maker", "pack"));
  o = step(o, "ops", "reprint");
  assert.equal(o.consumed, false);
  o = step(o, "maker", "start");
  o = step(o, "maker", "issue", { reason: "jam" });
  assert.equal(step(o, "ops", "refund").status, "refunded");
});
test("approval required for newly listed printers. No hidden fallback for unsupported sizes", (t) => {
  const { s, one } = context(t);
  const p = seedPrinters()[0];
  delete p.id;
  const { id, state } = s.write("printer", { role: "maker", printer: p });
  assert.equal(state.printers.at(-1).approved, false);
  s.write("approve", { role: "ops", approved: true, id });
  assert.equal(s.state().printers.at(-1).approved, true);
  assert.throws(() => one({ cfg: { ...initial, scale: 400 } }));
  assert.equal(s.state().orders.length, 0);
});
test("SQLite persists metadata, attachment bytes and conversation on restart", () => {
  const dir = mkdtempSync(join(tmpdir(), "layer-test-")),
    path = join(dir, "test.db");
  let s = createStore(path);
  try {
    const o = s.write("order", base(), [stl]).state.orders[0];
    s.write("action", {
      id: o.id,
      role: "client",
      action: "message",
      message: "שלום",
      revision: o.revision,
    });
    s.close();
    s = createStore(path);
    assert.equal(s.state().orders[0].events.at(-1).title, "שלום");
    assert.deepEqual(Buffer.from(s.file(o.files[0].id).content), stl.buffer);
  } finally {
    s.close();
    rmSync(dir, { recursive: true });
  }
});
test("offline Hebrew template supports dimensions, never invents unsupported objects", async () => {
  const r = await generate("אגרטל בגובה 12 ס״מ עם 19 צלעות בצבע כתום", false);
  assert.equal(r.id, 0);
  assert.equal(r.height, 120);
  assert.equal(r.ribs, 19);
  assert.equal(r.color, "orange");
  assert.equal((await generate("כיסא", false)).id, null);
});
test("explicit width and color synonyms override defaults", async () => {
  const r = await generate("אגרטל סגול בגובה 115 מ״מ וברוחב 8 ס״מ", false);
  assert.equal(r.color, "lilac");
  assert.equal(r.height, 115);
  assert.equal(r.width, 80);
});
