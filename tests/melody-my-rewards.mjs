/* Melody: My Rewards (Antidote, 2026-12-02). Redeem → the reward waits in My Rewards for 3 days; Use now at the restaurant →
   the one-time live pass for 10 minutes; unused after 3 days → expired. One saved reward at a time, one used per day.
     python3 -m http.server 8799 --directory . &   node tests/melody-my-rewards.mjs */
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://localhost:8799", KEY = "ssai_crm_melody-bar-grill";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
let bad = 0; const t = (n, c, x) => { console.log((c ? "ok   " : "FAIL ") + n, c || x === undefined ? "" : JSON.stringify(x).slice(0, 300)); if (!c) bad++; };
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(([k, m]) => { if (!localStorage.getItem("seeded")) { localStorage.setItem(k, m); localStorage.setItem("seeded", 1); } },
  [KEY, JSON.stringify([{ id: "MLD-48213", name: "Jasmine", phone: "(310) 555-0147", email: "j@example.com", bday: -1, visits: 4, stars: 9000, last: Date.now(), joined: Date.now(), ledger: [] }])]);
await ctx.route(/script\.google(usercontent)?\.com/, r => { let d = {}; try { d = JSON.parse(r.request().postData() || "{}"); } catch (e) {} r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, code: d.code }) }); });   // never write test data to Christian's live backend
await ctx.clock.install();
const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 200)));
await p.goto(BASE + "/demo/melody-lax/?season=off", { waitUntil: "load" }); await p.clock.runFor(2500);
const stars = () => p.evaluate(k => JSON.parse(localStorage.getItem(k))[0].stars, KEY);
const mine = () => p.evaluate(() => [...document.querySelectorAll("#ir-mine .ir-mr")].map(r => ({ cls: r.className, txt: r.textContent.replace(/\s+/g, " ").trim() })));
const go = async sel => { await p.evaluate(s => document.querySelector(s).click(), sel); await p.clock.runFor(400); };

t("My Rewards section shows (empty)", await p.evaluate(() => /Nothing redeemed yet/.test((document.getElementById("ir-mine") || {}).textContent || "")));
t("tier button says Redeem", await p.evaluate(() => document.querySelector('[data-redeem="0"]').textContent === "Redeem"));
await go('[data-redeem="0"]');
t("confirm sheet explains 3 days + 10 minutes", await p.evaluate(() => /3 days/.test(document.querySelector(".ir-sh").textContent) && /10 minutes/.test(document.querySelector(".ir-sh").textContent)));
await go(".ir-sh [data-ir=go]");
let m = await mine();
t("redeemed: points off, saved in My Rewards with Use by + Use now", (await stars()) === 7000 && m.length === 1 && /saved/.test(m[0].cls) && /Use by/.test(m[0].txt) && /\dd \d+h left/.test(m[0].txt) && /Use now/.test(m[0].txt), { s: await stars(), m });
await go('[data-redeem="1"]');
t("only one saved reward at a time", await p.evaluate(() => /is waiting/.test(document.querySelector(".ir-sh").textContent)) && (await stars()) === 7000);
await p.evaluate(() => document.querySelectorAll(".ir-ov").forEach(o => o.remove()));
await p.clock.fastForward(2 * 864e5); await p.clock.runFor(5500);   // two days later, at the restaurant
await go("#ir-mine .ir-use");
t("Use now asks first (only at Melody, 10 minutes)", await p.evaluate(() => /10 minutes/.test(document.querySelector(".ir-sh").textContent) && /Not yet/.test(document.querySelector(".ir-sh").textContent)));
await go(".ir-sh [data-ir=go]");
const pass = await p.evaluate(() => { const e = document.querySelector(".ir-pass"); return e && { cd: e.querySelector("[data-ir=cd]").textContent, code: e.querySelector(".ir-code").textContent }; });
t("live pass opens with a 10:00 countdown and a code", pass && /^(10:00|9:5\d)$/.test(pass.cd) && /^MEL-/.test(pass.code), pass);
t("points not taken twice", (await stars()) === 7000);
await p.clock.fastForward(4 * 60000); await p.clock.runFor(5500); await go(".ir-pass .ir-hide");
m = await mine(); t("My Rewards shows it live with time left + Show pass", /live/.test(m[0].cls) && /left/.test(m[0].txt) && /Show pass/.test(m[0].txt), m);
await p.clock.fastForward(7 * 60000); await p.clock.runFor(5500);
m = await mine(); t("after 10 minutes it's Used", /used/.test(m[0].cls) && /Used/.test(m[0].txt), m);
await go('[data-redeem="0"]'); await go(".ir-sh [data-ir=go]");
await go("#ir-mine .ir-use");
t("2nd reward the same day: come back tomorrow, it stays saved", await p.evaluate(() => /Come back tomorrow/.test(document.querySelector(".ir-sh").textContent) && /stays in My Rewards/.test(document.querySelector(".ir-sh").textContent)));
await p.evaluate(() => document.querySelectorAll(".ir-ov").forEach(o => o.remove()));
await p.clock.fastForward(3 * 864e5 + 60000); await p.clock.runFor(5500);
m = await mine(); t("not used in 3 days: Expired, no Use button", /expired/.test(m[0].cls) && /Expired/.test(m[0].txt) && !/Use now/.test(m[0].txt) && (await stars()) === 5000, { m, s: await stars() });
await p.screenshot({ path: process.env.OUT || "/tmp/my-rewards.png", clip: await p.evaluate(() => { const r = document.getElementById("ir-mine").getBoundingClientRect(); return { x: 0, y: r.top + scrollY - 10, width: 390, height: r.height + 20 }; }), fullPage: true });
t("no page errors", !errs.length, errs);
await b.close(); process.exit(bad ? 1 : 0);
