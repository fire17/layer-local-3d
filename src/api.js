import { seedPrinters } from "./domain.mjs";
export const mock = {
  orders: [],
  printers: seedPrinters(),
  favorites: [],
  area: 0,
};
export async function request(path, data, files = []) {
  if (PUBLIC_DEMO)
    return (await import("./browser-api.js")).request(path, data, files);
  if (path === "file") {
    const r = await fetch("/api/file/" + data.id);
    if (!r.ok) throw Error("הקובץ לא נמצא");
    return new Uint8Array(await r.arrayBuffer());
  }
  const form = new FormData();
  if (data) {
    form.set("json", JSON.stringify(data));
    files.forEach((f) => form.append("files", f));
  }
  const res = await fetch(
    "/api/" + path,
    data ? { method: "POST", body: form } : {},
  );
  const body = await res.json();
  if (!res.ok) throw Error(body.error || "הפעולה נכשלה, נסו שוב");
  return body;
}
