/* Venue Versus: who's online + 1-on-1 challenges (Antidote, 2026-12-02). Two phones against a LOCAL lobby
   (hf-sites app/scripts/versus-local-http.ts on :8788, HTTP polling path). Checks: the card says "N players online" with faces,
   the lobby lists the other person, tap → pick a game → they get an Accept / No thanks banner on any screen, No thanks clears it,
   Accept starts the same Sky Duel for both.
     python3 -m http.server 8801 --directory . &   node tests/versus-online.mjs */
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://localhost:8801", API = process.env.VVAPI || "http://127.0.0.1:8788", OUT = process.env.OUT || "/tmp";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
let bad = 0; const t = (n, c, x) => { console.log((c ? "ok   " : "FAIL ") + n, c || x === undefined ? "" : JSON.stringify(x).slice(0, 300)); if (!c) bad++; };
async function phone(name) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(n => { try { localStorage.setItem("vv-nick", JSON.stringify(n)); } catch (e) {} }, name);
  await ctx.route(/script\.google(usercontent)?\.com/, r => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 200)));
  await p.goto(BASE + "/demo/melody-lax/?season=off&vvapi=" + encodeURIComponent(API), { waitUntil: "load" });
  await p.evaluate(() => document.querySelectorAll(".crm-gate").forEach(e => e.remove()));
  return { p, errs };
}
const A = await phone("Anthony"), B = await phone("Monesha");
const ppl = p => p.evaluate(() => (Versus.state() && Versus.state().people || []).map(x => x.n + (x.me ? "*" : "")));
await A.p.waitForFunction(() => Versus.state() && (Versus.state().people || []).length === 2, null, { timeout: 30000 }).catch(() => {});
await B.p.waitForFunction(() => Versus.state() && (Versus.state().people || []).length === 2, null, { timeout: 30000 }).catch(() => {});
t("both phones are online without opening the lobby", (await ppl(A.p)).join() === "Anthony*,Monesha" && (await ppl(B.p)).join() === "Monesha*,Anthony", { a: await ppl(A.p), b: await ppl(B.p) });
await A.p.waitForTimeout(1200);
const card = await A.p.evaluate(() => { const c = document.querySelector("#vv-cardrow"); return { txt: c.textContent, faces: c.querySelectorAll(".vv-av").length }; });
t("card: '2 players online' with Monesha's face", /2 players online/.test(card.txt) && card.faces === 1, card);
await A.p.evaluate(() => document.getElementById("versus").scrollIntoView({ block: "center" }));
await A.p.screenshot({ path: OUT + "/vv-card.png" });

await A.p.click("#vv-cardrow [data-open]"); await A.p.waitForTimeout(500);
const strip = await A.p.evaluate(() => [...document.querySelectorAll("#vv-ov .vv-p")].map(e => e.textContent));
t("lobby top: online strip with you + Monesha", strip.length === 2 && /you/.test(strip[0]) && /Monesha/.test(strip[1]), strip);
await A.p.click('#vv-ov .vv-p[data-n="Monesha"]'); await A.p.waitForTimeout(200);
t("tap Monesha → choose Sky Duel or Menu Dash", await A.p.evaluate(() => /Challenge Monesha to/.test(document.querySelector(".vv-ask").textContent) && document.querySelectorAll('.vv-ask [data-a="inv"]').length === 2));
await A.p.screenshot({ path: OUT + "/vv-lobby.png" });

// No thanks
await A.p.click('.vv-ask [data-g="duel"]');
await B.p.waitForSelector("#vv-inv.on", { timeout: 8000 }).catch(() => {});
const ban = await B.p.evaluate(() => { const e = document.querySelector("#vv-inv.on"); return e ? e.textContent : ""; });
t("Monesha gets the banner on the menu page: Anthony wants a Sky Duel", /Anthony/.test(ban) && /Sky Duel/.test(ban) && /Accept/.test(ban), ban);
await B.p.screenshot({ path: OUT + "/vv-invite.png" });
await A.p.waitForTimeout(3000);
t("Anthony sees 'Waiting for Monesha' + Cancel", await A.p.evaluate(() => /Waiting for/.test(document.querySelector("#vv-ov .vv-on").textContent)));
await B.p.click('#vv-inv [data-yes="0"]'); await A.p.waitForTimeout(3500);
t("No thanks: banner gone, Anthony's waiting line gone", !(await B.p.$("#vv-inv.on")) && await A.p.evaluate(() => !/Waiting for/.test(document.querySelector("#vv-ov .vv-on").textContent)));

// Accept
await A.p.waitForTimeout(1500);
await A.p.click('#vv-ov .vv-p[data-n="Monesha"]'); await A.p.click('.vv-ask [data-g="duel"]');
await B.p.waitForSelector("#vv-inv.on", { timeout: 8000 });
await B.p.click('#vv-inv [data-yes="1"]');
await A.p.waitForFunction(() => Versus.state() && Versus.state().match, null, { timeout: 10000 }).catch(() => {});
await B.p.waitForFunction(() => Versus.state() && Versus.state().match, null, { timeout: 10000 }).catch(() => {});
const ma = await A.p.evaluate(() => Versus.state().match), mb = await B.p.evaluate(() => Versus.state().match);
t("Accept: both are in the same Sky Duel", ma && mb && ma.id === mb.id && ma.game === "duel", { ma, mb });
await A.p.waitForTimeout(1500);
t("Anthony's lobby closed for the duel", await A.p.evaluate(() => !document.querySelector("#vv-ov.on")));
t("no page errors", !A.errs.length && !B.errs.length, [A.errs, B.errs]);
await b.close(); process.exit(bad ? 1 : 0);
