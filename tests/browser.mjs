// Requires Google Chrome. Only the locally served public build is exercised.
import { chromium } from "playwright-core";
import express from "express";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "layer-e2e-"));
const app = express();
app.use("/demo", express.static("pages"));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/demo/";
let b;
try {
  b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  const errors = [];
  async function page(width) {
    const p = await b.newPage({
      viewport: { width, height: 880 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.method() !== "GET") errors.push("Unexpected request " + r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url() + " " + r.status());
    });
    await p.goto(url, { waitUntil: "networkidle" });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    return p;
  }
  let p = await page(1366);
  const click = (t) => p.getByText(t, { exact: true }).last().click();
  const btn = (t) =>
    p.getByRole("button", { name: t, exact: true }).last().click();
  const seen = (t) =>
    p.getByText(t, { exact: false }).last().waitFor({ state: "visible" });
  const role = async (name) => {
    await p.locator(".profile").click();
    await p.locator("dialog b").getByText(name, { exact: true }).click();
  };
  const confirm = () => p.locator("dialog .primary").click();
  const address = async () => {
    await p.getByPlaceholder("לדוגמה, רחוב הדוגמה 12").fill("רחוב בדיקה 12");
    await p.locator("input[type=checkbox]").check();
  };
  const continueAs = async (name) => {
    await seen("המשך בתור " + name);
    await role(name);
  };
  await click("העלאת קובץ STL");
  await click("רק רוצים להתנסות?");
  await seen("המשך להזמנה");
  await btn("כחול");
  await btn("הוספה");
  const download = p.waitForEvent("download");
  await btn("הורדת STL במידה שנבחרה");
  await (await download).saveAs(join(dir, "model.stl"));
  await confirm();
  await address();
  await confirm();
  await seen("ממתינה למדפיס");
  console.log("created");
  await p.locator("form input").fill("אפשר לעדכן כשמוכן?");
  await btn("שליחה");
  await seen("אפשר לעדכן כשמוכן?");
  await continueAs("מדפיס");
  await click("תצוגה תלת־ממדית");
  await p.locator("dialog canvas").waitFor();
  await p.keyboard.press("Escape");
  await click("קבלת העבודה");
  await click("התחלת הדפסה");
  await click("ההדפסה הסתיימה");
  await click("הדגם נבדק ונארז");
  await confirm();
  await continueAs("שליח");
  await click("אישור איסוף");
  await click("אישור מסירה");
  await confirm();
  await continueAs("לקוח");
  await btn("5 כוכבים");
  await seen("הדירוג שלך");
  console.log("full job delivered");
  await btn("חזרה לחנות");
  await click("בקשה אישית");
  await p.locator("textarea").fill("עיצוב של כלי לעפרונות");
  await p.locator("input[type=file]").setInputFiles("public/art/route0.webp");
  await address();
  await confirm();
  await continueAs("מדפיס");
  await click("הכנת הצעה");
  await p.locator("input[type=file]").setInputFiles(join(dir, "model.stl"));
  await confirm();
  await continueAs("לקוח");
  await click("בקשת שינוי");
  await p.locator("textarea").fill("נא לעדכן את הצבע לכתום");
  await confirm();
  await continueAs("מדפיס");
  await click("הכנת הצעה");
  await btn("כתום");
  await p.locator("input[type=file]").setInputFiles(join(dir, "model.stl"));
  await confirm();
  await continueAs("לקוח");
  await click("אישור ההצעה");
  await confirm();
  await seen("ממתינה להדפסה");
  console.log("custom quote revised + approved");
  await btn("חזרה לחנות");
  await click("יצירה עם AI");
  await click("אגרטל ספירלה");
  await confirm();
  await seen("המשך להזמנה");
  console.log("AI", await p.locator(".config small").allTextContents());
  await p.keyboard.press("Escape");
  await click("יצירה עם AI");
  await p.locator("input[type=file]").setInputFiles("public/art/route0.webp");
  await p.waitForTimeout(100);
  await confirm();
  await seen("תבליט אישי");
  console.log("photo to relief");
  await p.keyboard.press("Escape");
  await click("העלאת קובץ STL");
  await p.locator("input[type=file]").setInputFiles(join(dir, "model.stl"));
  await seen("המשך להזמנה");
  console.log("STL reloaded");

  await p.reload({ waitUntil: "networkidle" });
  await p.locator(".orders").click();
  assert.equal(await p.locator(".orderline").count(), 2);
  await p.close();
  p = await page(390);
  await p.locator(".orders").click();
  await seen("עוד אין הזמנות");
  await btn("חזרה לחנות");
  await p.locator(".heart").first().click();
  await p.locator(".heart[aria-pressed=true]").waitFor();
  await p.reload({ waitUntil: "networkidle" });
  await p.locator(".favefilter").click();
  assert.equal(await p.locator("article").count(), 1);
  await p.locator(".favefilter").click();
  await p.locator(".search input").fill("מעמד");
  assert.equal(await p.locator("article").count(), 2);
  await p.locator(".search input").fill("");
  console.log("search favorites ok");
  await click("יצירה עם AI");
  const webm = await p.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 120;
    canvas.height = 120;
    const ctx = canvas.getContext("2d");
    const recorder = new MediaRecorder(canvas.captureStream(10), {
      mimeType: "video/webm",
    });
    const data = [];
    recorder.ondataavailable = (e) => data.push(e.data);
    const done = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.start();
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? "#4ddcb0" : "#000000";
      ctx.fillRect(0, 0, 120, 120);
      await new Promise((r) => setTimeout(r, 90));
    }
    recorder.stop();
    await done;
    return Array.from(new Uint8Array(await new Blob(data).arrayBuffer()));
  });
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "demo.webm",
      mimeType: "video/webm",
      buffer: Buffer.from(webm),
    });
  await p.locator("video").evaluate((v) => {
    v.currentTime = 0.25;
  });
  await p.waitForFunction(
    () => document.querySelector("video")?.readyState >= 2,
  );
  await confirm();
  await seen("תבליט אישי");
  console.log("video relief ok");
  await p.keyboard.press("Escape");
  await click("הצטרפות כמדפיסים");
  await p.locator("dialog input").first().fill("בדיקת מדפיס");
  await p.locator("dialog input").nth(1).fill("Model B");
  await confirm();
  await seen("ממתינה לאישור");
  await role("תפעול");
  await click("מדפסות");
  await click("אישור מדפסת");
  await p
    .getByText("אישור מדפסת", { exact: true })
    .waitFor({ state: "hidden" });
  await role("מדפיס");
  await seen("זמינה · השהיה");
  await click("זמינה · השהיה");
  await seen("מושהית · הפעלה");
  console.log("onboarding approval availability ok");
  await p.goto(url + "guide.html", { waitUntil: "networkidle" });
  assert.match(await p.locator("#margin").innerText(), /3.95/);
  await p.locator("#inputs input").first().fill("10");
  await seen("אין נקודת איזון");
  assert.deepEqual(errors, []);
  console.log(
    "Persistence, browser isolation, cost simulator and viewport checks passed.",
  );
} finally {
  await b?.close();
  server.close();
  rmSync(dir, { recursive: true });
}
