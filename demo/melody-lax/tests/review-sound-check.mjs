/* review sound: YouTube review unmutes / shows TAP FOR SOUND; halftime video unlocked on first tap; game music still hushed */
import { chromium } from "playwright-core";
const BASE = "http://localhost:8831";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
let bad = 0; const t = (n, c, x) => { console.log((c ? "ok   " : "FAIL ") + n, c || x === undefined ? "" : JSON.stringify(x)); if (!c) bad++; };
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
// fake YouTube player that starts MUTED, like a phone does
await ctx.addInitScript(() => { window.YT = { Player: function (el, o) { const me = this; let muted = true, st = -1; window.__yt = { calls: [] };
  this.getPlayerState = () => st; this.getCurrentTime = () => 0; this.destroy = () => {}; this.isMuted = () => muted;
  this.unMute = () => { __yt.calls.push("unMute"); if (__yt.allow) muted = false; }; this.setVolume = () => {}; this.playVideo = () => { st = 1; o.events.onStateChange && o.events.onStateChange({ data: 1, target: me }); };
  setTimeout(() => o.events.onReady({ target: me }), 50); } }; });
await ctx.route(/script\.google(usercontent)?\.com/, r => r.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" }));
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 200)));
await p.goto(BASE + "/demo/melody-lax/?season=off"); await p.waitForTimeout(1200);
await p.mouse.click(195, 200); await p.waitForTimeout(300);
t("first tap unlocks the halftime video's sound", await p.evaluate(() => { const v = document.querySelector(".ht video"); return !!v && !v.muted && /^data:audio/.test(v.getAttribute("src")); }));
await p.evaluate(() => Halftime.watchReview()); await p.waitForTimeout(1500);
t("phone blocks unmute -> big TAP FOR SOUND button", await p.evaluate(() => { const s = document.querySelector(".ht-snd"); return s && !s.hidden; }));
await p.evaluate(() => { __yt.allow = true; }); await p.click(".ht-snd"); await p.waitForTimeout(800);
t("tap -> review unmuted, button gone", await p.evaluate(() => __yt.calls.includes("unMute") && document.querySelector(".ht-snd").hidden));
await p.click(".ht-yt .ht-back"); await p.waitForTimeout(300);
// halftime reel plays with sound
await p.evaluate(() => Halftime.show(() => {})); await p.waitForTimeout(2500);
t("halftime clip playing with sound", await p.evaluate(() => { const v = document.querySelector(".ht video"); return !v.paused && !v.muted && /review\/clips/.test(v.currentSrc); }));
t("no page errors", !errs.length, errs);
await b.close(); process.exit(bad ? 1 : 0);
