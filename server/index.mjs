import express from "express";
import multer from "multer";
import { mkdirSync } from "node:fs";
import { createStore, check } from "./store.mjs";
import { generate } from "./ai.mjs";
const port = Number(process.env.PORT || 4187);
mkdirSync("data", { recursive: true, mode: 0o700 });
const store = createStore(process.env.LAYER_DB || "data/layer.sqlite");
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  if (
    !["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host) ||
    (req.headers.origin && req.headers.origin !== "http://" + req.headers.host)
  )
    return res.sendStatus(403);
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
  });
  next();
});
app.use(express.static("dist"));
app.use("/api", (_, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/state", (_, res) => res.json(store.state()));
app.get("/api/file/:id", (req, res) => {
  const f = store.file(+req.params.id);
  if (!f) return res.sendStatus(404);
  res.set(
    "Content-Disposition",
    "attachment; filename*=UTF-8''" + encodeURIComponent(f.name),
  );
  res.type("application/octet-stream").send(Buffer.from(f.content));
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 4, fileSize: 12000001, fields: 1, fieldSize: 20000 },
});
app.post("/api/:route", upload.array("files", 4), async (req, res) => {
  const b = JSON.parse(req.body.json);
  check(req.files.reduce((s, f) => s + f.size, 0) <= 24000000);
  if (req.params.route === "generate") {
    check(
      typeof b.text === "string" &&
        b.text.trim().length &&
        b.text.length <= 350,
    );
    return res.json(await generate(b.text));
  }
  res.json(store.write(req.params.route, b, req.files));
});
app.use((err, req, res, next) => {
  const msg =
    err instanceof multer.MulterError
      ? "קובץ גדול מדי או שצורפו יותר מדי קבצים"
      : /[א-ת]/.test(err.message)
        ? err.message
        : "לא ניתן לשמור את הנתונים";
  if (!/[א-ת]/.test(err.message)) console.error(err.message);
  res.status(400).json({ error: msg });
});
app.listen(port, "127.0.0.1", () =>
  console.log("Layer → http://127.0.0.1:" + port),
);
