import { createCanvas } from "@napi-rs/canvas";
import { FAMILLES } from "./polices.ts";
const c = createCanvas(10, 10).getContext("2d");
for (const [n, t, a, b, f] of JSON.parse(process.argv[2]) as [string, string, number, number, string][]) {
  const m = (s: number) => { c.font = `${s}px "${(FAMILLES as any)[f]}"`; const r = c.measureText(t); return { w: r.actualBoundingBoxLeft + r.actualBoundingBoxRight, l: -r.actualBoundingBoxLeft }; };
  let s = 100 * (b - a + 1) / m(100).w; s = s * ((b - a + 1) / m(s).w);
  console.log(n, "taille", s.toFixed(1), "x", (a - m(s).l).toFixed(1));
}
