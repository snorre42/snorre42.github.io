/* ===========================================================================
   gravity.js — the bio page's gravity switch.

   Turn it on and every word marked [data-gravity] becomes a rigid box: it
   falls, tumbles, lands on the bottom of the screen and on the words already
   there, and can be picked up and thrown. "Put it back" flies every word to
   its place and gives the page its text back.

   The physics is a small 2D rigid-body solver in the style of Erin Catto's
   Box2D-Lite: oriented boxes, separating-axis collision with face clipping
   (two contact points per pair, so words can rest flat on one another),
   sequential impulses with accumulated clamping, Coulomb friction, warm
   starting from last frame's contacts, and Baumgarte position correction.
   Broadphase is sort-and-sweep on x. Units are CSS pixels.

   The real text never leaves the document: it is made transparent, not
   hidden, so screen readers and find-in-page still see it. The flying words
   are aria-hidden copies. Loaded only by bio.html. Off under reduced motion.
   =========================================================================== */

(function () {
  "use strict";

  var btn = document.querySelector("[data-gravity-toggle]");
  if (!btn) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    btn.hidden = true;
    return;
  }

  /* --- tuning ------------------------------------------------------------- */

  var GRAVITY = 2400;          /* px/s² — a word falls a screen in about 0.8 s */
  var ITER = 10;               /* impulse iterations per step */
  var STEP = 1 / 120;
  var SLOP = 0.6;              /* px of penetration allowed before correction */
  var BIAS = 0.2;
  var FRICTION = 0.55;
  var RESTITUTION_VEL = 0;     /* words are paper: no bounce */

  /* --- bodies --------------------------------------------------------------- */

  function Body(x, y, hw, hh, dynamic) {
    this.x = x; this.y = y; this.a = 0;
    this.vx = 0; this.vy = 0; this.w = 0;
    this.hw = hw; this.hh = hh;
    var m = dynamic ? (4 * hw * hh) * 0.001 : 0;
    this.im = m ? 1 / m : 0;
    this.iI = m ? 1 / (m * (4 * hw * hw + 4 * hh * hh) / 12) : 0;
    this.m = m;
    this.id = Body.next++;
  }
  Body.next = 1;

  /* --- collision: oriented box vs oriented box ------------------------------
     Returns up to two contacts { x, y, nx, ny, sep } with the normal pointing
     from A to B. */

  function incidentEdge(hw, hh, px, py, c, s, nx, ny) {
    /* the normal in the incident box's frame, flipped */
    var lx = -(c * nx + s * ny), ly = -(-s * nx + c * ny);
    var ax, ay, bx, by;
    if (Math.abs(lx) > Math.abs(ly)) {
      if (lx > 0) { ax = hw; ay = -hh; bx = hw; by = hh; }
      else        { ax = -hw; ay = hh; bx = -hw; by = -hh; }
    } else {
      if (ly > 0) { ax = hw; ay = hh; bx = -hw; by = hh; }
      else        { ax = -hw; ay = -hh; bx = hw; by = -hh; }
    }
    return [
      px + c * ax - s * ay, py + s * ax + c * ay,
      px + c * bx - s * by, py + s * bx + c * by
    ];
  }

  function clip(v, nx, ny, off) {
    var d0 = nx * v[0] + ny * v[1] - off, d1 = nx * v[2] + ny * v[3] - off;
    var out = [];
    if (d0 <= 0) out.push(v[0], v[1]);
    if (d1 <= 0) out.push(v[2], v[3]);
    if (d0 * d1 < 0) {
      var t = d0 / (d0 - d1);
      out.push(v[0] + t * (v[2] - v[0]), v[1] + t * (v[3] - v[1]));
    }
    return out;
  }

  function collide(A, B) {
    var cA = Math.cos(A.a), sA = Math.sin(A.a), cB = Math.cos(B.a), sB = Math.sin(B.a);
    var dx = B.x - A.x, dy = B.y - A.y;
    var dAx = cA * dx + sA * dy, dAy = -sA * dx + cA * dy;
    var dBx = cB * dx + sB * dy, dBy = -sB * dx + cB * dy;
    /* C = RA^T RB */
    var c11 = cA * cB + sA * sB, c12 = -cA * sB + sA * cB;
    var c21 = -sA * cB + cA * sB, c22 = sA * sB + cA * cB;
    var a11 = Math.abs(c11), a12 = Math.abs(c12), a21 = Math.abs(c21), a22 = Math.abs(c22);

    var fAx = Math.abs(dAx) - A.hw - (a11 * B.hw + a12 * B.hh);
    var fAy = Math.abs(dAy) - A.hh - (a21 * B.hw + a22 * B.hh);
    if (fAx > 0 || fAy > 0) return null;
    var fBx = Math.abs(dBx) - (a11 * A.hw + a21 * A.hh) - B.hw;
    var fBy = Math.abs(dBy) - (a12 * A.hw + a22 * A.hh) - B.hh;
    if (fBx > 0 || fBy > 0) return null;

    var REL = 0.95, ABS = 0.01;
    var axis = 0, sep = fAx, nx = dAx > 0 ? cA : -cA, ny = dAx > 0 ? sA : -sA;
    if (fAy > REL * sep + ABS * A.hh) { axis = 1; sep = fAy; nx = dAy > 0 ? -sA : sA; ny = dAy > 0 ? cA : -cA; }
    if (fBx > REL * sep + ABS * B.hw) { axis = 2; sep = fBx; nx = dBx > 0 ? cB : -cB; ny = dBx > 0 ? sB : -sB; }
    if (fBy > REL * sep + ABS * B.hh) { axis = 3; sep = fBy; nx = dBy > 0 ? -sB : sB; ny = dBy > 0 ? cB : -cB; }

    var fnx, fny, front, snx, sny, side, neg, pos, edge;
    if (axis === 0) {
      fnx = nx; fny = ny; front = A.x * fnx + A.y * fny + A.hw;
      snx = -sA; sny = cA; side = A.x * snx + A.y * sny; neg = -side + A.hh; pos = side + A.hh;
      edge = incidentEdge(B.hw, B.hh, B.x, B.y, cB, sB, fnx, fny);
    } else if (axis === 1) {
      fnx = nx; fny = ny; front = A.x * fnx + A.y * fny + A.hh;
      snx = cA; sny = sA; side = A.x * snx + A.y * sny; neg = -side + A.hw; pos = side + A.hw;
      edge = incidentEdge(B.hw, B.hh, B.x, B.y, cB, sB, fnx, fny);
    } else if (axis === 2) {
      fnx = -nx; fny = -ny; front = B.x * fnx + B.y * fny + B.hw;
      snx = -sB; sny = cB; side = B.x * snx + B.y * sny; neg = -side + B.hh; pos = side + B.hh;
      edge = incidentEdge(A.hw, A.hh, A.x, A.y, cA, sA, fnx, fny);
    } else {
      fnx = -nx; fny = -ny; front = B.x * fnx + B.y * fny + B.hh;
      snx = cB; sny = sB; side = B.x * snx + B.y * sny; neg = -side + B.hw; pos = side + B.hw;
      edge = incidentEdge(A.hw, A.hh, A.x, A.y, cA, sA, fnx, fny);
    }

    var p1 = clip(edge, -snx, -sny, neg);
    if (p1.length < 4) return null;
    var p2 = clip(p1, snx, sny, pos);
    if (p2.length < 4) return null;

    var out = [];
    for (var i = 0; i < 4; i += 2) {
      var s = fnx * p2[i] + fny * p2[i + 1] - front;
      if (s <= 0) out.push({ x: p2[i] - s * fnx, y: p2[i + 1] - s * fny, nx: nx, ny: ny, sep: s, pn: 0, pt: 0 });
    }
    return out.length ? out : null;
  }

  /* --- the world ------------------------------------------------------------ */

  var bodies = [], walls = [], arbiters = new Map();

  function makeWalls() {
    walls = [];
    var W = window.innerWidth, H = window.innerHeight, T = 400;
    walls.push(new Body(W / 2, H + T, W * 2, T, false));          /* floor  */
    walls.push(new Body(-T, H / 2 - H, T, H * 3, false));         /* left   */
    walls.push(new Body(W + T, H / 2 - H, T, H * 3, false));      /* right  */
  }

  function aabb(b) {
    var c = Math.abs(Math.cos(b.a)), s = Math.abs(Math.sin(b.a));
    return { ex: c * b.hw + s * b.hh, ey: s * b.hw + c * b.hh };
  }

  function broadphase() {
    var all = bodies.concat(walls), seen = new Map();
    var items = all.map(function (b) {
      var e = aabb(b);
      return { b: b, x0: b.x - e.ex, x1: b.x + e.ex, y0: b.y - e.ey, y1: b.y + e.ey };
    }).sort(function (p, q) { return p.x0 - q.x0; });

    for (var i = 0; i < items.length; i++) {
      var I = items[i];
      for (var j = i + 1; j < items.length && items[j].x0 <= I.x1; j++) {
        var J = items[j];
        if (J.y0 > I.y1 || J.y1 < I.y0) continue;
        if (!I.b.im && !J.b.im) continue;
        var A = I.b.id < J.b.id ? I.b : J.b, B = A === I.b ? J.b : I.b;
        var key = A.id * 100000 + B.id;
        var cs = collide(A, B);
        if (!cs) continue;
        /* warm start: carry last frame's impulses to the nearest new contact */
        var old = arbiters.get(key);
        if (old) cs.forEach(function (c) {
          var best = null, bd = 16;
          old.cs.forEach(function (o) { var d = (o.x - c.x) * (o.x - c.x) + (o.y - c.y) * (o.y - c.y); if (d < bd) { bd = d; best = o; } });
          if (best) { c.pn = best.pn; c.pt = best.pt; }
        });
        seen.set(key, { A: A, B: B, cs: cs });
      }
    }
    arbiters = seen;
  }

  function prestep(arb, inv) {
    var A = arb.A, B = arb.B;
    arb.cs.forEach(function (c) {
      var r1x = c.x - A.x, r1y = c.y - A.y, r2x = c.x - B.x, r2y = c.y - B.y;
      var rn1 = r1x * c.nx + r1y * c.ny, rn2 = r2x * c.nx + r2y * c.ny;
      var kn = A.im + B.im + A.iI * (r1x * r1x + r1y * r1y - rn1 * rn1) + B.iI * (r2x * r2x + r2y * r2y - rn2 * rn2);
      c.mn = 1 / kn;
      var tx = c.ny, ty = -c.nx;
      var rt1 = r1x * tx + r1y * ty, rt2 = r2x * tx + r2y * ty;
      var kt = A.im + B.im + A.iI * (r1x * r1x + r1y * r1y - rt1 * rt1) + B.iI * (r2x * r2x + r2y * r2y - rt2 * rt2);
      c.mt = 1 / kt;
      c.bias = -BIAS * inv * Math.min(0, c.sep + SLOP);
      c.r1x = r1x; c.r1y = r1y; c.r2x = r2x; c.r2y = r2y;
      /* warm start */
      var Px = c.pn * c.nx + c.pt * tx, Py = c.pn * c.ny + c.pt * ty;
      A.vx -= A.im * Px; A.vy -= A.im * Py; A.w -= A.iI * (r1x * Py - r1y * Px);
      B.vx += B.im * Px; B.vy += B.im * Py; B.w += B.iI * (r2x * Py - r2y * Px);
    });
  }

  function solve(arb) {
    var A = arb.A, B = arb.B;
    arb.cs.forEach(function (c) {
      var r1x = c.r1x, r1y = c.r1y, r2x = c.r2x, r2y = c.r2y;
      var dvx = B.vx - B.w * r2y - A.vx + A.w * r1y;
      var dvy = B.vy + B.w * r2x - A.vy - A.w * r1x;
      var vn = dvx * c.nx + dvy * c.ny;
      var d = c.mn * (-vn + c.bias - RESTITUTION_VEL);
      var p0 = c.pn; c.pn = Math.max(p0 + d, 0); d = c.pn - p0;
      var Px = d * c.nx, Py = d * c.ny;
      A.vx -= A.im * Px; A.vy -= A.im * Py; A.w -= A.iI * (r1x * Py - r1y * Px);
      B.vx += B.im * Px; B.vy += B.im * Py; B.w += B.iI * (r2x * Py - r2y * Px);

      dvx = B.vx - B.w * r2y - A.vx + A.w * r1y;
      dvy = B.vy + B.w * r2x - A.vy - A.w * r1x;
      var tx = c.ny, ty = -c.nx;
      var vt = dvx * tx + dvy * ty;
      var dt = c.mt * -vt, max = FRICTION * c.pn;
      var t0 = c.pt; c.pt = Math.max(-max, Math.min(max, t0 + dt)); dt = c.pt - t0;
      Px = dt * tx; Py = dt * ty;
      A.vx -= A.im * Px; A.vy -= A.im * Py; A.w -= A.iI * (r1x * Py - r1y * Px);
      B.vx += B.im * Px; B.vy += B.im * Py; B.w += B.iI * (r2x * Py - r2y * Px);
    });
  }

  /* a grabbed word follows the pointer through a damped spring at the grab point */
  var grab = null;

  function step(dt) {
    broadphase();
    var inv = 1 / dt;
    bodies.forEach(function (b) {
      b.vy += GRAVITY * dt;
      b.vx *= 0.9995; b.vy *= 0.9995; b.w *= 0.995;
    });
    if (grab) {
      var b = grab.b, c = Math.cos(b.a), s = Math.sin(b.a);
      var rx = c * grab.lx - s * grab.ly, ry = s * grab.lx + c * grab.ly;
      var qx = b.x + rx, qy = b.y + ry;
      var vqx = b.vx - b.w * ry, vqy = b.vy + b.w * rx;
      var om = 18, ze = 0.9;
      var Jx = b.m * (om * om * (grab.px - qx) - 2 * ze * om * vqx) * dt;
      var Jy = b.m * (om * om * (grab.py - qy) - 2 * ze * om * vqy - GRAVITY) * dt;
      b.vx += b.im * Jx; b.vy += b.im * Jy; b.w += b.iI * (rx * Jy - ry * Jx) * 0.35;
    }
    arbiters.forEach(function (a) { prestep(a, inv); });
    for (var i = 0; i < ITER; i++) arbiters.forEach(solve);
    bodies.forEach(function (b) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    });
  }

  /* --- words ------------------------------------------------------------------ */

  var sources = [], overlay = null, words = [], state = "off", raf = 0, last = 0, still = 0;

  function wrapWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var texts = [], n;
    while ((n = walker.nextNode())) if (n.nodeValue.trim()) texts.push(n);
    texts.forEach(function (t) {
      var frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var sp = document.createElement("span");
        sp.className = "gw";
        sp.textContent = part;
        frag.appendChild(sp);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }

  function start() {
    state = "on";
    btn.setAttribute("aria-pressed", "true");
    btn.querySelector("[data-label]").textContent = "Put it back";

    sources = Array.prototype.map.call(document.querySelectorAll("[data-gravity]"), function (el) {
      return { el: el, html: el.innerHTML };
    });
    sources.forEach(function (s) { wrapWords(s.el); });

    overlay = document.createElement("div");
    overlay.className = "gravity";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);

    makeWalls();
    bodies = []; words = []; arbiters = new Map();

    sources.forEach(function (s) {
      var cs = getComputedStyle(s.el);
      Array.prototype.forEach.call(s.el.querySelectorAll(".gw"), function (sp) {
        var r = sp.getBoundingClientRect();
        if (r.width < 1) return;
        /* every word falls, not just the visible ones: a word below the fold
           would start inside the floor, so it rains in from above instead */
        var cy = r.top + r.height / 2;
        if (r.bottom > window.innerHeight - 4) cy = -r.height - Math.random() * window.innerHeight * 0.9;
        var b = new Body(r.left + r.width / 2, cy, r.width / 2, r.height / 2, true);
        b.w = (Math.random() - 0.5) * 0.6;
        var d = document.createElement("span");
        d.className = "gravity__word";
        d.textContent = sp.textContent;
        var src = sp.closest(".todo") ? getComputedStyle(sp.closest(".todo")) : getComputedStyle(sp);
        d.style.font = src.font;
        d.style.letterSpacing = src.letterSpacing;
        d.style.color = src.color;
        d.style.width = r.width + "px";
        d.style.height = r.height + "px";
        d.style.lineHeight = r.height + "px";
        overlay.appendChild(d);
        b.el = d; b.src = sp;
        bodies.push(b); words.push(b);
      });
      s.el.classList.add("is-lifted");
    });
    place();
    last = performance.now();
    still = 0;
    loop();
  }

  function place() {
    for (var i = 0; i < words.length; i++) {
      var b = words[i];
      b.el.style.transform = "translate(" + (b.x - b.hw).toFixed(1) + "px," + (b.y - b.hh).toFixed(1) + "px) rotate(" + b.a.toFixed(4) + "rad)";
    }
  }

  function loop() {
    raf = requestAnimationFrame(function (now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var n = Math.max(1, Math.round(dt / STEP));
      for (var i = 0; i < n; i++) step(dt / n);
      place();
      /* go to sleep when nothing has moved for a second, wake on a grab or a resize */
      var moving = grab !== null || words.some(function (b) { return Math.abs(b.vx) + Math.abs(b.vy) > 6 || Math.abs(b.w) > 0.2; });
      still = moving ? 0 : still + dt;
      if (state === "on" && still < 1) loop(); else raf = 0;
    });
  }
  function wake() { if (state === "on" && !raf) { last = performance.now(); still = 0; loop(); } }

  /* "Put it back": every word flies to where its text is, then the page takes over again. */
  function stop() {
    if (state !== "on") return;
    state = "returning";
    cancelAnimationFrame(raf); raf = 0; grab = null;
    btn.setAttribute("aria-pressed", "false");
    btn.querySelector("[data-label]").textContent = "Turn on gravity";

    var from = words.map(function (b) { return { x: b.x - b.hw, y: b.y - b.hh, a: b.a }; });
    var to = words.map(function (b) { var r = b.src.getBoundingClientRect(); return { x: r.left, y: r.top }; });
    var t0 = performance.now(), dur = 750;
    /* frames can be paused (a background tab); the text comes back regardless */
    var safety = setTimeout(finish, dur + 400);
    (function fly(now) {
      if (state !== "returning") return;
      var t = Math.min(1, (now - t0) / dur);
      words.forEach(function (b, i) {
        var k = Math.min(1, Math.max(0, (t - (i % 23) * 0.006) / 0.86));
        var e = 1 - Math.pow(1 - k, 3);
        var a = from[i].a % (Math.PI * 2);
        if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2;
        b.el.style.transform = "translate(" + (from[i].x + (to[i].x - from[i].x) * e).toFixed(1) + "px," +
          (from[i].y + (to[i].y - from[i].y) * e).toFixed(1) + "px) rotate(" + (a * (1 - e)).toFixed(4) + "rad)";
      });
      if (t < 1) requestAnimationFrame(fly);
      else { clearTimeout(safety); finish(); }
    })(t0);
  }

  function finish() {
    if (state === "off") return;
    if (overlay) overlay.remove();
    overlay = null; words = []; bodies = []; arbiters = new Map();
    sources.forEach(function (s) { s.el.innerHTML = s.html; s.el.classList.remove("is-lifted"); });
    sources = [];
    state = "off";
  }

  /* --- input ------------------------------------------------------------------ */

  btn.addEventListener("click", function () {
    if (state === "off") start();
    else if (state === "on") stop();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state === "on") stop(); });

  document.addEventListener("pointerdown", function (e) {
    if (state !== "on" || !e.target.classList || !e.target.classList.contains("gravity__word")) return;
    var b = words.filter(function (w) { return w.el === e.target; })[0];
    if (!b) return;
    e.preventDefault();
    var c = Math.cos(b.a), s = Math.sin(b.a), dx = e.clientX - b.x, dy = e.clientY - b.y;
    grab = { b: b, lx: c * dx + s * dy, ly: -s * dx + c * dy, px: e.clientX, py: e.clientY, id: e.pointerId };
    b.el.classList.add("is-held");
    wake();
  });
  document.addEventListener("pointermove", function (e) {
    if (!grab || e.pointerId !== grab.id) return;
    grab.px = e.clientX; grab.py = e.clientY;
    wake();
  });
  function release(e) {
    if (!grab || (e && e.pointerId !== grab.id)) return;
    grab.b.el.classList.remove("is-held");
    grab = null;
  }
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);

  window.addEventListener("resize", function () { if (state === "on") { makeWalls(); wake(); } });

  /* for the console and for tests */
  btn.gravity = {
    state: function () { return state; },
    bodies: function () { return words.map(function (b) { return { x: b.x, y: b.y, a: b.a, hw: b.hw, hh: b.hh, v: Math.hypot(b.vx, b.vy) }; }); },
    step: function (seconds) { for (var t = 0; t < seconds; t += STEP) step(STEP); place(); }
  };
})();
