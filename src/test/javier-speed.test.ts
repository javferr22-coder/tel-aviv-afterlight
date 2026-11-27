import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

it("makes Javier faster than every other character on new lives, old saves and character switches", () => {
  const html = readFileSync("public/game/index.html", "utf8");
  const script = html.match(/<script>\s*\/\/ ==== v16 patch:[\s\S]*?<\/script>/)?.[0];
  if (!script) throw new Error("Missing Javier speed patch");
  const context = {
    window: { jRoll: () => ({ t: 1, spm: 1.1, dm: 1.2, tf: 0.85 }) },
    Z: { js: { t: 1, spm: 1.1, dm: 1.2, tf: 0.85 } },
    P: { n: "Javier Ferreira", spm: 1, dm: 1.2 },
    go: () => {},
    swap: (_index: number) => {},
    hud: () => {}, chars: () => {}, pm: () => {}, ins: () => {},
    msg: "", paused: false, M: { innerHTML: "" },
  };
  runInNewContext(script.replace(/^<script>|<\/script>$/g, ""), context);
  const others = [...html.matchAll(/spm:m\?([\d.]+):rnd\([\d.]+,([\d.]+)\)/g)]
    .flatMap(match => [Number(match[1]), Number(match[2])]);
  expect(others.length).toBeGreaterThan(0);
  const fastestOther = Math.max(...others);
  for (let i = 0; i < 100; i++) {
    expect(context.window.jRoll().spm).toBeGreaterThan(fastestOther);
  }
  context.go();
  expect(context.P.spm).toBeGreaterThan(fastestOther);
  expect(context.P.dm).toBe(1.2);
  context.P.spm = 1;
  context.swap(-1);
  expect(context.P.spm).toBeGreaterThan(fastestOther);
});