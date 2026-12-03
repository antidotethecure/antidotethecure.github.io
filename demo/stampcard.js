/* VISIT STAMP CARD (Antidote, 2026-11-29). Settings: window.SSAI_REWARDS.stamps.
   One stamp per visit where the member spends at least minSpend (before tip), at most one a day. A stamp only COUNTS once
   staff confirm that visit: the receipt claim ("Add my visit", demo/interim.js) is approved against Toast's sales report
   (Approve in the review log, which posts interim_review to the server). Until then it shows as "waiting for Melody".
   `need` confirmed stamps unlock the reward (50% off the next order), used through the same one-time live pass as other
   rewards (SSAI_INTERIM.specialPass, kind "stamps"), so it counts as that visit's one reward and the server taps Toast.
   SERVER (Code.gs) must: answer GET ?stamps=1&slug=&member=&dev= with {ok, confirmed, pending, used} counted from approved
   claims >= minSpend (one per member per LA day), refuse a "stamps" pass unless confirmed - used >= need, and add `need`
   to used when it issues one. Until the server answers, this phone counts its own approved claims. */
(function () {
  var R = window.SSAI_REWARDS || {}, S = R.stamps, CRM = window.SSAI_CRM, IR = window.SSAI_INTERIM;
  if (!S || !S.on || !CRM || !IR) return;
  var NEED = S.need || 10, MIN = S.minSpend || 20, e = CRM.esc, API = (R.interim || {}).api || "", srv = null, srvFor = "";
  function day(t) { return new Date(t || Date.now()).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }); }
  function local(m) {
    var seen = {}, conf = 0, pend = 0, used = 0, d = IR.data();
    d.claims.filter(function (c) { return c.member === m.id && (+c.credited || +c.total || 0) >= MIN && c.status !== "void" && c.status !== "flagged"; })
      .sort(function (a, b) { return a.ts - b.ts; }).forEach(function (c) { var k = day(c.ts); if (seen[k]) return; seen[k] = 1; if (c.status === "approved") conf++; else pend++; });
    d.redeems.forEach(function (r) { if (r.member === m.id && r.kind === "stamps" && r.status !== "void") used += NEED; });
    return { confirmed: conf, pending: pend, used: used };
  }
  function counts(m) { var l = local(m); if (srv && srvFor === m.id) return { confirmed: Math.max(+srv.confirmed || 0, 0), pending: +srv.pending || 0, used: Math.max(+srv.used || 0, l.used) }; return l; }
  function pull(m) {
    if (!API || !m) return; srvFor = m.id;
    fetch(API + (API.indexOf("?") < 0 ? "?" : "&") + "stamps=1&slug=" + encodeURIComponent(CRM.slug) + "&member=" + encodeURIComponent(m.id) + "&dev=" + encodeURIComponent(CRM.dev ? CRM.dev() : "") + "&t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok && j.confirmed != null) { srv = j; draw(); } }).catch(function () {});
  }
  var el = document.createElement("section"); el.id = "stampcard"; el.setAttribute("aria-label", "Visit stamp card");
  var css = document.createElement("style");
  css.textContent = "#stampcard{max-width:520px;margin:14px auto;padding:16px;border-radius:18px;background:linear-gradient(135deg,#1a0a0c,#3a1a1c);color:#f6f1e4;border:1px solid #f0d37555;font:15px/1.4 system-ui,sans-serif}" +
    "#stampcard h3{margin:0 0 4px;font-size:18px;color:#f0d375}#stampcard p{margin:4px 0}#stampcard .sc-g{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}" +
    "#stampcard .sc-s{aspect-ratio:1;border-radius:50%;border:2px dashed #f0d37577;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;color:#f0d37566}" +
    "#stampcard .sc-s.on{border:2px solid #f0d375;background:#f0d375;color:#1a0a0c}#stampcard .sc-s.wait{border-style:solid;color:#f0d375;background:#f0d37522}" +
    "#stampcard .sc-f{font-size:12.5px;color:#d8cdb4}#stampcard button{width:100%;cursor:pointer;margin-top:10px;padding:13px;border:0;border-radius:12px;background:#f0d375;color:#1a0a0c;font-weight:800;font-size:16px}";
  document.head.appendChild(css);
  function draw() {
    var m = CRM.member();   // guests see an empty card too, with a button that joins them and opens the receipt (Antidote 2026-12-02)
    var c = m ? counts(m) : { confirmed: 0, pending: 0, used: 0 }, have = Math.max(0, c.confirmed - c.used), ready = have >= NEED, on = ready ? NEED : have % NEED, wait = Math.min(NEED - on, c.pending), cells = "";
    for (var i = 0; i < NEED; i++) cells += '<div class="sc-s' + (i < on ? " on" : i < on + wait ? " wait" : "") + '">' + (i < on ? "✓" : i < on + wait ? "…" : i + 1) + '</div>';
    el.style.display = "";
    el.innerHTML = '<h3>🍽️ Visit stamp card</h3><p>Spend $' + MIN + ' or more on a visit and get a stamp. ' + NEED + ' stamps = <b>' + e(S.reward) + '</b>.</p>' +
      '<div class="sc-g">' + cells + '</div>' +
      (ready ? '<p><b>🎉 Your ' + e(S.reward) + ' is ready.</b></p><button type="button" data-sc="use">🎟️ Use it on this order</button>'
        : '<p><b>' + on + ' of ' + NEED + '</b> stamps' + (wait ? ' · ' + wait + ' waiting for ' + e(CRM.name) + ' to confirm' : '') + '.</p>') +
      '<button type="button" data-sc="add">' + (m ? '📸 Add my receipt' : '🎁 Join free &amp; add my receipt') + '</button>' +
      '<p class="sc-f">How: after you pay, tap <b>Add my receipt</b> and snap your receipt. Staff check it against the register, then your stamp turns gold. One stamp a day. ' + e(S.fine || "") + '</p>';
  }
  el.addEventListener("click", function (ev) {
    if (ev.target.closest("[data-sc=add]")) { IR.claim(); return; }
    if (!ev.target.closest("[data-sc=use]")) return;
    var tb = S.toast || {};
    IR.specialPass({ reward: S.reward + " (stamp card)", button: tb.button || "App Reward – Stamp Card", kind: "stamps", whole: true,
      fine: "Uses " + NEED + " stamps. Counts as today's one reward. Open it when you're ready to pay, with your server at the table." }, function () { draw(); });
  });
  function mount() { var h = document.querySelector(S.mount || "#rwhost"); if (h && el.parentNode !== h.parentNode) h.parentNode.insertBefore(el, h.nextSibling); draw(); }
  var redraw0 = CRM.redraw; CRM.redraw = function () { var r = redraw0.apply(this, arguments); draw(); return r; };
  var save0 = CRM.save; CRM.save = function () { var r = save0.apply(this, arguments); draw(); return r; };
  window.SSAI_STAMPS = { draw: draw, counts: function () { var m = CRM.member(); return m ? counts(m) : null; } };
  mount(); pull(CRM.member());
  setInterval(function () { pull(CRM.member()); }, 120000);
})();
