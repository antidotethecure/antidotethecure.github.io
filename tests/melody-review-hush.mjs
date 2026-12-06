/* Melody: game music goes quiet while the food review plays (Antidote, 2026-12-05: "it still has the game sound in the
   background"). The game's music is a new Audio() that is never on the page, so the old hush missed it.
     python3 -m http.server 8811 --directory . &   node tests/melody-review-hush.mjs */
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://localhost:8811";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
let bad = 0; const t = (n, c, x) => { console.log((c ? "ok   " : "FAIL ") + n, c || x === undefined ? "" : JSON.stringify(x)); if (!c) bad++; };
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => { window.YT = { Player: function () { this.getPlayerState = () => 1; this.getCurrentTime = () => 0; this.destroy = () => {}; this.playVideo = () => {}; } }; });
await ctx.route(/script\.google(usercontent)?\.com/, r => r.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" }));   // never touch Christian's live backend
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 200)));
await p.goto(BASE + "/demo/melody-lax/?season=off", { waitUntil: "load" }); await p.waitForTimeout(1500);
// stand-in game music: an off-page Audio playing a looping 1 s tone, like songswitch.js
await p.evaluate(async () => {
  const sr = 8000, n = sr, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf), w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.sin(i / 8) * 3000, true);
  const a = new Audio(URL.createObjectURL(new Blob([buf], { type: "audio/wav" }))); a.loop = true; window.__music = a; await a.play();
});
t("game music playing before", await p.evaluate(() => !__music.paused));
await p.evaluate(() => Halftime.watchReview()); await p.waitForTimeout(400);
t("review open: game music paused", await p.evaluate(() => !!document.querySelector(".ht-yt") && __music.paused));
await p.evaluate(() => __music.play()); await p.waitForTimeout(300);
t("game can't restart its music while the review plays", await p.evaluate(() => __music.paused));
await p.click(".ht-yt .ht-back"); await p.waitForTimeout(400);
t("review closed: game music back", await p.evaluate(() => !__music.paused));
// halftime preview path
await p.evaluate(() => Halftime.show(() => {})); await p.waitForTimeout(400);
t("halftime preview: game music paused", await p.evaluate(() => __music.paused));
t("no page errors", !errs.length, errs);
await b.close(); process.exit(bad ? 1 : 0);
