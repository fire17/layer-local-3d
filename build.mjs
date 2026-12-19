import { build } from "esbuild";
import { cpSync, mkdirSync } from "node:fs";
const pages = process.argv.includes("--pages");
const outdir = pages ? "pages" : "dist";
mkdirSync(outdir, { recursive: true });
cpSync("public", outdir, { recursive: true });
if (pages)
  cpSync(
    "node_modules/sql.js/dist/sql-wasm-browser.wasm",
    outdir + "/sql-wasm-browser.wasm",
  );
await build({
  entryPoints: ["src/App.jsx"],
  bundle: true,
  splitting: true,
  format: "esm",
  outdir,
  minify: true,
  loader: { ".webp": "file", ".woff2": "file" },
  alias: pages ? { "node:sqlite": "./src/browser-sql.js" } : {},
  define: {
    "process.env.NODE_ENV": '"production"',
    PUBLIC_DEMO: JSON.stringify(pages),
  },
});
