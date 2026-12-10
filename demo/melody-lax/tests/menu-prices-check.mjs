/* Every Melody app price must match Melody's Toast in-house menus (2026-12-09 export).
   node demo/melody-lax/tests/menu-prices-check.mjs <path to melody-in-house-menu-prices.csv> */
import fs from "fs"; import { createRequire } from "module";
globalThis.window = {}; createRequire(import.meta.url)("../menu-data.js");
const M = window.SSAI_MENU["melody-bar-grill"];
const rows = fs.readFileSync(process.argv[2], "utf8").replace(/^﻿/, "").trim().split(/\r?\n/).slice(1)
  .map(l => { const c = []; l.replace(/("([^"]*)"|[^,]*)(,|$)/g, (m, a, q) => { c.push(q ?? a); return ""; }); return c; });
const price = {}; for (const [menu, , item, p, sz] of rows) { if (!["Main Menu", "Taco Tuesday", "Bar"].includes(menu)) continue;
  const k = item.toLowerCase(); (price[k] = price[k] || new Set()).add(p ? +p : sz);
  if (sz) for (const part of sz.split("; ")) { const [n, v] = part.split(": "); (price[k + " (" + n.toLowerCase() + ")"] = price[k + " (" + n.toLowerCase() + ")"] || new Set()).add(+v); } }
// app name → Toast name, where they differ
const ALIAS = { "house mac": "house mac (bowl)", "lemon pepper wings": null, "bbq rib grilled cheese bites": "barbecue grilled cheese bites", "jalapeno calamari": "jalapeño calamari",
  "lobster mac & cheese": "lobster mac", "melody burger mac & cheese": "melody burger mac", "bacon, cheddar & jalapeno mac & cheese": "bacon, cheddar & jalapeño mac",
  "chicken parmesan mac & cheese": "chicken parmesan mac", "parmesan & mushroom mac & cheese": "parmesan & mushroom mac", "dockside fish taco": "fish taco", "steak taco": "steakk taco",
  "mango margarita": "fruit margarita", "house margarita": "margarita", "moscow mule": "mule", "long island": "long island iced tea (reg)", "well shot": "well tequila", "modelo draft": "modelo draft (glass)",
  "mini cheeseburger": "k-mini cheeseburger", "chicken strips": "k-chicken strips", "grilled cheese": "k-grilled cheese", "mac & cheese": "k-mac & cheese", "mini fried chicken sandwhich": "k-mini fried chicken sandwhich",
  "melody fries": null, "gilroy garlic fries": null };   // null = not checked (not on Toast, or price still being confirmed)
const soup = n => n.replace(/ soup \((bowl|cup)\)$/, " soup ($1)");
let bad = 0, n = 0;
for (const it of [...M.food.flatMap(c => c.items), ...M.drinks]) {
  let k = it[0].toLowerCase(); if (k in ALIAS) { if (ALIAS[k] === null) continue; k = ALIAS[k]; } k = soup(k);
  const ok = price[k]; n++;
  if (!ok || ![...ok].includes(it[1])) { bad++; console.log("FAIL", it[0], it[1], ok ? [...ok] : "not on Toast"); }
}
console.log(bad ? bad + " wrong of " + n : "all " + n + " app prices match Toast"); process.exit(bad ? 1 : 0);
