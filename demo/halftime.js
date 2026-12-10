/* SousShift AI — HALFTIME: a ~17–25 s break that plays Antidote The Foodie's own review of THIS restaurant: 2–3 random ~7 s
   clips from its pool (img/review/clips/clips.json, a different part of the review every time) + a FOLLOW @THEREALANTIDOTE outro, then offers "▶ Watch the full review" (YouTube) or "Back to the game".
   Same look and behaviour as the Drizzle Bowl halftime: full-screen overlay, HALFTIME tag, SKIP, TAP FOR SOUND when the
   browser blocks sound, game music paused and resumed, stall watch.

   Include it early (before the game creates its AudioContext, so it can pause the game's sound), after REVIEW_EGG:
     <script>window.REVIEW_EGG={vid:"<YouTube id>",restaurant:"…",short:"…"};</script>
     <script src="../halftime.js"></script>
   Optional window.HALFTIME={clips:"img/review/clips/",src:"img/review/halftime.mp4" (fallback reel),poster:"img/review/halftime.jpg",vid:"…",min:90,max:120}.

   When it shows (once per run):
     · games with levels: Halftime.levelUp(newLevel, resume[, playMs]) at every level-up. It takes over at the first
       level-up into level 3, 4 or 5 (= after finishing level 2, 3 or 4) once ~90 s have been played, or at the 4 → 5
       level-up regardless. Returns true when it took over: the game must stay frozen until resume() is called.
     · games without levels: Halftime.tick(playMs, pauseGame, resume) at natural pause points (between rounds, after a
       match…). Once playMs passes the run's 90–120 s mark it calls pauseGame(), plays, then resume(). Returns true if it took over.
     · Halftime.reset() at the start of every run. Halftime.active → true while it is on screen.
   Test: ?half=1 → it takes over at the next level-up, or at the first tick() after 5 s of play.

   Picture quality: the pool is cut from the 4K master (2160×3840 H.264 High). When clips.json has "lite":"1080/", every clip and
   the outro also exist as 1080×1920 copies there. The break plays the 4K files, and uses the 1080p copies on the Tesla, on
   data-saver / 2G-3G connections, on low-memory devices, with ?hd=0 or HALFTIME.hd=false, and for the rest of the session as soon
   as a 4K clip stalls (it switches mid-clip at the same moment). ?hd=1 forces 4K. clips.json "v" is the cache tag on every file. */
(function () {
  "use strict";
  if (window.Halftime) return;
  var W = window, D = document, C = W.HALFTIME || {}, E = W.REVIEW_EGG || {};
  var VID = C.vid || E.vid || "";
  var URL_ = VID ? "https://www.youtube.com/watch?v=" + encodeURIComponent(VID) : "https://www.youtube.com/@therealantidote";
  var SRC = C.src || "img/review/halftime.mp4?v=4k1", POSTER = C.poster || "img/review/halftime.jpg?v=4k1";   // ?v = cache tag (4K re-cut 2026-10-17)
  /* clip pool: img/review/clips/clips.json lists ~7 s cuts from all over the review (+ outro.mp4). Each break deals 2–3 of them
     from a per-device shuffled deck (shared with reviewegg.js, so nothing repeats until the whole pool has played), then the outro.
     No manifest → the old single halftime.mp4 reel. */
  var CLIPS = C.clips || "img/review/clips/", DECK_KEY = "rv-deck:" + (VID || location.pathname);
  var SHORT = (C.short || E.short || E.restaurant || "").toUpperCase();
  var TEST = /[?&]half=1(?:&|$)/.test(location.search);
  var LITE_KEY = "ht-lite";
  function liteWanted() {   // 1080p instead of 4K: weak decoders, slow or metered data, an earlier 4K stall this session
    var q = location.search, n = W.navigator || {}, c = n.connection || {};
    if (/[?&]hd=1(?:&|$)/.test(q)) return false;
    if (/[?&]hd=0(?:&|$)/.test(q) || C.hd === false) return true;
    try { if (W.sessionStorage.getItem(LITE_KEY) === "1") return true; } catch (e) {}
    if (/Tesla|QtCarBrowser/i.test(n.userAgent || "")) return true;
    if (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || "")) return true;
    return !!(n.deviceMemory && n.deviceMemory <= 2);
  }
  var T = function (s) { return (W.__T || String)(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); };
  /* real timers: gamepause.js wraps setTimeout/setInterval later; the break keeps its own clock either way */
  var sT = W.setTimeout.bind(W), cT = W.clearTimeout.bind(W), sI = W.setInterval.bind(W), cI = W.clearInterval.bind(W);
  var now = function () { return W.performance.now(); };   // gamepause.js freezes this while the game is paused: play time, not wall time

  /* every AudioContext the game makes, so its music + sfx can be hushed for the break and brought back after */
  var ctxs = [];
  ["AudioContext", "webkitAudioContext"].forEach(function (k) {
    var Ctor = W[k]; if (!Ctor || Ctor.__htWrapped) return;
    var P = function () { var c = new (Function.prototype.bind.apply(Ctor, [null].concat([].slice.call(arguments))))(); ctxs.push(c); return c; };
    P.prototype = Ctor.prototype; P.__htWrapped = 1; W[k] = P;
  });

  var S = { shown: false, t0: now(), at: 0, lastPlay: null, active: false };
  function pickAt() { var a = C.min || 90, b = C.max || 120; S.at = TEST ? 5000 : (a + Math.random() * (b - a)) * 1000; }
  function reset() { S.shown = false; S.t0 = now(); S.lastPlay = null; pickAt(); }
  pickAt();
  function played(ms) { if (typeof ms === "number" && ms >= 0) S.lastPlay = ms; return S.lastPlay != null ? S.lastPlay : now() - S.t0; }
  function canPlay() { var v = D.createElement("video"); return !!(v.canPlayType && v.canPlayType("video/mp4")); }

  /* ---------- the clip deck (same code + key as reviewegg.js) ---------- */
  var memDeck = {};
  function deal(key, n, k) {
    var st = null; try { st = JSON.parse(W.localStorage.getItem(key)); } catch (e) {} if (!st) st = memDeck[key];
    if (!st || st.n !== n || !Array.isArray(st.q)) st = { n: n, q: [], last: -1 };
    var out = [];
    while (out.length < Math.min(k, n)) {
      if (!st.q.length) {
        var q = []; for (var i = 0; i < n; i++) q.push(i);
        for (var j = n - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = q[j]; q[j] = q[r]; q[r] = t; }
        q.sort(function (x, y) { return (out.indexOf(x) >= 0 || x === st.last) - (out.indexOf(y) >= 0 || y === st.last); });   // a fresh deck never opens on what just played
        st.q = q;
      }
      var c = st.q.shift(); if (out.indexOf(c) < 0) out.push(c); st.last = c;
    }
    memDeck[key] = st; try { W.localStorage.setItem(key, JSON.stringify(st)); } catch (e) {}
    return out;
  }
  var manP = null;
  function manifest() {   // fetched only when a break starts; cached for the rest of the session
    if (!manP) manP = new Promise(function (ok, no) {
      if (!W.fetch) return no();
      var to = sT(no, 3000);
      W.fetch(CLIPS + "clips.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { cT(to); if (j && j.clips && j.clips.length) ok(j); else no(); }, function () { cT(to); no(); });
    }).catch(function (e) { manP = null; throw e; });
    return manP;
  }

  /* ---------- styles (Drizzle Bowl halftime, in his brand: blue base, bold yellow, red play) ---------- */
  var st = D.createElement("style");
  st.textContent =
    ".ht{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:#000;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}" +
    ".ht.on{display:flex}.ht video{width:100%;height:100%;object-fit:contain;background:#000}" +
    ".ht-tag{position:absolute;top:calc(14px + env(safe-area-inset-top));left:0;right:0;text-align:center;font-family:Impact,'Arial Black',sans-serif;font-size:24px;letter-spacing:4px;color:#ffd23f;text-shadow:0 0 10px #ffd23f,0 0 26px rgba(255,210,63,.55),0 2px 4px #000;pointer-events:none}" +
    ".ht-sub{position:absolute;bottom:calc(22px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font:bold 12px Verdana,sans-serif;letter-spacing:2px;color:rgba(255,255,255,.88);text-shadow:0 1px 3px #000;pointer-events:none;padding:0 12px}" +
    ".ht-skip{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;font:bold 12px Verdana,sans-serif;letter-spacing:1px;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.6);border-radius:20px;padding:9px 14px;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .3s}" +
    ".ht-skip.on{opacity:1;pointer-events:auto}.ht-skip:focus-visible,.ht-end a:focus-visible,.ht-end button:focus-visible{outline:2px solid #ffd23f;outline-offset:2px}" +
    ".ht-tap{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-family:Impact,'Arial Black',sans-serif;font-size:28px;letter-spacing:3px;color:#fff;background:rgba(0,0,0,.6);border:2px solid #ffd23f;border-radius:14px;padding:16px 24px;cursor:pointer;text-shadow:0 0 12px #ffd23f;white-space:nowrap}" +
    ".ht-tap[hidden],.ht-end[hidden]{display:none!important}" +
    ".ht-end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 16px;box-sizing:border-box;text-align:center;" +
    "background:radial-gradient(ellipse at 50% 40%,rgba(22,86,235,.94),rgba(5,20,92,.97) 70%);color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}" +
    ".ht-end img{width:min(240px,62vw);aspect-ratio:9/16;object-fit:contain;border-radius:14px;box-shadow:0 0 0 3px #ffd23f,0 12px 30px rgba(0,0,0,.45);background:#000}" +
    ".ht-end b{font-family:Impact,'Arial Black',sans-serif;font-weight:400;font-size:22px;letter-spacing:1.5px;color:#ffd23f;text-shadow:0 2px 0 #8a0000}" +
    ".ht-watch{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:min(330px,100%);padding:15px 18px;border-radius:999px;background:#e10600;color:#ffd23f;border:3px solid #ffd23f;" +
    "font:400 22px/1 Impact,'Arial Black',sans-serif;letter-spacing:1px;text-decoration:none;box-shadow:0 6px 0 #780000,0 12px 26px rgba(0,0,0,.45);box-sizing:border-box}" +
    ".ht-watch:active{transform:translateY(3px);box-shadow:0 3px 0 #780000}" +
    ".ht-back{width:min(330px,100%);padding:13px 18px;border-radius:999px;background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.6);font:800 16px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;cursor:pointer;box-sizing:border-box}" +
    ".ht-end small{font-size:12px;color:#dbe4ff;font-weight:700;letter-spacing:.4px}" +
    /* review-watch bonus (SSAI_WATCH from crm.js): glowing points, in-app player that counts real watch time */
    "@keyframes htglow{0%,100%{text-shadow:0 0 6px #ffd23f,0 0 14px rgba(255,210,63,.7),0 2px 3px #000}50%{text-shadow:0 0 12px #fff3b0,0 0 28px #ffd23f,0 0 44px rgba(255,170,0,.85),0 2px 3px #000}}" +
    ".ht-glow{color:#ffd23f!important;animation:htglow 1.6s ease-in-out infinite}" +
    ".ht-earn{position:absolute;top:calc(48px + env(safe-area-inset-top));left:10px;right:10px;text-align:center;font:400 16px/1.15 Impact,'Arial Black',sans-serif;letter-spacing:1.5px;pointer-events:none}" +
    ".ht-earn[hidden],.ht-ep[hidden]{display:none}.ht-ep{margin:-4px 0 0;max-width:320px;font-size:14px;font-weight:700;color:#fff}" +
    ".ht-yt{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:calc(16px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box;" +
    "background:radial-gradient(ellipse at 50% 30%,#1656eb,#05145c 75%);color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;text-align:center}" +
    ".ht-yt h3{margin:0;font:400 30px/1 Impact,'Arial Black',sans-serif;letter-spacing:1.5px}.ht-yt p{margin:0;font-size:14px;font-weight:700;max-width:340px}" +
    ".ht-ytf{width:100%;max-width:560px;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden;box-shadow:0 0 0 3px #ffd23f}.ht-ytf iframe,.ht-ytf>div{width:100%;height:100%;border:0}" +
    ".ht-bar{width:100%;max-width:340px;height:12px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}.ht-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd23f,#ff9d00);box-shadow:0 0 12px #ffd23f;transition:width .4s}" +
    ".ht-yts{min-height:20px;font-size:15px;font-weight:800}.ht-yts.ok{color:#5dff9e;font-size:18px}" +
    ".ht-yt .ht-watch{font-size:20px}";
  D.head.appendChild(st);

  var el, v, tag, sub, skip, tap, endP;
  function build() {
    if (el) return;
    el = D.createElement("div"); el.className = "ht"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Halftime: Antidote's review of " + (E.restaurant || "this spot"));
    el.innerHTML = '<video playsinline webkit-playsinline preload="auto"></video><div class="ht-tag">' + esc(T("HALFTIME")) + '</div><div class="ht-earn ht-glow" hidden></div>' +
      '<div class="ht-sub"></div><button type="button" class="ht-skip">' + esc(T("SKIP")) + ' &#9654;</button><div class="ht-tap" hidden>' + esc(T("TAP FOR SOUND")) + '</div>' +
      '<div class="ht-end" hidden><img alt=""><b>' + esc(T("Like the bites?")) + '</b><p class="ht-ep" hidden></p>' +
      '<a class="ht-watch" target="_blank" rel="noopener" href="' + esc(URL_) + '">&#9654; ' + esc(T("Watch the full review")) + '</a>' +
      '<button type="button" class="ht-back">' + esc(T("Back to the game")) + '</button><small>@therealantidote</small></div>';
    v = el.querySelector("video"); tag = el.querySelector(".ht-tag"); sub = el.querySelector(".ht-sub"); skip = el.querySelector(".ht-skip");
    tap = el.querySelector(".ht-tap"); endP = el.querySelector(".ht-end");
    // nothing on the overlay may reach the game underneath (taps would steer / restart it)
    ["pointerdown", "pointerup", "touchstart", "touchend", "mousedown", "mouseup", "click", "wheel"].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    D.body.appendChild(el);
  }

  /* ---------- the break ---------- */
  var hushed = [], wasRunning = [], isHushed = false, media = [];
  /* game music is often a new Audio() that is never put on the page (songswitch.js), so querySelectorAll misses it: remember every
     element that plays, and while the review is up, any game sound that tries to start (next song, sfx) waits until it closes. */
  var MP = W.HTMLMediaElement && W.HTMLMediaElement.prototype;
  if (MP && !MP.play.__ht) { var op = MP.play; MP.play = function () {
      if (media.indexOf(this) < 0) media.push(this);
      if (isHushed && this !== v && !(el && el.contains(this))) { if (hushed.indexOf(this) < 0) hushed.push(this); return Promise.resolve(); }
      return op.apply(this, arguments); }; MP.play.__ht = 1; }
  var AP = W.AudioContext && W.AudioContext.prototype;
  if (AP && AP.resume && !AP.resume.__ht) { var orr = AP.resume; AP.resume = function () {
      if (isHushed && ctxs.indexOf(this) >= 0) { if (wasRunning.indexOf(this) < 0) wasRunning.push(this); return Promise.resolve(); }
      return orr.apply(this, arguments); }; AP.resume.__ht = 1; }
  function hush() {
    hushed = [].filter.call(D.querySelectorAll("audio,video"), function (m) { return m !== v && !m.paused && !m.ended; })
      .concat(media.filter(function (m) { return m !== v && !m.paused && !m.ended && !m.isConnected; }));
    isHushed = true;
    hushed.forEach(function (m) { try { m.pause(); } catch (e) {} });
    wasRunning = ctxs.filter(function (c) { return c.state === "running"; });
    wasRunning.forEach(function (c) { try { c.suspend(); } catch (e) {} });
    try { W.RadioAvatar && W.RadioAvatar.clear && W.RadioAvatar.clear(); } catch (e) {}
  }
  function unhush() {
    isHushed = false;
    wasRunning.forEach(function (c) { try { c.resume(); } catch (e) {} });
    hushed.forEach(function (m) { try { var p = m.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} });
    hushed = []; wasRunning = [];
  }

  var SILENT = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";
  function unlock() {
    if (S.active || !canPlay()) return;
    build(); if (v.getAttribute("src")) return;
    D.removeEventListener("touchend", unlock, true); D.removeEventListener("click", unlock, true);
    try { v.muted = false; v.src = SILENT; var pu = v.play(); if (pu && pu.then) pu.then(function () { v.pause(); }, function () {}); } catch (e) {}
  }
  D.addEventListener("touchend", unlock, true); D.addEventListener("click", unlock, true);
  function show(resume) {
    build(); S.shown = true; S.active = true; hush();
    var done = false, ended = false, wantSound = true, timers = [], lastT = -1, stuck = 0, started = false, backT = null, blobs = [];
    function later(f, ms) { var id = sT(f, ms); timers.push(id); return id; }
    sub.textContent = "ANTIDOTE REVIEWS" + (SHORT ? " · " + SHORT : "");
    tag.textContent = T("HALFTIME"); tag.style.display = ""; sub.style.display = "";
    endP.hidden = true; tap.hidden = true; skip.classList.remove("on"); v.style.visibility = "";
    var earnL = el.querySelector(".ht-earn"), WB = bonus();
    earnL.hidden = !WB; if (WB) earnL.textContent = "⭐ " + T("EARN") + " " + WB.pts + " " + T("POINTS") + " · " + T("WATCH THE FOOD REVIEW");
    el.classList.add("on");
    try { W.navigator.vibrate && W.navigator.vibrate([20, 40, 20]); } catch (e) {}
    function finish() {
      if (done) return; done = true; S.active = false;
      timers.forEach(cT); cI(watch); if (backT) cI(backT);
      try { v.pause(); } catch (e) {} v.onended = v.onerror = null; v.removeAttribute("src"); try { v.load(); } catch (e) {}
      blobs.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
      el.classList.remove("on"); unhush();
      try { resume && resume(); } catch (e) { if (W.console) console.error(e); }
    }
    function endPanel() {
      if (ended || done) return; ended = true;
      try { v.pause(); } catch (e) {}
      tag.style.display = "none"; sub.style.display = "none"; tap.hidden = true; el.querySelector(".ht-earn").hidden = true; skip.classList.remove("on");
      var im = endP.querySelector("img"); im.src = POSTER; im.onerror = function () { im.style.display = "none"; };
      endP.hidden = false;
      var WB2 = bonus(), hb = endP.querySelector("b"), ep = endP.querySelector(".ht-ep"), wa = endP.querySelector(".ht-watch");
      hb.textContent = WB2 ? "⭐ " + T("Earn") + " +" + WB2.pts + " " + T("points") : T("Like the bites?"); hb.classList.toggle("ht-glow", !!WB2);
      ep.hidden = !WB2; if (WB2) ep.textContent = T("Watch at least 1 minute of the food review to unlock your points.");
      wa.innerHTML = "&#9654; " + esc(WB2 ? T("Watch the review") + " · +" + WB2.pts : T("Watch the full review"));
      var back = endP.querySelector(".ht-back"), n = 15, lbl = T("Back to the game");
      back.textContent = lbl + " (" + n + ")";
      back.onclick = function (e) { e.stopPropagation(); finish(); };
      wa.onclick = function (ev) {   // in-app player when it can count the minute; otherwise YouTube in a new tab. The game stays parked either way.
        n = 1e9; back.textContent = lbl;
        if (VID && WB2) { ev.preventDefault(); player(finish); }
      };
      backT = sI(function () { if (n > 1e8) return; n--; if (n <= 0) finish(); else back.textContent = lbl + " (" + n + ")"; }, 1000);
      try { back.focus({ preventScroll: true }); } catch (e) {}
    }
    skip.onclick = function (e) { e.stopPropagation(); if (!ended) endPanel(); else finish(); };
    later(function () { skip.classList.add("on"); }, 3000);                       // SKIP after ~3 s
    /* the playlist: 2–3 dealt clips + the outro (or the legacy single reel). Only these files are fetched; the next one is
       pulled into a blob while the current one plays, so the cut to it is instant. */
    var list = null, idx = 0, legacyTried = false, lite = liteWanted();
    function soundOn(e) { e.stopPropagation(); wantSound = true; v.muted = false; tap.hidden = true; var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); }
    function playIt() {
      var p = v.play();
      if (p && p.catch) p.catch(function (err) {
        if (done || ended || (err && err.name === "AbortError")) return;          // AbortError = we just switched clips
        if (!v.muted) { wantSound = false; v.muted = true; tap.hidden = false; tap.textContent = T("TAP FOR SOUND"); tap.onclick = soundOn; }   // sound blocked: muted + TAP FOR SOUND
        var p2 = v.play(); if (p2 && p2.catch) p2.catch(function (er2) {
          if (done || ended || (er2 && er2.name === "AbortError")) return;
          tap.hidden = false; tap.textContent = T("TAP TO PLAY");
          tap.onclick = function (e) { e.stopPropagation(); wantSound = true; v.muted = false; tap.hidden = true; var p4 = v.play(); if (p4 && p4.catch) p4.catch(endPanel); };
        });
      });
    }
    function preload(i) {
      var it = list && list[i]; if (!it || it.pre || !W.fetch || !W.URL || !URL.createObjectURL) return; it.pre = 1;   // only ever the NEXT file
      var want = it.src;
      W.fetch(want).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (!done && it.src === want) { it.blob = URL.createObjectURL(b); blobs.push(it.blob); } }, function () { if (it.src === want) it.pre = 0; });
    }
    /* a 4K file that can't keep up: this clip (from the same moment) and everything after it switch to the 1080p copies,
       and so do later breaks this session */
    function goLite() {
      if (lite || !list) return false;
      var cur = list[idx]; if (!cur || !cur.lite) return false;
      lite = true; try { W.sessionStorage.setItem(LITE_KEY, "1"); } catch (e) {}
      list.forEach(function (it, k) { if (k >= idx && it.lite && !it.blob) { it.src = it.lite; it.pre = 0; } });
      var t = v.currentTime || 0; lastT = -1; stuck = 0; noData = 0;
      v.src = cur.lite; try { v.load(); } catch (e) {}
      if (t > 0.2) { var seek = function () { v.removeEventListener("loadedmetadata", seek); try { v.currentTime = t; } catch (e) {} }; v.addEventListener("loadedmetadata", seek); }
      playIt(); preload(idx + 1); return true;
    }
    function playItem(i) {
      if (done || ended) return;
      idx = i; lastT = -1; stuck = 0; noData = 0; var it = list[i];
      v.muted = !wantSound; v.src = it.blob || it.src; try { v.load(); } catch (e) {}
      playIt(); preload(i + 1);
    }
    function next() { if (list && idx + 1 < list.length) playItem(idx + 1); else if (!started && !legacyTried) legacy(); else if (started) endPanel(); else finish(); }
    function legacy() {   // the single reel; its 1080p copy (halftime-1080.mp4) is tried on lite devices and falls back to the reel itself
      legacyTried = true; var lt = SRC.replace(/\.mp4(\?|$)/, "-1080.mp4$1");
      list = [lite && lt !== SRC ? { src: lt, alt: SRC, legacy: true } : { src: SRC, legacy: true }]; playItem(0);
    }
    v.onended = next;
    v.onerror = function () {                                                   // a clip that won't load is skipped; nothing loads at all: back to the game
      if (done || ended) return;
      var cur = list && list[idx];
      if (cur && cur.alt && !cur.altTried) { cur.altTried = 1; cur.src = cur.alt; cur.blob = null; playItem(idx); return; }
      next();
    };
    manifest().then(function (j) {
      if (done || ended) return;
      var picks = deal(DECK_KEY, j.clips.length, Math.random() < 0.5 ? 2 : 3);
      var q = j.v ? "?v=" + encodeURIComponent(j.v) : "", L = j.lite ? CLIPS + j.lite : null;
      var item = function (f, extra) {
        var hd = CLIPS + f + q, lo = L ? L + f + q : null, it = { src: lite && lo ? lo : hd, lite: lo, alt: lo ? (lite ? hd : lo) : null, file: f };
        for (var k in extra) it[k] = extra[k]; return it;
      };
      list = picks.map(function (i) { return item(j.clips[i].file); });
      if (j.outro) list.push(item(j.outro, { outro: true }));
      S.played = picks.map(function (i) { return j.clips[i].file; });
      playItem(0);
    }, function () { if (!done && !ended) legacy(); });
    /* stall watch: a phone gets time to buffer; a reel that truly stops moving goes to the end panel. A clip with no data yet
       is kept out of sight so nobody stares at a frozen first frame. */
    var noData = 0, watch = sI(function () {
      if (done || ended || !list) return;
      if (v.readyState >= 2) { noData = 0; v.style.visibility = ""; } else if (++noData >= 2) v.style.visibility = "hidden";
      var cur = list[idx] || {};
      sub.style.display = cur.outro || (cur.legacy && v.duration && v.currentTime > v.duration - 4.8) ? "none" : "";   // the outro card carries its own text
      if (!tap.hidden && v.paused) return;                                        // parked on the user's tap
      if (v.paused && !v.ended) { try { v.muted = !wantSound; var pw = v.play(); if (pw && pw.catch) pw.catch(function () { v.muted = true; v.play().catch(function () {}); }); } catch (e) {} }
      if (v.currentTime > lastT + 0.05) { lastT = v.currentTime; stuck = 0; started = true; return; }
      stuck++;
      if (!lite && stuck >= (lastT < 0 ? 5 : 3) && v.readyState < 3 && goLite()) return;   // 4K not arriving (2.5 s to start / 1.5 s mid-clip): 1080p copy
      if (v.readyState < 2 && stuck >= 20) { next(); return; }                  // 10 s and no data: next clip (or out)
      if (stuck >= 30) endPanel();
    }, 500);
    later(function () { if (!done && !ended) endPanel(); }, 60000);              // never longer than a minute of reel
  }

  /* ---------- review-watch bonus: in-app YouTube player, +pts after secs of REAL playing time ---------- */
  function bonus() { var X = W.SSAI_WATCH; try { return X && VID && !X.done() ? X : null; } catch (e) { return null; } }
  var ytP = null;
  function loadYT() {
    if (!ytP) ytP = new Promise(function (ok, no) {
      if (W.YT && W.YT.Player) return ok(W.YT);
      var prev = W.onYouTubeIframeAPIReady;
      W.onYouTubeIframeAPIReady = function () { try { prev && prev(); } catch (e) {} ok(W.YT); };
      var sc = D.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.onerror = no; D.head.appendChild(sc);
      sT(function () { if (!(W.YT && W.YT.Player)) no(); }, 10000);
    }).catch(function (e) { ytP = null; throw e; });
    return ytP;
  }
  /* counted = seconds the video actually played while this page was visible; a seek forward is never counted */
  function countStep(st, last, t, visible) { return st === 1 && visible && last != null && t > last && t - last < 1.6 ? t - last : 0; }
  function player(onClose) {
    build();
    var WB = bonus(), need = WB ? WB.secs : 0, got = 0, paid = false, last = null, p = null, closed = false;
    var box = D.createElement("div"); box.className = "ht-yt"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Antidote's food review");
    box.innerHTML = (WB ? '<h3 class="ht-glow">⭐ +' + WB.pts + ' ' + esc(T("POINTS")) + '</h3><p>' + esc(T("Watch at least 1 minute to unlock them. Skipping ahead doesn't count.")) + '</p>'
        : '<h3 style="color:#ffd23f">' + esc(T("Antidote's review")) + '</h3>') +
      '<div class="ht-ytf"><div></div></div><button type="button" class="ht-watch ht-snd" hidden>&#128266; ' + esc(T("TAP FOR SOUND")) + '</button>' + (WB ? '<div class="ht-bar"><i></i></div>' : '') + '<div class="ht-yts" aria-live="polite"></div>' +
      '<button type="button" class="ht-back">' + esc(T("Back to the game")) + '</button>';
    el.appendChild(box);
    var bar = box.querySelector(".ht-bar i"), stx = box.querySelector(".ht-yts"), snd = box.querySelector(".ht-snd"), t0 = now(), tries = 0;
    /* phones start the review muted (or not at all) when the play didn't come from a tap inside YouTube: a big button to fix it */
    snd.onclick = function (e) { e.stopPropagation(); tries++; try { p.unMute(); p.setVolume(100); p.playVideo(); } catch (x) {} snd.hidden = true; t0 = now(); };
    function mmss(x) { x = Math.floor(x); return Math.floor(x / 60) + ":" + ("0" + x % 60).slice(-2); }
    function paint() {
      if (!WB || paid) return;
      if (bar) bar.style.width = Math.min(100, got / need * 100) + "%";
      stx.textContent = mmss(got) + " / " + mmss(need) + " · " + T("keep watching");
    }
    function unlock() {
      paid = true; if (bar) bar.style.width = "100%";
      var n = WB.credit();
      if (n) { stx.className = "ht-yts ok"; stx.textContent = "✅ +" + n + " " + T("points unlocked!"); try { W.navigator.vibrate && W.navigator.vibrate([30, 40, 60]); } catch (e) {} return; }
      if (WB.done()) { stx.className = "ht-yts ok"; stx.textContent = "✅ " + T("Points already earned. Thanks for watching!"); return; }
      stx.className = "ht-yts ok"; stx.innerHTML = "✅ " + esc(T("Unlocked! Join free to save your")) + " +" + WB.pts + ' <button type="button" class="ht-watch" style="margin-top:10px">⭐ ' + esc(T("Save my points")) + '</button>';
      stx.querySelector("button").onclick = function () { WB.join(function (k) { stx.textContent = "✅ +" + (k || WB.pts) + " " + T("points saved!"); }); };
    }
    var tk = sI(function () {
      if (!p || !p.getPlayerState || closed) return;
      var t = +p.getCurrentTime() || 0;
      var st = p.getPlayerState(), m = false; try { m = p.isMuted(); } catch (x) {}
      got += countStep(st, last, t, !D.hidden); last = t;
      snd.hidden = !(st === 1 ? m : st !== 2 && st !== 3 && !got && now() - t0 > 3500);
      if (!snd.hidden && tries) snd.innerHTML = "&#9654; " + esc(T("Tap the video to play it with sound"));
      if (WB && !paid && got >= need) unlock(); else paint();
    }, 500);
    function close() { if (closed) return; closed = true; cI(tk); try { p && p.destroy && p.destroy(); } catch (e) {} box.remove(); onClose && onClose(); }
    box.querySelector(".ht-back").onclick = function (e) { e.stopPropagation(); close(); };
    paint();
    loadYT().then(function (YT) {
      if (closed) return;
      p = new YT.Player(box.querySelector(".ht-ytf>div"), { videoId: VID, playerVars: { playsinline: 1, rel: 0, autoplay: 1 },
        events: { onReady: function (e) { try { e.target.unMute(); e.target.setVolume(100); e.target.playVideo(); } catch (x) {} },
          onStateChange: function (e) { if (e.data === 1) try { if (e.target.isMuted()) { e.target.unMute(); e.target.setVolume(100); } } catch (x) {} } } });
    }, function () {   // no YouTube player: plain link, no points (nothing can count the minute)
      if (closed) return;
      box.querySelector(".ht-ytf").outerHTML = '<a class="ht-watch" target="_blank" rel="noopener" href="' + esc(URL_) + '">&#9654; ' + esc(T("Watch on YouTube")) + '</a>';
      if (bar) bar.parentNode.remove(); stx.textContent = T("The player didn't load here, so points can't be counted this time.");
    });
  }
  /* from the rewards "How to earn" list: the same player on its own, outside a game */
  function watchReview() {
    if (!VID || S.active) return false;
    build(); el.classList.add("on"); hush(); S.active = true;
    [].forEach.call(el.children, function (c) { c.style.display = "none"; });
    player(function () { S.active = false; [].forEach.call(el.children, function (c) { c.style.display = ""; }); el.classList.remove("on"); unhush(); });
    return true;
  }

  function warm(ms) { if (TEST || ms > 30000) manifest().catch(function () {}); }   // the tiny clips.json only, a little before the break
  function levelUp(newLevel, resume, playMs) {
    if (S.shown || S.active || !canPlay()) return false;
    var n = +newLevel || 0, ms = played(playMs); warm(ms);
    /* NOT BEFORE THE THIRD LEVEL IS BEATEN (2026-11-02, Antidote: "the halftime ad only comes after you beat like the third
       level, once the level's beat, so it's not stopping them in the middle of the game"). newLevel is the level you are about
       to START, so n = 4 is the moment level 3 ended. Window 4-6: if the break is skipped at 4 (not enough flown yet) it still
       gets its chance at 5, and at 6 it goes whatever the clock says. */
    if (!TEST) { if (n < 4 || n > 6) return false; if (ms < (C.min || 90) * 1000 && n !== 6) return false; }
    show(resume); return true;
  }
  function tick(playMs, pauseGame, resume) {
    if (S.shown || S.active || !canPlay()) return false;
    var ms = played(playMs); warm(ms);
    if (ms < S.at) return false;
    try { pauseGame && pauseGame(); } catch (e) {}
    show(resume); return true;
  }

  W.Halftime = { levelUp: levelUp, tick: tick, reset: reset, show: function (resume) { if (!S.active) show(resume); }, url: URL_, test: TEST, watchReview: watchReview, _count: countStep,
    get active() { return S.active; }, get shown() { return S.shown; }, get played() { return S.played || []; } };
})();
