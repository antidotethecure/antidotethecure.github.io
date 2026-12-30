/* SousShift AI seasonal theme: New Year.
   3D: gold, champagne and silver fireworks in the sky band (rockets with spark trails, peony / willow / crackle
       bursts with drag, gravity and glitter), two champagne flutes with rising bubbles low in the corners,
       and gold/silver foil confetti + curled streamers drifting down the side edges. All procedural.
   Idle 5 s  -> sparks fly together and spell the coming year ("2027") near the top, then a short finale.
   Tap / scroll / shake -> a rocket launches above the finger, the flutes clink, the confetti gusts.
   Reduced motion -> one still frame (a frozen burst, flutes, confetti). Low-end / no WebGL -> CSS confetti + top sparkles.
   Sound (after the first tap, quiet, mutable): a synthesized soft firework thump + crackle. No audio files. */
(function () {
  "use strict";
  var S = window.SSAISeason;
  if (!S || !S.define) return;

  var GOLD = [1, 0.76, 0.32], CHAMP = [1, 0.9, 0.62], SILVER = [0.84, 0.9, 1], ROSE = [1, 0.62, 0.5], AMBER = [1, 0.55, 0.16];
  var FOIL = [0xf5c451, 0xd9a233, 0xe9edf2, 0xf7dfa0, 0xc0c6cf];
  var now = new Date(), YEAR = String(now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear());

  function rnd(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function cv(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  /* ---------------- sound: a distant firework, thump + optional crackle ---------------- */
  var noiseBuf = null, lastPop = 0;
  function pop(ctx, pan, crackle) {
    var ac = ctx.audio(), n = performance.now();
    if (!ac || n - lastPop < 250) return;
    lastPop = n;
    try {
      var t = ac.currentTime, out = ac.createGain(); out.gain.value = 1;
      if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan || 0)); out.connect(p); p.connect(ac.destination); } else out.connect(ac.destination);
      if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) {
        var len = Math.floor(ac.sampleRate * 0.6); noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        var d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      // thump: a low sine falling in pitch + a lowpassed noise burst
      var o = ac.createOscillator(), og = ac.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
      og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.07, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.55);
      var ns = ac.createBufferSource(), lp = ac.createBiquadFilter(), ng = ac.createGain();
      ns.buffer = noiseBuf; lp.type = "lowpass"; lp.frequency.value = 700;
      ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.05, t + 0.008); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      ns.connect(lp); lp.connect(ng); ng.connect(out); ns.start(t); ns.stop(t + 0.45);
      if (crackle) for (var k = 0; k < 14; k++) {   // glitter: tiny high clicks scattered over a second
        var a = t + 0.5 + Math.random() * 0.9, cs = ac.createBufferSource(), hp = ac.createBiquadFilter(), cg = ac.createGain();
        cs.buffer = noiseBuf; hp.type = "highpass"; hp.frequency.value = 3000;
        cg.gain.setValueAtTime(0.0001, a); cg.gain.linearRampToValueAtTime(0.025, a + 0.002); cg.gain.exponentialRampToValueAtTime(0.0001, a + 0.03);
        cs.connect(hp); hp.connect(cg); cg.connect(out); cs.start(a, Math.random() * 0.5); cs.stop(a + 0.04);
      }
    } catch (e) {}
  }

  /* ---------------- textures ---------------- */
  function glowTexture(THREE) {
    var N = 64, c = cv(N, N), a = c.getContext("2d"), g = a.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,.85)"); g.addColorStop(0.5, "rgba(255,255,255,.18)"); g.addColorStop(1, "rgba(255,255,255,0)");
    a.fillStyle = g; a.fillRect(0, 0, N, N);
    return new THREE.CanvasTexture(c);
  }
  // a night skyline with warm windows: something for the glass and foil to reflect
  function envTexture(THREE) {
    var W = 256, H = 128, c = cv(W, H), a = c.getContext("2d"), g = a.createLinearGradient(0, 0, 0, H), r = rnd(9);
    g.addColorStop(0, "#1b2340"); g.addColorStop(0.55, "#3a3550"); g.addColorStop(1, "#120e12");
    a.fillStyle = g; a.fillRect(0, 0, W, H);
    for (var i = 0; i < 26; i++) { a.fillStyle = r() < 0.5 ? "#ffd98a" : "#fff3dc"; a.fillRect(r() * W, 50 + r() * 50, 3 + r() * 6, 2 + r() * 4); }
    a.fillStyle = "#fff"; a.fillRect(60, 10, 40, 14); a.fillRect(180, 16, 26, 10);
    var t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // the year as dots: points sampled from bold text, centred on 0, width 1
  function yearPoints(n) {
    var W = 200, H = 64, c = cv(W, H), a = c.getContext("2d"), pts = [], out = [], r = rnd(4), i;
    a.fillStyle = "#fff"; a.font = "900 58px Georgia, 'Times New Roman', serif"; a.textAlign = "center"; a.textBaseline = "middle";
    a.fillText(YEAR, W / 2, H / 2 + 3);
    var d = a.getImageData(0, 0, W, H).data;
    for (var y = 0; y < H; y += 2) for (var x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) pts.push([x / W - 0.5, (H / 2 - y) / W]);
    for (i = 0; i < n && pts.length; i++) out.push(pts.splice(Math.floor(r() * pts.length), 1)[0]);
    return out;
  }


  /* ---------------- neon sign: "Happy New Year" + the year in marquee light bulbs drops in on a wire, swings, flies back up.
     A full-width gold confetti shower falls with it. Shown ~1.5 s after the app opens and again after idle (at most every
     45 s). DOM, pointer-events:none, hidden whenever the theme layer is hidden (games, overlays, theme turned off). ---------------- */
  var DIG = { "0": ["01110","10001","10011","10101","11001","10001","01110"], "1": ["00100","01100","00100","00100","00100","00100","01110"],
    "2": ["01110","10001","00001","00010","00100","01000","11111"], "3": ["11110","00001","00001","01110","00001","00001","11110"],
    "4": ["00010","00110","01010","10010","11111","00010","00010"], "5": ["11111","10000","11110","00001","00001","10001","01110"],
    "6": ["00110","01000","10000","11110","10001","10001","01110"], "7": ["11111","00001","00010","00100","01000","01000","01000"],
    "8": ["01110","10001","10001","01110","10001","10001","01110"], "9": ["01110","10001","10001","01111","00001","00010","01100"] };
  function neonSign(ctx) {
    var st = document.createElement("style");
    st.textContent = ".ny-sign{position:fixed;left:50%;top:0;z-index:36;width:min(84vw,330px);margin-left:calc(min(84vw,330px)/-2);pointer-events:none;transform:translateY(-130%);transform-origin:50% 0}" +
      ".ny-sign.drop{animation:ny-drop 1.1s cubic-bezier(.3,1.5,.5,1) forwards,ny-swing 2.6s ease-in-out 1.1s infinite}.ny-sign.up{animation:ny-up .8s ease-in forwards}" +
      "@keyframes ny-drop{0%{transform:translateY(-130%)}100%{transform:translateY(64px)}}@keyframes ny-swing{0%,100%{transform:translateY(64px) rotate(-2.2deg)}50%{transform:translateY(64px) rotate(2.2deg)}}" +
      "@keyframes ny-up{0%{transform:translateY(64px)}100%{transform:translateY(-140%)}}" +
      ".ny-sign .w{position:absolute;top:-400px;width:2px;height:400px;background:linear-gradient(#c9a44c00,#c9a44c)}.ny-sign .w.l{left:18%}.ny-sign .w.r{right:18%}" +
      ".ny-sign .bd{position:relative;padding:10px 12px 12px;border-radius:16px;background:radial-gradient(120% 90% at 50% 0,#2a1440,#10061c 70%);border:2px solid #f5c451;box-shadow:0 0 0 3px #10061c,0 0 22px #f5c45188,0 14px 30px #000a;text-align:center}" +
      ".ny-sign .hny{font:italic 700 clamp(24px,8vw,34px)/1.05 'Snell Roundhand','Brush Script MT','Segoe Script',cursive;color:#fff2fb;text-shadow:0 0 4px #fff,0 0 10px #ff4fd8,0 0 20px #ff4fd8,0 0 38px #ff2fb0;animation:ny-flick 3.2s infinite}" +
      "@keyframes ny-flick{0%,18%,22%,62%,64%,100%{opacity:1}20%,63%{opacity:.55}}" +
      ".ny-sign .yr{display:flex;justify-content:center;gap:clamp(6px,2.4vw,12px);margin-top:8px}.ny-sign .dg{display:grid;grid-template-columns:repeat(5,1fr);gap:clamp(2px,.8vw,4px)}" +
      ".ny-sign .dg i{width:clamp(6px,2.1vw,10px);height:clamp(6px,2.1vw,10px);border-radius:50%;background:#ffffff0a}" +
      ".ny-sign .dg i.on{background:radial-gradient(circle at 35% 35%,#fffbe6,#ffd76a 45%,#e0a020);box-shadow:0 0 6px 2px #ffcf5acc,0 0 14px #ffb30088;animation:ny-bulb 1.4s ease-in-out infinite}" +
      "@keyframes ny-bulb{50%{filter:brightness(.55)}}" +
      ".ny-cf{position:fixed;inset:0;z-index:35;pointer-events:none;overflow:hidden}.ny-cf i{position:absolute;top:-16px;width:9px;height:14px;border-radius:2px;animation:ny-fall linear forwards}" +
      "@keyframes ny-fall{to{transform:translate(var(--dx),110vh) rotate(var(--r))}}" +
      "@media (prefers-reduced-motion:reduce){.ny-sign.drop{animation:none;transform:translateY(64px)}.ny-sign.up{animation:none;opacity:0}.ny-sign .hny,.ny-sign .dg i.on{animation:none}}";
    document.head.appendChild(st);
    var el = document.createElement("div"); el.className = "ny-sign"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<i class="w l"></i><i class="w r"></i><div class="bd"><div class="hny">Happy New Year</div><div class="yr">' + YEAR.split("").map(function (ch, k) {
      var g = DIG[ch] || DIG["0"], h = "";
      g.forEach(function (row, y) { for (var x = 0; x < 5; x++) h += '<i' + (row[x] === "1" ? ' class="on" style="animation-delay:' + (-((x + y + k * 3) % 7) * 0.2).toFixed(1) + 's"' : '') + '></i>'; });
      return '<span class="dg">' + h + '</span>';
    }).join("") + '</div></div>';
    document.body.appendChild(el);
    var hidden = false, busy = false, last = 0, t1 = 0;
    function confetti() {
      if (ctx.reduced) return;
      var box = document.createElement("div"), h = "", col = ["#f5c451", "#ffe9a8", "#e9edf2", "#ff6fd8", "#7fd8ff", "#d9a233"];
      for (var i = 0; i < (ctx.lowEnd ? 36 : 70); i++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + col[i % col.length] + ';--dx:' + ((Math.random() - 0.5) * 120).toFixed(0) + 'px;--r:' + (360 + Math.random() * 720).toFixed(0) + 'deg;animation-duration:' + (3.2 + Math.random() * 2.6).toFixed(2) + 's;animation-delay:' + (Math.random() * 1.4).toFixed(2) + 's;' + (i % 3 ? '' : 'width:6px;height:6px;border-radius:50%;') + '"></i>';
      box.className = "ny-cf"; box.innerHTML = h; document.body.appendChild(box); setTimeout(function () { box.remove(); }, 8000);
    }
    function play() {
      if (hidden || busy || Date.now() - last < 45000) return;
      busy = true; last = Date.now();
      el.classList.remove("up"); void el.offsetWidth; el.classList.add("drop"); confetti();
      t1 = setTimeout(function () { el.classList.remove("drop"); el.classList.add("up"); setTimeout(function () { busy = false; }, 900); }, 8000);
    }
    function setHidden(h) { hidden = h; el.style.display = h ? "none" : ""; if (h) { clearTimeout(t1); el.classList.remove("drop", "up"); busy = false; } }
    ctx.on("block", function (b) { setHidden(!!b); });
    ctx.on("idle", function () { setTimeout(play, 1200); });   // after the sparks spell the year
    setTimeout(play, 1500);
    S.__nySign = function () { last = 0; busy = false; play(); };   // tests/checklist only
    return { setVisible: function (v) { setHidden(!v); } };
  }

  function setup(ctx) {
    var THREE = ctx.THREE, sz = ctx.size();
    var renderer = new THREE.WebGLRenderer({ canvas: ctx.canvas, alpha: true, antialias: sz.dpr < 1.5, powerPreference: "low-power", premultipliedAlpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(sz.dpr);
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(50, sz.w / sz.h, 0.5, 60);
    cam.position.set(0, 0, 10);
    var TAN = Math.tan((cam.fov / 2) * Math.PI / 180);
    function halfH(z) { return TAN * (cam.position.z - z); }
    function halfW(z) { return halfH(z) * cam.aspect; }

    scene.add(new THREE.AmbientLight(0xdfe4ff, 0.6));
    var key = new THREE.DirectionalLight(0xfff0d6, 1.6); key.position.set(-3, 6, 8); scene.add(key);
    var rim = new THREE.DirectionalLight(0xffd27a, 0.7); rim.position.set(4, 3, -4); scene.add(rim);
    try { scene.environment = envTexture(THREE); } catch (e) {}
    var glowT = glowTexture(THREE);

    /* ---------- fireworks: one pool of sparks ---------- */
    var NP = ctx.lowEnd ? 420 : 800, ZF = -4;
    var pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
    var P = [];
    for (var i = 0; i < NP; i++) P.push({ x: 0, y: -999, z: ZF, vx: 0, vy: 0, vz: 0, life: 0, max: 1, c: GOLD, drag: 1, g: 1, kind: 0, tx: 0, ty: 0, hold: 0 });
    var cursor = 0;
    function spark() { var p = P[cursor]; cursor = (cursor + 1) % NP; return p; }
    var fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    fg.setAttribute("color", new THREE.BufferAttribute(col, 3));
    var sparks = new THREE.Points(fg, new THREE.PointsMaterial({ map: glowT, size: 0.34, sizeAttenuation: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
    sparks.frustumCulled = false; sparks.renderOrder = 2;
    scene.add(sparks);
    // kinds: 0 star, 1 rocket, 2 trail ember, 3 crackle (flickers out), 4 year dot
    var rockets = [];
    var PAL = [[GOLD, GOLD], [CHAMP, GOLD], [SILVER, SILVER], [GOLD, SILVER], [ROSE, CHAMP], [AMBER, GOLD]];
    function burst(x, y, size, type) {
      var pal = PAL[Math.floor(Math.random() * PAL.length)], n = Math.round((type === 1 ? 70 : 95) * size * (ctx.lowEnd ? 0.6 : 1));
      var sp = (type === 1 ? 1.7 : 2.4) * size;
      for (var k = 0; k < n; k++) {
        var p = spark(), u = Math.random() * 2 - 1, th = Math.random() * 6.283, s = Math.sqrt(1 - u * u), v = sp * (0.85 + Math.random() * 0.15);
        p.x = x; p.y = y; p.z = ZF; p.vx = s * Math.cos(th) * v; p.vy = u * v; p.vz = s * Math.sin(th) * v * 0.6;
        p.c = k % 3 ? pal[0] : pal[1];
        if (type === 1) { p.kind = 0; p.max = p.life = 2.6 + Math.random() * 0.8; p.drag = 1.6; p.g = 1.1; p.c = GOLD; }       // willow: long drooping gold
        else if (type === 2) { p.kind = 3; p.max = p.life = 1.9 + Math.random() * 0.5; p.drag = 1.8; p.g = 0.5; p.c = SILVER; }  // crackle: silver glitter
        else { p.kind = 0; p.max = p.life = 1.8 + Math.random() * 0.6; p.drag = 1.8; p.g = 0.6; }                             // peony
      }
      pop(ctx, x / Math.max(0.1, halfW(ZF)), type === 2);
    }
    function launch(nx, big) {
      var hw = halfW(ZF), hh = halfH(ZF);
      var x = Math.max(-0.75, Math.min(0.75, nx)) * hw, ty = hh * (0.5 + Math.random() * 0.3);
      rockets.push({ x: x + (Math.random() - 0.5) * 0.3, y: -hh * 0.15, vx: (Math.random() - 0.5) * 0.3, ty: ty, sz: (big ? 1.25 : 0.8 + Math.random() * 0.35), type: Math.floor(Math.random() * 3) });
    }
    var yearDots = yearPoints(Math.min(260, Math.floor(NP * 0.33))), yearT = 0;
    function spellYear() {
      var hw = halfW(-1), hh = halfH(-1), w = Math.min(hw * 1.15, 3.6), cy = hh * 0.63;
      yearDots.forEach(function (d) {
        var p = spark(), ox = (Math.random() - 0.5) * 0.4;
        p.kind = 4; p.x = ox; p.y = cy - 0.6; p.z = -1;
        p.tx = d[0] * w; p.ty = cy + d[1] * w; p.vx = p.vy = p.vz = 0;
        p.c = Math.random() < 0.75 ? GOLD : CHAMP; p.hold = 2.6 + Math.random() * 0.4; p.max = p.life = 5; p.drag = 1.4; p.g = 0.5;
      });
      yearT = 3.2;
      pop(ctx, 0, true);
    }

    /* ---------- champagne flutes, low in the corners ---------- */
    var prof = [[0, 0], [0.17, 0.004], [0.17, 0.016], [0.06, 0.028], [0.02, 0.06], [0.017, 0.2], [0.017, 0.4], [0.03, 0.45], [0.075, 0.5], [0.105, 0.6], [0.118, 0.74], [0.116, 0.88], [0.11, 1]];
    var glassG = new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 40);
    var liqProf = [[0, 0.47], [0.03, 0.47], [0.07, 0.505], [0.1, 0.6], [0.112, 0.74], [0.112, 0.8], [0, 0.8]];
    var liqG = new THREE.LatheGeometry(liqProf.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 32);
    var glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.8 });
    var liqMat = new THREE.MeshStandardMaterial({ color: 0xf2c25a, emissive: 0x6a4208, emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.78, depthWrite: false });
    var NB = 14, flutes = [{ nx: -0.86, frac: 0.15, dir: 1 }, { nx: 0.86, frac: 0.15, dir: -1 }].map(function (sp, fi) {
      var g = new THREE.Group(), liq = new THREE.Mesh(liqG, liqMat), gl = new THREE.Mesh(glassG, glassMat);
      liq.renderOrder = 0; gl.renderOrder = 1;
      g.add(liq); g.add(gl);
      var bp = new Float32Array(NB * 3), bubbles = [];
      for (var k = 0; k < NB; k++) bubbles.push({ a: Math.random() * 6.28, r: Math.random() * 0.05, y: 0.48 + Math.random() * 0.3, v: 0.08 + Math.random() * 0.1 });
      var bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(bp, 3));
      var bub = new THREE.Points(bg, new THREE.PointsMaterial({ map: glowT, size: 0.018, sizeAttenuation: true, color: 0xfff6dc, transparent: true, opacity: 0.9, depthWrite: false }));
      g.add(bub);
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffd98a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 }));
      halo.scale.set(0.5, 0.45, 1); halo.position.y = 0.66; g.add(halo);
      scene.add(g);
      return { g: g, sp: sp, bubbles: bubbles, bp: bp, bg: bg, tilt: 0, tiltV: 0, ph: fi * 1.9 };
    });

    /* ---------- foil confetti + curled streamers, mostly down the side edges ---------- */
    var NC = ctx.lowEnd ? 36 : 64, confG = new THREE.PlaneGeometry(0.085, 0.045);
    var foilMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide, envMapIntensity: 1.5 });
    var conf = new THREE.InstancedMesh(confG, foilMat, NC), C = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), tmpC = new THREE.Color();
    for (i = 0; i < NC; i++) {
      C.push({ z: -6 + Math.random() * 8, x: 0, y: 0, f: 0.35 + Math.random() * 0.45, s: Math.random() * 6.28, rx: Math.random() * 6, ry: Math.random() * 6, wx: 2 + Math.random() * 4, wy: 1 + Math.random() * 3, vx: 0, vy: 0, fresh: 1 });
      conf.setColorAt(i, tmpC.setHex(FOIL[i % FOIL.length]));
    }
    conf.frustumCulled = false;
    scene.add(conf);
    function edgeX(hw) { var side = Math.random() < 0.5 ? -1 : 1; return side * hw * (Math.random() < 0.8 ? 0.55 + Math.random() * 0.5 : Math.random() * 0.55); }
    var streamG = new THREE.PlaneGeometry(0.028, 0.7, 1, 24), SP = streamG.attributes.position;
    for (i = 0; i < SP.count; i++) { var yy = SP.getY(i), a = (yy + 0.35) * 14; SP.setXYZ(i, SP.getX(i) + Math.cos(a) * 0.05, yy, Math.sin(a) * 0.05); }   // a curl
    streamG.computeVertexNormals();
    var streamers = [0xf5c451, 0xe9edf2, 0xd9a233, 0xf7dfa0, 0xf5c451, 0xc0c6cf].map(function (c) {
      var mesh = new THREE.Mesh(streamG, new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide, envMapIntensity: 1.4 }));
      scene.add(mesh);
      return { m: mesh, z: -3 + Math.random() * 4, x: 0, y: 0, f: 0.3 + Math.random() * 0.2, s: Math.random() * 6.28, fresh: 1 };
    });

    function place() {
      flutes.forEach(function (F) {
        var z = -1, H = F.sp.frac * 2 * halfH(z);
        F.g.scale.setScalar(H);
        F.g.position.set(F.sp.nx * halfW(z), -halfH(z) + 0.02 * H, z);
      });
    }

    /* ---------- reactions ---------- */
    var nextAuto = 1.2, finale = 0, finT = 0, lastTap = 0;
    function gust(k) {
      var px = (ctx.pointer.x * 2 - 1) * halfW(0);
      C.forEach(function (c) { var d = c.x - px; c.vx += (d >= 0 ? 1 : -1) * (0.8 + Math.random() * 1.6) * k; c.vy += (0.5 + Math.random() * 1.4) * k; });
    }
    function clink(k) { flutes.forEach(function (F) { F.tiltV += F.sp.dir * 2.2 * k; }); }
    function tap(k) {
      if (ctx.reduced) return;
      var n = performance.now();
      if (n - lastTap > 600) { lastTap = n; launch(ctx.pointer.x * 2 - 1, k > 1); }
      gust(k); clink(k);
    }
    ctx.on("idle", function () { if (ctx.reduced) return; spellYear(); finale = 0; });
    ctx.on("wake", function () { finale = 0; tap(1); });
    ctx.on("activity", function (t) { if (t === "touch") tap(0.6); else gust(0.4); });
    ctx.on("shake", function () { if (ctx.reduced) return; for (var k = 0; k < 3; k++) launch(-0.6 + k * 0.6, true); gust(1.6); clink(1.5); });
    ctx.on("block", function (b) { if (b) { rockets.length = 0; finale = 0; yearT = 0; P.forEach(function (p) { p.life = 0; }); } });

    function stepSparks(dt, t) {
      var hwF = halfW(ZF), hhF = halfH(ZF);
      for (var r = rockets.length - 1; r >= 0; r--) {
        var R = rockets[r];
        R.y += 5.2 * dt; R.x += R.vx * dt;
        var e = spark(); e.kind = 2; e.x = R.x + (Math.random() - 0.5) * 0.03; e.y = R.y; e.z = ZF; e.vx = (Math.random() - 0.5) * 0.2; e.vy = -0.4; e.vz = 0;
        e.max = e.life = 0.5 + Math.random() * 0.3; e.drag = 2; e.g = 0.5; e.c = AMBER;
        if (R.y >= R.ty) { burst(R.x, R.y, R.sz, R.type); rockets.splice(r, 1); }
      }
      for (var k = 0; k < NP; k++) {
        var p = P[k];
        if (p.life <= 0) { pos[k * 3 + 1] = -999; col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = 0; continue; }
        p.life -= dt;
        if (p.kind === 4 && p.max - p.life < p.hold) {   // year dot: spring to its spot, then twinkle there
          p.vx += ((p.tx - p.x) * 18 - p.vx * 7) * dt; p.vy += ((p.ty - p.y) * 18 - p.vy * 7) * dt;
        } else {
          var dk = Math.exp(-p.drag * dt); p.vx *= dk; p.vy *= dk; p.vz *= dk; p.vy -= p.g * dt;
        }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        var f = Math.max(0, p.life / p.max), b = Math.pow(f, 0.45) * 1.25;
        if (p.kind === 3 && f < 0.55) b *= Math.random() < 0.45 ? 1.6 : 0.05;               // glitter
        else if (p.kind === 4) b = (p.max - p.life < p.hold ? 0.5 + 0.22 * Math.sin(t * 9 + k) : f);
        else if (p.kind === 2) b *= 0.55;
        else if (f > 0.92) b = 1.1;                                                          // the first flash
        // anything crossing the middle of the screen dims (legibility first)
        if (p.kind !== 4 && Math.abs(p.y) < hhF * 0.35) b *= 0.4;
        pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
        col[k * 3] = p.c[0] * b; col[k * 3 + 1] = p.c[1] * b; col[k * 3 + 2] = p.c[2] * b;
      }
      fg.attributes.position.needsUpdate = true; fg.attributes.color.needsUpdate = true;
    }

    function frame(dt, t, still) {
      var idle = ctx.isIdle() && !still, i;
      if (!still) {
        nextAuto -= dt;
        if (nextAuto <= 0) { launch(Math.random() * 1.5 - 0.75); nextAuto = 2.8 + Math.random() * 3; }
        if (yearT > 0) { yearT -= dt; if (yearT <= 0 && idle) { finale = 4; finT = 0.2; } }
        if (finale > 0) { finT -= dt; if (finT <= 0) { launch(Math.random() * 1.4 - 0.7, finale === 1); finale--; finT = 0.35; } }
        stepSparks(dt, t);
      } else stepSparks(0, t);
      flutes.forEach(function (F) {
        if (!still) { F.tiltV += (-40 * F.tilt - 4 * F.tiltV) * dt; F.tilt += F.tiltV * dt; }
        F.g.rotation.z = F.tilt * 0.08 + Math.sin(t * 0.8 + F.ph) * 0.01;
        F.g.rotation.y = t * 0.15 + F.ph;
        for (var k = 0; k < NB; k++) {
          var b = F.bubbles[k];
          if (!still) { b.y += b.v * dt; if (b.y > 0.79) { b.y = 0.48; b.a = Math.random() * 6.28; b.r = Math.random() * 0.05; } }
          F.bp[k * 3] = Math.cos(b.a) * b.r; F.bp[k * 3 + 1] = b.y; F.bp[k * 3 + 2] = Math.sin(b.a) * b.r + 0.02;
        }
        F.bg.attributes.position.needsUpdate = true;
      });
      var px = ctx.pointer.x * 2 - 1;
      for (i = 0; i < NC; i++) {
        var c = C[i], hw = halfW(c.z), hh = halfH(c.z);
        if (c.fresh) { c.fresh = 0; c.x = edgeX(hw); c.y = (Math.random() * 2 - 1) * hh; }
        if (!still) {
          c.vx *= Math.exp(-dt * 1.5); c.vy *= Math.exp(-dt * 1.5);
          if (idle) c.vx += (px * hw - c.x) * 0.04 * dt;
          c.x += (Math.sin(t * 1.1 + c.s) * 0.25 + c.vx) * dt;
          c.y += (-c.f + c.vy) * dt;
          c.rx += c.wx * dt; c.ry += c.wy * dt;
          if (c.y < -hh - 0.2) { c.y = hh + 0.2; c.x = edgeX(hw); c.vx = c.vy = 0; }
          if (c.y > hh + 0.5) c.y = hh + 0.5;
          if (c.x > hw + 0.3) c.x = -hw - 0.2; else if (c.x < -hw - 0.3) c.x = hw + 0.2;
        }
        q.setFromEuler(e3.set(c.rx, c.ry, c.s));
        m4.compose(v3.set(c.x, c.y, c.z), q, s3); conf.setMatrixAt(i, m4);
      }
      conf.instanceMatrix.needsUpdate = true;
      streamers.forEach(function (st) {
        var hw = halfW(st.z), hh = halfH(st.z);
        if (st.fresh) { st.fresh = 0; st.x = edgeX(hw); st.y = (Math.random() * 2 - 1) * hh; }
        if (!still) { st.y -= st.f * dt; st.x += Math.sin(t * 0.7 + st.s) * 0.12 * dt; if (st.y < -hh - 0.6) { st.y = hh + 0.6; st.x = edgeX(hw); } }
        st.m.position.set(st.x, st.y, st.z);
        st.m.rotation.set(Math.sin(t * 0.9 + st.s) * 0.3, t * 1.4 + st.s, Math.sin(t * 0.6 + st.s) * 0.4);
      });
      renderer.render(scene, cam);
    }
    function resize(w, h, dpr) {
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      place();
    }
    function dispose() { renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {} }

    if (ctx.reduced) {   // still frame: two bursts frozen mid-bloom
      var hw0 = halfW(ZF), hh0 = halfH(ZF), saved = ctx.audio; ctx.audio = function () { return null; };
      burst(-hw0 * 0.45, hh0 * 0.7, 1, 0); burst(hw0 * 0.4, hh0 * 0.58, 0.85, 1);
      ctx.audio = saved;
      for (i = 0; i < 12; i++) stepSparks(0.04, 0);
    }
    neonSign(ctx);
    S.__dbg = { sparks: P, rockets: rockets, flutes: flutes, confetti: C, streamers: streamers, launch: launch, spellYear: spellYear, scene: scene, renderer: renderer };   // tests/checklist only
    return { frame: frame, resize: resize, dispose: dispose, static: ctx.reduced };
  }

  /* light version: CSS gold/silver confetti down the edges and a row of twinkling sparkles along the top. */
  function fallback(ctx) {
    var d = document.createElement("div"), anim = !ctx.reduced, h = "", i;
    d.className = "ssai-season-2d"; d.setAttribute("aria-hidden", "true");
    var st = document.createElement("style");
    st.textContent = ".ssai-season-2d{position:fixed;inset:0;z-index:35;pointer-events:none;overflow:hidden;contain:strict}" +
      ".ssai-season-2d b{position:absolute;width:6px;height:6px;border-radius:50%;background:#fff3c4;box-shadow:0 0 8px 3px rgba(255,200,90,.85)}" +
      ".ssai-season-2d i{position:absolute;top:-14px;width:9px;height:5px;border-radius:1px;opacity:.9}" +
      (anim ? ".ssai-season-2d b{animation:ssai-ny-tw 1.8s ease-in-out infinite}.ssai-season-2d i{animation:ssai-ny-fall linear infinite}" +
        "@keyframes ssai-ny-tw{50%{opacity:.2;transform:scale(.5)}}@keyframes ssai-ny-fall{to{transform:translate(18px,105vh) rotate(720deg)}}" : ".ssai-season-2d i{top:auto}");
    document.head.appendChild(st);
    var foil = ["#f5c451", "#d9a233", "#e9edf2", "#f7dfa0", "#c0c6cf"];
    for (i = 0; i < 12; i++) h += '<b style="left:' + (3 + i * 8.5) + '%;top:' + (6 + (i % 3) * 5) + 'px;animation-delay:' + (-i * 0.31) + 's"></b>';
    for (i = 0; i < 12; i++) {
      var left = i % 2 ? 78 + (i * 3) % 20 : 2 + (i * 3) % 18;   // edges only
      h += '<i style="left:' + left + '%;background:' + foil[i % 5] + ';' + (anim ? "animation-duration:" + (7 + (i * 5) % 6) + "s;animation-delay:" + (-i * 1.1) + "s" : "bottom:" + (10 + i * 7) + "%") + '"></i>';
    }
    d.innerHTML = h;
    document.body.appendChild(d);
    var ns = neonSign(ctx);
    return { setVisible: function (v) { d.style.display = v ? "" : "none"; ns.setVisible(v); } };
  }

  S.define({ id: "new-year", label: "New Year", icon: "🎆", three: true, shake: true, setup: setup, fallback: fallback });
})();
