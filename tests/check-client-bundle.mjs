import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const assetsDirectory = join(process.cwd(), "frontend", "dist", "assets");
const assets = await readdir(assetsDirectory);
const bundles = assets.filter((name) => name.endsWith(".js"));

if (bundles.length === 0) {
  throw new Error("No frontend JavaScript bundle was produced.");
}

for (const name of bundles) {
  const content = await readFile(join(assetsDirectory, name), "utf8");
  if (/GEMINI_API_KEY|process\.env\.API_KEY|AIza[0-9A-Za-z_-]{20,}/.test(content)) {
    throw new Error("A credential-like value or server key reference was found in the frontend bundle.");
  }
}

console.info("Frontend bundle contains no Gemini API key references.");
