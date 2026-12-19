// Bundles src/ (current checkout or a git ref) with esbuild + the Supabase stub, for real-browser tests. No vite / npm install needed.
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import { execSync } from "child_process";
const require = createRequire("/opt/npm-tools/node_modules/"); const esbuild = require("esbuild");
export async function buildBundle({ ref = null, outDir }) {
  fs.mkdirSync(outDir, { recursive: true });
  let srcDir = path.resolve("src");
  if (ref) {
    srcDir = path.join(outDir, "src"); fs.mkdirSync(srcDir, { recursive: true });
    for (const f of execSync(`git ls-tree --name-only ${ref} src/`).toString().trim().split("\n")) fs.writeFileSync(path.join(outDir, f), execSync(`git show ${ref}:${f}`, { maxBuffer: 64e6 }));
  }
  const stub = path.resolve("tests/validation/browser/stubs/supabaseClient.js");
  await esbuild.build({
    entryPoints: [path.join(srcDir, "main.jsx")], bundle: true, outfile: path.join(outDir, "bundle.js"), format: "iife", jsx: "automatic", loader: { ".jsx": "jsx", ".js": "jsx" },
    nodePaths: ["/opt/npm-tools/node_modules"], define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
    plugins: [{ name: "stub-supabase", setup(b) { b.onResolve({ filter: /supabaseClient\.js$/ }, () => ({ path: stub })); } }], logLevel: "error",
  });
  fs.writeFileSync(path.join(outDir, "index.html"), `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>t</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>`);
  return outDir;
}
