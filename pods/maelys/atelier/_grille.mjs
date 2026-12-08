import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync, readdirSync } from "node:fs";
const [out, ...ids] = process.argv.slice(2);
const w = 270, h = 337, cols = 5, rows = Math.ceil(ids.length / cols);
const c = createCanvas(cols * w, rows * h); const x = c.getContext("2d");
x.fillStyle = "#888"; x.fillRect(0,0,c.width,c.height);
for (const [i, id] of ids.entries()) {
  const f = readdirSync("donnees/cache").filter(f=>f.startsWith(`tt_${id}_`)).sort((a,b)=>parseInt(a.split("_")[2])-parseInt(b.split("_")[2]));
  if (!f.length) continue;
  const pick = f[Math.min(2, f.length - 1)];
  x.drawImage(await loadImage("donnees/cache/" + pick), (i % cols) * w, Math.floor(i / cols) * h, w - 4, h - 4);
  x.fillStyle = "#f00"; x.font = "28px sans-serif"; x.fillText(String(i + 1), (i % cols) * w + 6, Math.floor(i / cols) * h + 30);
}
writeFileSync(out, c.toBuffer("image/jpeg", 80));
