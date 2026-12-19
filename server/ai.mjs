import { colors } from "../src/domain.mjs";
const types = [
  /אגרטל|ואזה|vase/i,
  /טלפון|נייד|מעמד|phone/i,
  /חתול|cat/i,
  /קשר|knot/i,
  /עפרו|עיפרו|ע[ט]ים|כוס|pencil|cup/i,
  /צלוחית|לב(?: |$)|תכשיט|heart|tray/i,
];
const limit = (x, a, b, f) => (Number.isInteger(x) && x >= a && x <= b ? x : f);
export async function generate(text, local = true) {
  const h = text.match(/(?:גובה|height|גבוה)\D{0,6}(\d{1,3})\s*(ס.?מ|cm)?/i);
  const w = text.match(
    /(?:רוחב|קוטר|diameter|width)\D{0,6}(\d{1,3})\s*(ס.?מ|cm)?/i,
  );
  const ribs = text.match(/(\d{1,2})\s*(?:צלעות|חריצים|ribs)/i);
  const j = types.findIndex((r) => r.test(text));
  if (![0, 1, 4, 5].includes(j)) return { id: null, source: "rules" };
  const aliases = [
    [/סגול|לבנדר|purple|lavender/i, "lilac"],
    [/טורקיז|ירוק|turquoise|green/i, "mint"],
    [/תכלת|כחול בהיר/i, "blue"],
  ];
  const known =
    aliases.find(([pattern]) => pattern.test(text))?.[1] ||
    Object.keys(colors).find(
      (key) =>
        text.includes(colors[key][0]) || text.toLowerCase().includes(key),
    );
  let ai = null;
  if (local)
    try {
      const res = await fetch("http://127.0.0.1:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(11000),
        body: JSON.stringify({
          model: "qwen3:0.6b",
          think: false,
          stream: false,
          options: { temperature: 0, num_predict: 100 },
          messages: [
            {
              role: "system",
              content:
                "Design a " +
                ["vase", "phone stand", "", "", "pencil cup", "heart tray"][j] +
                ". Choose color and geometric parameters from user input. גבוה = tall 165mm. נמוך = short 55mm. רחב = wide 104mm. צר = narrow 48mm. Default height 110mm, width 70mm, ribs 18. Convert cm to mm.",
            },
            { role: "user", content: text },
          ],
          format: {
            type: "object",
            properties: {
              color: { type: "string", enum: Object.keys(colors) },
              height: { type: "integer" },
              width: { type: "integer" },
              ribs: { type: "integer" },
            },
            required: ["color", "height", "width", "ribs"],
          },
        }),
      });
      if (res.ok) ai = JSON.parse((await res.json()).message.content);
    } catch {}
  const id = j;
  const a = ai;
  return {
    id,
    source: a ? "local" : "rules",
    color:
      known ||
      (Object.hasOwn(colors, a?.color) ? a.color : Object.keys(colors)[id]),
    height: limit(
      h ? +h[1] * (h[2] ? 10 : 1) : a?.height,
      35,
      195,
      id === 4 ? 85 : 125,
    ),
    width: limit(w ? +w[1] * (w[2] ? 10 : 1) : a?.width, 38, 125, 72),
    ribs: limit(ribs ? +ribs[1] : a?.ribs, 6, 32, 18),
  };
}
