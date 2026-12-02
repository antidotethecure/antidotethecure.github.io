/* Melody: +100 for watching at least 1 minute of Antidote's food review in the app (Antidote, 2026-12-02).
   A stand-in YouTube player reports the playing time; the page clock is fast-forwarded. Checks:
   the halftime says EARN 100 POINTS, the end panel's watch button opens the in-app player, skipping ahead doesn't count,
   60 s of playing pays +100 once, a guest's bonus waits for them to join, and earnable points glow.
     python3 -m http.server 8799 --directory . &   node tests/melody-watch-points.mjs */
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://localhost:8799", KEY = "ssai_crm_melody-bar-grill";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
let bad = 0; const t = (n, c, x) => { console.log((c ? "ok   " : "FAIL ") + n, c || x === undefined ? "" : JSON.stringify(x).slice(0, 240)); if (!c) bad++; };
const FAKE_YT = () => {   // mode "play": +0.5 s per poll · "seek": jumps 30 s per poll · "pause": paused
  window.__yt = "play";
  window.YT = { Player: function () { let c = 0; this.getPlayerState = () => (window.__yt === "pause" ? 2 : 1);
    this.getCurrentTime = () => (c += window.__yt === "seek" ? 30 : window.__yt === "play" ? 0.5 : 0); this.destroy = () => {}; this.playVideo = () => {}; } };
};
async function open(member) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(FAKE_YT);
  if (member) await ctx.addInitScript(([k, m]) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem(k, m); sessionStorage.setItem("seeded", 1); } }, [KEY, JSON.stringify([{ id: "MLD-48213", name: "Jasmine", phone: "(310) 555-0147", email: "j@example.com", bday: -1, visits: 4, stars: 640, last: Date.now(), joined: Date.now(), ledger: [] }])]);
  await ctx.route(/script\.google(usercontent)?\.com/, r => { let d = {}; try { d = JSON.parse(r.request().postData() || "{}"); } catch (e) {} r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, code: d.code }) }); });   // never write test data to Christian's live backend
await ctx.clock.install();
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 200)));
  await p.goto(BASE + "/demo/melody-lax/?season=off", { waitUntil: "load" }); await p.clock.runFor(2500);
  return { p, errs, ctx };
}
const pts = p => p.evaluate(k => { const m = JSON.parse(localStorage.getItem(k) || "[]")[0]; return m ? { stars: m.stars, once: !!(m.once && m.once.review_watch) } : null; }, KEY);

/* ---- member at halftime ---- */
{
  const { p, errs } = await open(true);
  t("config: watch +100 after 60 s", await p.evaluate(() => window.SSAI_WATCH && SSAI_WATCH.pts === 100 && SSAI_WATCH.secs === 60));
  t("skipping ahead is not counted", await p.evaluate(() => Halftime._count(1, 10, 40, true) === 0 && Halftime._count(1, 10, 10.5, true) === .5 && Halftime._count(2, 10, 10.5, true) === 0 && Halftime._count(1, 10, 10.5, false) === 0));
  await p.evaluate(() => Halftime.show(() => { window.__resumed = 1; })); await p.clock.runFor(800);
  const earn = await p.evaluate(() => { const e = document.querySelector(".ht-earn"); return e && !e.hidden ? e.textContent : ""; });
  t("halftime says EARN 100 POINTS · WATCH THE FOOD REVIEW", /EARN 100 POINTS/.test(earn) && /FOOD REVIEW/.test(earn), earn);
  await p.clock.runFor(3500); await p.click(".ht-skip");
  const end = await p.evaluate(() => ({ b: document.querySelector(".ht-end b").textContent, w: document.querySelector(".ht-end .ht-watch").textContent, ep: document.querySelector(".ht-ep").hidden ? "" : document.querySelector(".ht-ep").textContent, earnHidden: document.querySelector(".ht-earn").hidden }));
  t("end panel: Earn +100 points + watch button with +100 + 1-minute rule", /\+100/.test(end.b) && /\+100/.test(end.w) && /1 minute/.test(end.ep) && end.earnHidden, end);
  await p.click(".ht-end .ht-watch"); await p.clock.runFor(300);
  t("in-app player opens (no new tab)", await p.evaluate(() => !!document.querySelector(".ht-yt")));
  await p.evaluate(() => { window.__yt = "seek"; }); await p.clock.runFor(5000);
  const s1 = await pts(p); t("jumping ahead earns nothing", s1.stars === 640 && !s1.once, s1);
  await p.evaluate(() => { window.__yt = "play"; }); await p.clock.runFor(40000);
  const s2 = await pts(p); t("40 s of watching: not yet", s2.stars === 640, s2);
  await p.clock.runFor(22000);
  const s3 = await pts(p), msg = await p.evaluate(() => document.querySelector(".ht-yts").textContent);
  t("60 s of watching pays +100", s3.stars === 740 && s3.once && /\+100 points unlocked/.test(msg), { s3, msg });
  await p.clock.runFor(60000); t("paid once only", (await pts(p)).stars === 740);
  await p.click(".ht-yt .ht-back"); await p.clock.runFor(300);
  t("Back to the game closes the player and resumes the game", await p.evaluate(() => !document.querySelector(".ht-yt") && !Halftime.active && window.__resumed === 1));
  await p.evaluate(() => SSAI_EARN_MENU()); await p.clock.runFor(400);
  t("How to earn shows the watch row as earned", await p.evaluate(() => [...document.querySelectorAll(".crm-er.done")].some(e => /food review/.test(e.textContent))));
  t("no page errors (member)", !errs.length, errs);
}
/* ---- guest from the How to earn list; glow ---- */
{
  const { p, errs } = await open(false);
  await p.evaluate(() => SSAI_EARN_MENU()); await p.clock.runFor(400);
  const g = await p.evaluate(() => { const r = [...document.querySelectorAll(".crm-er")].find(e => /food review/.test(e.textContent)), pp = r && r.querySelector(".pp");
    return { row: !!r, pts: pp && pp.textContent, anim: pp && getComputedStyle(pp).animationName, btn: !!(r && r.querySelector('[data-e="watch"]')) }; });
  t("How to earn: watch row +100, glowing, with Watch now", g.row && g.pts === "+100" && g.anim === "ptglow" && g.btn, g);
  await p.click('[data-e="watch"]'); await p.clock.runFor(61000);
  const gj = await p.evaluate(k => ({ held: localStorage.getItem(k + "_watch"), join: !!document.querySelector(".ht-yts button") }), KEY);
  t("guest: unlocked, held on the phone, Join button shown", gj.held === "1" && gj.join, gj);
  await p.click(".ht-yt .ht-back"); await p.clock.runFor(300);
  t("standalone player closes cleanly", await p.evaluate(() => !document.querySelector(".ht-yt") && !document.querySelector(".ht.on")));
  t("no page errors (guest)", !errs.length, errs);
}
await b.close(); process.exit(bad ? 1 : 0);
