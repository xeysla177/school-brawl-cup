import { cp, mkdir, rm, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const OUT = "dist";
const STATIC_DIRS = ["css", "js"];
const STATIC_FILES = [
  "index.html",
  "teams.html",
  "register.html",
  "tournament.html",
  "admin.html",
  "_headers",
  "_routes.json"
];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const dir of STATIC_DIRS) {
  if (existsSync(dir)) await cp(dir, `${OUT}/${dir}`, { recursive: true });
}

for (const file of STATIC_FILES) {
  if (existsSync(file)) await copyFile(file, `${OUT}/${file}`);
}

console.log(`Cloudflare Pages build prepared in ${OUT}/`);
