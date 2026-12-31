// TPZ mechanical split v0.1.2 — cut index.html script at section boundaries, zero logic change.
import { mkdirSync, readFileSync, writeFileSync } from "fs";
const lines = readFileSync("index.html", "utf8").split("\n");
// 1-indexed inclusive ranges inside the main <script> (content lines 451..4817)
const parts: [string, number, number][] = [
  ["00-version.js", 451, 452],
  ["01-audio.js", 453, 511],
  ["02-data.js", 512, 962],
  ["03-state.js", 963, 1057],
  ["04-engine.js", 1058, 1317],
  ["05-charcreate.js", 1318, 1570],
  ["06-expedition.js", 1571, 2803],
  ["07-pixel.js", 2804, 3097],
  ["08-enclave.js", 3098, 3946],
  ["09-plan.js", 3947, 4098],
  ["10-night.js", 4099, 4806],
  ["11-init.js", 4807, 4817],
];
mkdirSync("js", { recursive: true });
let concat: string[] = [];
for (const [name, a, b] of parts) {
  let body = lines.slice(a - 1, b);
  if (name === "00-version.js") body = body.map((l) => l.replace("'0.1.1'", "'0.1.2'"));
  writeFileSync(`js/${name}`, body.join("\n") + "\n");
  concat = concat.concat(body);
  console.log(name, b - a + 1, "lines");
}
// verify: concat vs original script content, only version string may differ
const orig = lines.slice(450, 4817).map((l) => l.replace("'0.1.1'", "'0.1.2'"));
console.log("concat lines", concat.length, "orig lines", orig.length);
let diffs = 0;
for (let i = 0; i < Math.max(concat.length, orig.length); i++)
  if (concat[i] !== orig[i]) { diffs++; if (diffs <= 5) console.log("DIFF at", i + 451, JSON.stringify(concat[i]), "vs", JSON.stringify(orig[i])); }
console.log("diff lines:", diffs);
if (diffs) process.exit(1);
// rebuild index.html: head part (1..449) + script tags + closing
const head = lines.slice(0, 449).map((l) => l.replace("v0.1.1", "v0.1.2"));
const tags = parts.map(([n]) => `  <script src="js/${n}?v=0.1.2"></script>`);
writeFileSync("index.html", [...head, ...tags, "</body>", "</html>", ""].join("\n"));
console.log("index.html rebuilt");
