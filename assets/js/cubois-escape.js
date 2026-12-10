/* ===========================================================================
   cubois-escape.js — Cuboi's Escape, a small physics minigame.

   What it is: a cube rigid body on a boxed-in level. It starts at rest on a
   pad in the near corner. Pull back anywhere on the canvas, slingshot style,
   and release: the cube launches, tumbles, lands on and bounces off the
   terrain blocks, and collects the coins it passes through. Sling again from
   wherever it comes to rest; tap in the air for one extra jump. Clear every
   coin and the next level is generated, ten in all; clear the tenth and
   Cuboi escapes (fireworks, a dance). Right-drag, arrow keys or the buttons
   orbit the camera.
   Coins are money: the shop in the properties panel sells colours and finishes for
   the cube. Wallet, purchases and the level number persist in localStorage.

   The physics is real, not scripted: gravity, semi-implicit Euler at 240 Hz,
   quaternion orientation, and impulse-based contacts (restitution + Coulomb
   friction) generated from the cube's corners against every box and every
   box's corners against the cube. A cube's inertia tensor is isotropic, so
   angular momentum and angular velocity are parallel and Euler's equations
   reduce to "ω is constant between contacts" — that is the only shortcut.

   Drawn the way Blender's viewport draws things: perspective camera, solid
   grey shading under a studio light, the orange silhouette outline on the
   selected object, a grid floor with the red and green axes.

   Zero dependencies. Canvas 2D. Pauses when off-screen or when the tab is
   hidden; renders one static frame under prefers-reduced-motion.

   Loaded by site.js on the project page (projects/cubois-escape.html),
   which also builds the markup it looks for ([data-sim] and friends).
   =========================================================================== */

(function () {
  "use strict";

  var root = document.querySelector("[data-sim]");
  if (!root) return;
  var canvas = root.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var out = {
    ms:    root.querySelector("[data-sim-ms]"),
    level: root.querySelector("[data-sim-level]"),
    coins: root.querySelector("[data-sim-coins]"),
    shots: root.querySelector("[data-sim-shots]"),
    v:     root.querySelector("[data-sim-v]"),
    wallet: root.querySelector("[data-sim-wallet]"),
    /* the outliner, the Transform panel and the level tabs */
    tabs:   root.querySelector("[data-sim-tabs]"),
    coins2: root.querySelector("[data-sim-coins2]"),
    state:  root.querySelector("[data-sim-state]"),
    gem:    root.querySelector("[data-sim-gem]"),
    gemRow: root.querySelector("[data-sim-gemrow]"),
    x: root.querySelector("[data-sim-x]"), y: root.querySelector("[data-sim-y]"), z: root.querySelector("[data-sim-z]")
  };
  var shopEl = root.querySelector("[data-sim-shop]");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --- maths ------------------------------------------------------------ */

  function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function norm(v) { var m = len(v) || 1; return [v[0]/m, v[1]/m, v[2]/m]; }
  function sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
  function add(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
  function mul(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function qmul(a, b) {
    return [
      a[0]*b[0] - a[1]*b[1] - a[2]*b[2] - a[3]*b[3],
      a[0]*b[1] + a[1]*b[0] + a[2]*b[3] - a[3]*b[2],
      a[0]*b[2] - a[1]*b[3] + a[2]*b[0] + a[3]*b[1],
      a[0]*b[3] + a[1]*b[2] - a[2]*b[1] + a[3]*b[0]
    ];
  }
  /* exact rotation by a world-frame angular velocity over h seconds */
  function qstep(q, w, h) {
    var m = len(w); if (m < 1e-9) return q;
    var th = 0.5 * m * h, s = Math.sin(th) / m;
    var r = qmul([Math.cos(th), w[0]*s, w[1]*s, w[2]*s], q);
    var n = Math.sqrt(r[0]*r[0] + r[1]*r[1] + r[2]*r[2] + r[3]*r[3]);
    return [r[0]/n, r[1]/n, r[2]/n, r[3]/n];
  }
  function rotate(q, v) {
    var x = q[1], y = q[2], z = q[3], s = q[0];
    var t = cross([x, y, z], v); t = [2*t[0], 2*t[1], 2*t[2]];
    var u = cross([x, y, z], t);
    return [v[0] + s*t[0] + u[0], v[1] + s*t[1] + u[1], v[2] + s*t[2] + u[2]];
  }
  function unrotate(q, v) { return rotate([q[0], -q[1], -q[2], -q[3]], v); }

  /* --- the arena ---------------------------------------------------------
     World: x right, y up, z toward the viewer. Metres, roughly. The floor is
     a slab whose top is y = 0, with a low rim so bank shots are possible;
     the rim continues upward unseen so the level really is a box. */

  var HALF = 0.35;                                  /* cube half-size        */
  var MASS = 1, INERTIA = MASS * (2*HALF) * (2*HALF) / 6;
  var G = -9.81, REST = 0.3, MU = 0.55, WALL_REST = 0.82;   /* the walls are springy */
  var ARENA = 4.25, RIM_H = 0.6, RIM_T = 0.25;
  var PAD = [-2.9, HALF, 2.9];

  var STATIC = [
    { c: [0, -0.5, 0], h: [ARENA, 0.5, ARENA], floor: true },
    { c: [ ARENA - RIM_T/2, RIM_H/2, 0], h: [RIM_T/2, RIM_H/2, ARENA], wall: true },
    { c: [-ARENA + RIM_T/2, RIM_H/2, 0], h: [RIM_T/2, RIM_H/2, ARENA], wall: true },
    { c: [0, RIM_H/2,  ARENA - RIM_T/2], h: [ARENA - RIM_T, RIM_H/2, RIM_T/2], wall: true },
    { c: [0, RIM_H/2, -ARENA + RIM_T/2], h: [ARENA - RIM_T, RIM_H/2, RIM_T/2], wall: true },
    { c: [ ARENA - RIM_T/2, 5, 0], h: [RIM_T/2, 5, ARENA], hidden: true, wall: true },
    { c: [-ARENA + RIM_T/2, 5, 0], h: [RIM_T/2, 5, ARENA], hidden: true, wall: true },
    { c: [0, 5,  ARENA - RIM_T/2], h: [ARENA - RIM_T, 5, RIM_T/2], hidden: true, wall: true },
    { c: [0, 5, -ARENA + RIM_T/2], h: [ARENA - RIM_T, 5, RIM_T/2], hidden: true, wall: true }
  ];

  /* Level 1 is authored; every level after it is generated. */
  var LEVEL_ONE = {
    blocks: [
      { c: [ 0.4, 0.40,  1.6], h: [0.9, 0.40, 0.9] },   /* step        */
      { c: [ 2.5, 0.90, -1.0], h: [0.7, 0.90, 0.7] },   /* tower       */
      { c: [-1.8, 0.30, -1.2], h: [1.6, 0.30, 0.5] },   /* long bar    */
      { c: [-2.6, 1.30, -2.9], h: [0.6, 1.30, 0.6] }    /* tall tower  */
    ],
    coins: [
      [ 0.4, 1.35,  1.6], [ 2.5, 2.35, -1.0], [-1.8, 1.10, -1.2],
      [-2.6, 3.15, -2.9], [ 1.2, 2.30,  0.0], [ 3.1, 0.55,  2.9]
    ],
    gem: [ 1.0, 4.3, -2.6 ]
  };

  function genLevel(n) {
    var blocks = [], coins = [], tries = 0, i;
    var last = n === LEVELS;      /* the last level: more and taller blocks, twice the coins */
    var count = last ? 8 : Math.min(6, 3 + Math.floor(n / 2));
    var tall = n === 6 ? 2 : last ? 1.5 : 1;   /* level 6 is the tall one: blocks and coins twice as high */
    var padClear = function (x, z, m) { return Math.hypot(x - PAD[0], z - PAD[2]) > 1.6 + m; };
    var overBlock = function (x, z, m) {
      return blocks.some(function (b) { return Math.abs(b.c[0]-x) < b.h[0]+m && Math.abs(b.c[2]-z) < b.h[2]+m; });
    };
    var wide = last ? 0.95 : 1.3;   /* narrower on the last level so all eight fit */
    while (blocks.length < count && tries++ < 1500) {
      /* tallest block at level 10 tops out at 2.8 m: its coin stays within a sling + jump */
      var h = [rnd(0.45, wide), tall * rnd(0.3, 0.7 + Math.min(0.7, n * 0.07)), rnd(0.45, wide)];
      var c = [rnd(-3.55 + h[0], 3.55 - h[0]), h[1], rnd(-3.55 + h[2], 3.55 - h[2])];
      if (!padClear(c[0], c[2], Math.max(h[0], h[2]))) continue;
      if (blocks.some(function (b) { return Math.abs(b.c[0]-c[0]) < b.h[0]+h[0]+0.4 && Math.abs(b.c[2]-c[2]) < b.h[2]+h[2]+0.4; })) continue;
      blocks.push({ c: c, h: h });
      coins.push([c[0], c[1] + h[1] + 0.55, c[2]]);
    }
    var floating = last ? 8 : 1 + Math.min(2, Math.floor(n / 3));
    for (i = 0, tries = 0; i < floating && tries++ < 200;) {
      var x = rnd(-3.2, 3.2), z = rnd(-3.2, 3.2), y = tall * rnd(1.6, 2.2 + Math.min(1.1, n * 0.11));
      if (!padClear(x, z, 0.6) || overBlock(x, z, 0.5)) continue;
      coins.push([x, y, z]); i++;
    }
    var grounded = last ? 4 : 1;
    for (i = 0, tries = 0; i < grounded && tries++ < 200;) {
      x = rnd(-3.4, 3.4); z = rnd(-3.4, 3.4);
      if (!padClear(x, z, 0.8) || overBlock(x, z, 0.7)) continue;
      coins.push([x, 0.55, z]); i++;
    }
    /* the gem: high up, far from the pad, over open floor or a low block */
    var gem = null, best = -1;
    for (tries = 0; tries < 60; tries++) {
      x = rnd(-3.2, 3.2); z = rnd(-3.2, 3.2);
      var far = Math.hypot(x - PAD[0], z - PAD[2]);
      if (far < 4.5 || overBlock(x, z, 0.6)) continue;
      if (far > best) { best = far; gem = [x, rnd(3.5, 4.2), z]; }
    }
    if (!gem) gem = [3.0, 4.2, -3.0];
    return { blocks: blocks, coins: coins, gem: gem };
  }

  var COIN_R = 0.28, PICK_R = 1.05;                 /* generous: a near miss still counts */
  var GEM_R = 0.34, GEM_PICK = 0.72, GEM_VALUE = 5;  /* the gem wants a clean hit */
  var COMBO_WINDOW = 1.0;                           /* seconds between catches for a combo */
  var LEVELS = 10;

  /* cube corners, local */
  var CUBE = [], CUBE_FACES = [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
  var CUBE_EDGES = [[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]];
  for (var i = 0; i < 8; i++) CUBE.push([(i & 1 ? 1 : -1), (i & 2 ? 1 : -1), (i & 4 ? 1 : -1)]);
  function boxVerts(c, h, q) {
    return CUBE.map(function (u) {
      var l = [u[0]*h[0], u[1]*h[1], u[2]*h[2]];
      return add(c, q ? rotate(q, l) : l);
    });
  }

  /* --- the shop ------------------------------------------------------------
     Coins collected go in the wallet. Items are bought once and then equipped
     with a click. Everything is kept in localStorage so it survives a reload. */

  var COLOURS = [
    { id: "grey",   name: "Grey",   cost: 0,  rgb: [0.72, 0.78, 0.94] },
    { id: "blue",   name: "Blue",   cost: 3,  rgb: [0.24, 0.52, 0.98] },
    { id: "green",  name: "Green",  cost: 4,  rgb: [0.20, 0.80, 0.44] },
    { id: "red",    name: "Red",    cost: 5,  rgb: [0.94, 0.28, 0.28] },
    { id: "orange", name: "Orange", cost: 6,  rgb: [0.98, 0.50, 0.12] },
    { id: "purple", name: "Purple", cost: 8,  rgb: [0.66, 0.34, 0.98] },
    { id: "gold",   name: "Gold",   cost: 100, rgb: [0.92, 0.72, 0.16] },
    { id: "black",  name: "Black",  cost: 12, rgb: [0.14, 0.15, 0.18] },
    { id: "white",  name: "White",  cost: 4,  rgb: [0.97, 0.97, 0.99] },
    { id: "pink",   name: "Pink",   cost: 5,  rgb: [0.98, 0.52, 0.76] },
    { id: "lime",   name: "Lime",   cost: 5,  rgb: [0.70, 0.92, 0.20] },
    { id: "teal",   name: "Teal",   cost: 6,  rgb: [0.16, 0.74, 0.72] },
    { id: "navy",   name: "Navy",   cost: 9,  rgb: [0.14, 0.20, 0.44] }
  ];
  var FINISHES = [
    { id: "matte",    name: "Matte",     cost: 0 },
    { id: "gloss",    name: "Glossy",    cost: 8 },
    { id: "metal",    name: "Metallic",  cost: 40 },
    { id: "wire",     name: "Wireframe", cost: 20 },
    { id: "neon",     name: "Neon",      cost: 30 },
    { id: "rainbow",  name: "Rainbow",   cost: 50 },
    { id: "crystal",  name: "Crystal",   cost: 200 }
  ];
  var OUTLINES = [
    { id: "orange",  name: "Orange", cost: 0, hex: null },            /* Blender's */
    { id: "oblue",   name: "Blue",   cost: 4, hex: "#2f7cf6" },
    { id: "owhite",  name: "White",  cost: 4, hex: "#f4f6fb" },
    { id: "opink",   name: "Pink",   cost: 6, hex: "#ff5fb8" },
    { id: "onone",   name: "None",   cost: 3, hex: "" }
  ];
  var FACES = [
    { id: "smile",   name: "Smile",  cost: 0, glyph: ":)" },
    { id: "happy",   name: "Happy",  cost: 9, glyph: "^‿^" },
    { id: "sleepy",  name: "Sleepy", cost: 9, glyph: "-_-" },
    { id: "cool",    name: "Cool",   cost: 18, glyph: "B)" },
    { id: "cat",     name: "Cat",    cost: 18, glyph: "=^.^=" },
    { id: "smug",    name: "Smug",   cost: 50, glyph: "¬‿¬" },
    { id: "tiny",    name: "Tiny",   cost: 35, glyph: "·ᴗ·" },
    { id: "blank",   name: "Blank",  cost: 6, glyph: "" }
  ];
  var EXTRAS = [
    { id: "trail",    name: "Trail",        cost: 15 },
    { id: "sparkle",  name: "Sparkles",     cost: 18 },
    { id: "hat",      name: "Party hat",    cost: 12 },
    { id: "boots",    name: "Spring boots", cost: 30, note: "higher jumps" },
    { id: "sling2",   name: "Second sling", cost: 38, note: "two air slings" }
  ];
  var RAINBOW = [[0.95,0.30,0.30],[0.98,0.60,0.15],[0.95,0.85,0.20],[0.25,0.80,0.45],[0.25,0.55,0.98],[0.65,0.35,0.95]];

  var STORE_KEY = "swl-cube";
  var save = { wallet: 0, owned: ["grey", "matte", "orange", "smile"], colour: "grey", finish: "matte", outline: "orange", face: "smile", extras: [], level: 1, runShots: 0, finale: false, escapes: 0 };
  try {
    var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (raw && typeof raw === "object") {
      save.wallet = Math.max(0, raw.wallet | 0);
      save.owned = Array.isArray(raw.owned) ? raw.owned : save.owned;
      save.colour = typeof raw.colour === "string" ? raw.colour : save.colour;
      save.finish = typeof raw.finish === "string" ? raw.finish : save.finish;
      save.outline = typeof raw.outline === "string" ? raw.outline : save.outline;
      save.face = typeof raw.face === "string" ? raw.face : save.face;
      save.extras = Array.isArray(raw.extras) ? raw.extras : [];
      save.level = Math.min(LEVELS, Math.max(1, raw.level | 0) || 1);
      save.runShots = Math.max(0, raw.runShots | 0);
      save.finale = !!raw.finale;
      save.escapes = Math.max(0, raw.escapes | 0);
    }
  } catch (e) {}
  function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (e) {} }
  function owns(id) { return save.owned.indexOf(id) >= 0; }
  function colourOf(id) { for (var i = 0; i < COLOURS.length; i++) if (COLOURS[i].id === id) return COLOURS[i]; return COLOURS[0]; }
  ["grey", "matte", "orange", "smile"].forEach(function (id) { if (!owns(id)) save.owned.push(id); });
  if (!owns(save.colour)) save.colour = "grey";
  if (!owns(save.finish)) save.finish = "matte";
  if (!owns(save.outline)) save.outline = "orange";
  if (!owns(save.face)) save.face = "smile";
  save.extras = save.extras.filter(owns);
  function outlineHex() {
    for (var i = 0; i < OUTLINES.length; i++) if (OUTLINES[i].id === save.outline) return OUTLINES[i].hex === null ? col.select : OUTLINES[i].hex;
    return col.select;
  }
  function has(extra) { return save.extras.indexOf(extra) >= 0; }

  function hex(rgb) {
    return "#" + rgb.map(function (c) { var s = Math.round(c * 255).toString(16); return s.length < 2 ? "0" + s : s; }).join("");
  }

  function buildShop() {
    if (!shopEl) return;
    var html =
      '<div class="shop__head"><span>Cube shop</span>' +
      '<span class="shop__wallet"><span class="shop__coin" aria-hidden="true"></span> <b data-wallet>' + save.wallet + '</b> coins</span></div>';
    var group = function (label, items, kind) {
      html += '<details class="bl__panel"' + (kind === "colour" || kind === "finish" ? " open" : "") + '><summary>' + label + '</summary><div class="shop__row shop__row--' + kind + '" role="group" aria-label="' + label + '">';
      items.forEach(function (it) {
        var sw;
        if (kind === "colour")       sw = '<span class="shop__swatch" style="--sw:' + hex(it.rgb) + '" aria-hidden="true"></span>';
        else if (kind === "outline") sw = '<span class="shop__swatch shop__swatch--ring" style="--sw:' + (it.hex === null ? "#e8791c" : it.hex || "transparent") + '" aria-hidden="true"></span>';
        else if (kind === "face")    sw = '<span class="shop__swatch shop__swatch--glyph" aria-hidden="true">' + it.glyph + '</span>';
        else                         sw = '<span class="shop__swatch shop__swatch--' + it.id + '" aria-hidden="true"></span>';
        html += '<button type="button" class="shop__item" data-kind="' + kind + '" data-item="' + it.id + '" data-cost="' + it.cost + '"' +
                (it.note ? ' title="' + it.note + '"' : "") + '>' +
                sw + '<span class="shop__name">' + it.name + '</span><span class="shop__cost"></span></button>';
      });
      html += "</div></details>";
    };
    group("Colour", COLOURS, "colour");
    group("Finish", FINISHES, "finish");
    group("Outline", OUTLINES, "outline");
    group("Face", FACES, "face");
    group("Extras", EXTRAS, "extra");
    shopEl.innerHTML = html;
    shopEl.hidden = false;
    shopEl.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-item]"); if (!btn) return;
      var id = btn.getAttribute("data-item"), kind = btn.getAttribute("data-kind"), cost = +btn.getAttribute("data-cost");
      if (!owns(id)) {
        if (save.wallet < cost) { btn.classList.remove("is-shake"); void btn.offsetWidth; btn.classList.add("is-shake"); return; }
        save.wallet -= cost; save.owned.push(id);
      }
      if (kind === "extra") { var k = save.extras.indexOf(id); if (k >= 0) save.extras.splice(k, 1); else save.extras.push(id); }
      else save[kind] = id;
      persist(); refreshShop(); draw();
    });
    refreshShop();
  }
  function refreshShop() {
    if (!shopEl) return;
    var w = shopEl.querySelector("[data-wallet]"); if (w) w.textContent = String(save.wallet);
    if (out.wallet) out.wallet.textContent = String(save.wallet);
    Array.prototype.forEach.call(shopEl.querySelectorAll("[data-item]"), function (btn) {
      var id = btn.getAttribute("data-item"), kind = btn.getAttribute("data-kind"), cost = +btn.getAttribute("data-cost");
      var on = kind === "extra" ? save.extras.indexOf(id) >= 0 : save[kind] === id;
      var state = owns(id) ? "owned" : save.wallet >= cost ? "buy" : "locked";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("data-state", state);
      btn.querySelector(".shop__cost").innerHTML = owns(id) ? (on ? "on" : "") : '<span class="shop__coin" aria-hidden="true"></span>' + cost;
      btn.setAttribute("aria-label", btn.querySelector(".shop__name").textContent + (owns(id) ? "" : ", " + cost + " coins" + (state === "locked" ? ", not enough coins" : "")));
    });
  }

  /* --- state -------------------------------------------------------------- */

  var levelT = 0, nagged = false, slowed = false, landCool = 0;
  var boxes, p, v, q, w, sleeping, sleepT, shots, coins, left, won, wonAt, spin = 0, trail = [], jumps = 0, slings = 0;
  var sparks = [], floaters = [], clock = 0, lastCatch = -9, chain = 0;
  var finale = false, finaleT = 0, rockets = [], embers = [];

  function place(at) {
    p = at.slice(); v = [0, 0, 0]; q = [1, 0, 0, 0]; w = [0, 0, 0];
    sleeping = true; sleepT = 0; trail = []; jumps = 0; slings = 0;
  }

  /* glitter: a burst of little stars that drift, fall a little and fade */
  function glitter(at, n, gold, soft) {
    for (var i = 0; i < n; i++) {
      var th = Math.random() * Math.PI * 2, ph = Math.acos(rnd(-1, 1)), sp = soft ? rnd(0.2, 0.8) : rnd(1.2, 3.6);
      sparks.push({
        p: at.slice(),
        v: [Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp + (soft ? 0.4 : 1.6), Math.sin(ph) * Math.sin(th) * sp],
        life: rnd(0.45, 0.95), t: 0, r: rnd(0.045, 0.11), tw: rnd(6, 14), gold: gold ? Math.random() < 0.7 : false, cyan: gold === "gem"
      });
    }
    if (sparks.length > 400) sparks.splice(0, sparks.length - 400);
  }
  function collect(c) {
    c.taken = true;
    var value = c.gem ? GEM_VALUE : 1;
    if (!c.gem) left--;
    /* a combo: catches inside the window pay a growing bonus */
    chain = (clock - lastCatch < COMBO_WINDOW) ? chain + 1 : 1;
    lastCatch = clock;
    var bonus = chain >= 2 ? chain - 1 : 0;
    save.wallet += value + bonus; persist(); refreshShop();
    glitter(c.p, c.gem ? 44 : 28, c.gem ? "gem" : true);
    if (c.gem) sfx.gem(); else sfx.coin(chain);
    floaters.push({ p: c.p.slice(), t: 0, text: "+" + value, gem: !!c.gem });
    if (bonus) floaters.push({ p: [c.p[0], c.p[1] + 0.45, c.p[2]], t: -0.15, text: "combo x" + chain + "  +" + bonus, combo: true });
  }
  /* --- sound -------------------------------------------------------------
     Jumps: six short clips cut from one recording, the two longer ones for
     the hop from rest, four quick pops for the air jump. Coins: two takes of
     a pickup, pitched up as a combo grows; the blue gem has its own. Web Audio,
     created on the first pointer or key press (browsers only allow sound
     after a gesture); a clip never plays twice in a row and gets a slight
     random pitch. Slings (from rest or in the air) have their own three clips.
     Muting is remembered per browser. */
  var sfx = (function () {
    var dir = (document.body.getAttribute("data-base") || "") + "assets/audio/cubois-escape/";
    var ac = null, bufs = {}, last = "", muted = false;
    try { muted = localStorage.getItem("swl-cube-mute") === "1"; } catch (e) {}
    var NAMES = ["jump-1", "jump-2", "jump-3", "jump-4", "jump-5", "jump-6", "coin-1", "coin-2", "samla", "start", "sling-1", "sling-2", "sling-3", "gem", "land", "finish", "slow", "level-1", "level-3", "level-5", "level-6", "level-10", "game-finished"];
    function load(n) {
      fetch(dir + n + ".mp3")
        .then(function (r) { return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (ok, no) { ac.decodeAudioData(b, ok, no); }); })
        .then(function (d) { bufs[n] = d; if (n === greetClip) flush(); })
        .catch(function () {});
    }
    /* The context is made and the clips decoded as the page loads, so the
       very first jump already has its sound; it starts out suspended and the
       first press in the game resumes it. */
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { try { ac = new AC(); NAMES.forEach(load); } catch (e) { ac = null; } }
    function wake() {
      if (!ac) return;
      if (ac.state === "suspended") { var r = ac.resume(); if (r && r.then) r.then(flush, function () {}); }
      else flush();
    }
    /* The voice line of the level the page opens on (level 1's hello, or the
       line of a saved level 3, 5, 6 or 10) waits for sound to be allowed: if
       the browser still blocks it, it plays on the player's first press. */
    var greetWait = false, greetClip = null;
    function lineOf(n) { return n === 1 || n === 3 || n === 5 || n === 6 || n === 10 ? "level-" + n : null; }
    function flush() {
      if (!greetWait || !ac || !greetClip || !bufs[greetClip] || ac.state !== "running") return;
      greetWait = false;
      play([greetClip], 1, 0.7, true);
    }
    /* Voice lines run through an analyser so Cuboi can mouth them: talk()
       is the clip's loudness right now, 0..1, smoothed for the face. */
    var VOICE = /^(samla|slow|level-|game-finished|start)/, ear = null, earBuf = null, talking = 0, mouth = 0;
    function talk() {
      if (!ear || !talking) { mouth *= 0.8; return mouth < 0.01 ? 0 : mouth; }
      ear.getFloatTimeDomainData(earBuf);
      var sum = 0;
      for (var i = 0; i < earBuf.length; i++) sum += earBuf[i] * earBuf[i];
      var level = Math.min(1, Math.sqrt(sum / earBuf.length) * 6);
      mouth += (level - mouth) * (level > mouth ? 0.6 : 0.3);
      return mouth;
    }
    function play(set, rate, vol, exact) {
      if (muted) return;
      wake();
      if (!ac) return;
      var ready = set.filter(function (n) { return bufs[n] && n !== last; });
      if (!ready.length) ready = set.filter(function (n) { return bufs[n]; });
      if (!ready.length) return;
      var n = ready[Math.floor(Math.random() * ready.length)]; last = n;
      var src = ac.createBufferSource(), gain = ac.createGain();
      src.buffer = bufs[n];
      src.playbackRate.value = (rate || 1) * (exact ? 1 : 0.94 + Math.random() * 0.12);
      gain.gain.value = vol || 0.55;
      src.connect(gain); gain.connect(ac.destination);
      if (VOICE.test(n)) {
        if (!ear) { ear = ac.createAnalyser(); ear.fftSize = 1024; earBuf = new Float32Array(ear.fftSize); }
        src.connect(ear);
        talking++;
        src.onended = function () { talking = Math.max(0, talking - 1); };
      }
      src.start();
    }
    function setMuted(m) {
      muted = m;
      try { localStorage.setItem("swl-cube-mute", m ? "1" : "0"); } catch (e) {}
      musicSync();
    }
    /* --- background music: a looping track that starts with the player's
       first press (browsers allow no sound before), pauses while the game is
       off screen or the tab is hidden, follows the mute button, and dips
       under Cuboi's voice lines so he can be heard. */
    var music = null, musicOn = false, inView = true, MUSIC_VOL = 0.20;
    /* the finale's party: the same track 50% louder and 20% faster (pitch rises with it) */
    var partying = false;
    function musicVol() { return partying ? MUSIC_VOL * 1.5 : MUSIC_VOL; }
    function musicRate() {
      if (!music) return;
      music.preservesPitch = music.mozPreservesPitch = music.webkitPreservesPitch = false;
      music.playbackRate = partying ? 1.2 : 1;
    }
    function musicSync() {
      if (!music) return;
      var should = musicOn && !muted && inView && !document.hidden;
      if (should && music.paused) { var r = music.play(); if (r && r.catch) r.catch(function () {}); }
      else if (!should && !music.paused) music.pause();
    }
    function startMusic() {
      if (musicOn) return;
      musicOn = true;
      if (!music) {
        try { music = new Audio(dir + "music.mp3"); } catch (e) { return; }
        music.loop = true; music.preload = "auto"; music.volume = musicVol(); musicRate();
        setInterval(function () {
          if (!music || music.paused) return;
          var target = talking ? musicVol() * 0.4 : musicVol();
          music.volume = Math.max(0, Math.min(1, music.volume + (target - music.volume) * 0.35));
        }, 60);
      }
      musicSync();
    }
    return { wake: wake, talk: talk, startMusic: startMusic,
             party: function (on) { partying = !!on; musicRate(); },
             inView: function (v) { inView = v; musicSync(); }, mouthNow: function () { return mouth; }, muted: function () { return muted; }, setMuted: setMuted, hop: function () { play(["jump-5", "jump-6"]); },
             air: function () { play(["jump-1", "jump-2", "jump-3", "jump-4"]); },
             sling: function () { play(["sling-1", "sling-2", "sling-3"]); },
             nag: function () { play(["samla"], 1, 0.7, true); },
             slow: function () { play(["slow"], 1, 0.7, true); },
             /* a voice line as some levels begin */
             level: function (n) { if (n !== 1 && lineOf(n)) play([lineOf(n)], 1, 0.7, true); },
             /* the intro jingle with the splash card: browsers block sound until
                the visitor has interacted with the page, so if the context cannot
                start within a moment it is skipped rather than played late */
             greet: function (n) { greetClip = lineOf(n || 1); if (muted || !greetClip) return; greetWait = true; flush(); },
             cancelGreet: function () { greetWait = false; },
             intro: function () {
               if (muted || !ac) return;
               var t0 = Date.now();
               (function tryIt() {
                 if (bufs.start && ac.state === "running") { play(["start"], 1, 0.6, true); return; }
                 if (ac.state === "suspended") { try { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
                 if (Date.now() - t0 < 800) setTimeout(tryIt, 50);
               })();
             },
             coin: function (chain) { play(["coin-1", "coin-2"], 1 + 0.06 * Math.min(chain - 1, 8), 0.45); },
             gem: function () { play(["gem"], 1, 0.6, true); },
             finish: function () { play(["finish"], 1, 0.7, true); },
             gameDone: function () { play(["game-finished"], 1, 0.7, true); },
             land: function (s) { play(["land"], 1, 0.12 + 0.33 * s); } };
  })();

  /* From rest: a straight hop, and the air jump is still available after it.
     In flight: one extra kick per shot. */
  function jump() {
    if (won || drag || finale) return;
    var kick = has("boots") ? 6.6 : 5.2;
    if (sleeping) { sleeping = false; sleepT = 0; jumps = 1; slings = has("sling2") ? 2 : 1; v = [0, kick, 0]; sfx.hop(); }
    else { if (jumps <= 0) return; jumps--; v[1] = Math.max(v[1], 0) + kick; sfx.air(); }
    glitter([p[0], p[1] - HALF, p[2]], 14, false);
    start();
  }
  /* --- the finale: Cuboi is out. Night sky, fireworks, a dance. -------------- */
  function startFinale() {
    finale = true; finaleT = 0; rockets = []; embers = [];
    won = false; sleeping = true; v = [0, 0, 0]; w = [0, 0, 0];
    boxes = STATIC.slice(); coins = []; left = 0;
    p = [0, HALF, 0]; q = [1, 0, 0, 0];
    if (!save.finale) { save.finale = true; save.escapes++; }
    sfx.party(true);
    persist(); start();
  }
  /* the finale's way out: a button, so a stray click in the party does not end it */
  var againBtn = null;
  function showAgain(on) {
    if (on && !againBtn) {
      againBtn = document.createElement("button");
      againBtn.type = "button"; againBtn.className = "sim__btn cs-again";
      againBtn.textContent = "Play again";
      againBtn.addEventListener("click", function () { newRun(); update(draw()); });
      canvas.parentNode.appendChild(againBtn);
    }
    if (againBtn) againBtn.hidden = !on;
  }
  function newRun() {
    finale = false; save.finale = false; save.runShots = 0;
    sfx.party(false); showAgain(false);
    loadLevel(1);
    sfx.greet(1);
  }

  function loadLevel(n) {
    var lv = n === 1 ? LEVEL_ONE : genLevel(n);
    if (sfx) sfx.cancelGreet();   /* a level change drops a line still waiting for sound */
    boxes = STATIC.concat(lv.blocks);
    coins = lv.coins.map(function (c) { return { p: c, taken: false, t: 0 }; });
    if (lv.gem) coins.push({ p: lv.gem, taken: false, t: 0, gem: true });
    left = lv.coins.length;
    lastCatch = -9; chain = 0;
    shots = 0; won = false; wonAt = 0; levelT = 0; nagged = false; slowed = false;
    place(PAD);
    save.level = n; persist();
  }
  loadLevel(save.level);

  /* --- physics ------------------------------------------------------------ */

  function impulse(J, r) {
    v = add(v, mul(J, 1 / MASS));
    w = add(w, mul(cross(r, J), 1 / INERTIA));
  }

  /* a contact: r = lever arm from the cube centre, n = direction to push the
     cube out, d = penetration depth */
  function contacts() {
    var list = [], wv = boxVerts(p, [HALF, HALF, HALF], q);
    boxes.forEach(function (b) {
      /* cube corners inside the box */
      wv.forEach(function (x) {
        var d = sub(x, b.c), pen = [b.h[0]-Math.abs(d[0]), b.h[1]-Math.abs(d[1]), b.h[2]-Math.abs(d[2])];
        if (pen[0] <= 0 || pen[1] <= 0 || pen[2] <= 0) return;
        var k = pen[0] < pen[1] ? (pen[0] < pen[2] ? 0 : 2) : (pen[1] < pen[2] ? 1 : 2);
        var n = [0, 0, 0]; n[k] = d[k] >= 0 ? 1 : -1;
        list.push({ r: sub(x, p), n: n, d: pen[k], e: b.wall ? WALL_REST : REST });
      });
      if (b.floor || b.hidden) return;
      /* box corners inside the cube */
      boxVerts(b.c, b.h, null).forEach(function (x) {
        var l = unrotate(q, sub(x, p));
        var pen = [HALF-Math.abs(l[0]), HALF-Math.abs(l[1]), HALF-Math.abs(l[2])];
        if (pen[0] <= 0 || pen[1] <= 0 || pen[2] <= 0) return;
        var k = pen[0] < pen[1] ? (pen[0] < pen[2] ? 0 : 2) : (pen[1] < pen[2] ? 1 : 2);
        var m = [0, 0, 0]; m[k] = l[k] >= 0 ? 1 : -1;
        /* the corner came in through that face: push the cube the other way */
        list.push({ r: sub(x, p), n: mul(rotate(q, m), -1), d: pen[k], e: b.wall ? WALL_REST : REST });
      });
    });
    return list;
  }

  function resolve(c, first) {
    var rv = add(v, cross(w, c.r)), vn = dot(rv, c.n);
    if (vn >= 0) return;
    var rn = cross(c.r, c.n), den = 1/MASS + dot(rn, rn)/INERTIA;
    var e = (first && vn < (c.e > REST ? -0.4 : -1.2)) ? c.e : 0;
    var j = -(1 + e) * vn / den;
    impulse(mul(c.n, j), c.r);
    /* Coulomb friction against the post-impulse tangential velocity */
    rv = add(v, cross(w, c.r));
    var vt = sub(rv, mul(c.n, dot(rv, c.n))), m = len(vt);
    if (m < 1e-6) return;
    var t = mul(vt, 1 / m), rt = cross(c.r, t), dt = 1/MASS + dot(rt, rt)/INERTIA;
    impulse(mul(t, -Math.min(m / dt, MU * j)), c.r);
  }

  function substep(h) {
    v[1] += G * h;
    v = mul(v, 0.9995); w = mul(w, 0.998);     /* a breath of air drag */
    p = add(p, mul(v, h));
    q = qstep(q, w, h);

    var cs = contacts();
    /* landing sound: the hardest downward hit on an upward-facing surface,
       loud in proportion, with a short cool-down so a tumble does not rattle */
    landCool -= h;
    var hit = 0;
    cs.forEach(function (c) {
      if (c.n[1] < 0.5) return;
      var vn = -dot(add(v, cross(w, c.r)), c.n);
      if (vn > hit) hit = vn;
    });
    if (hit > 1.4 && landCool <= 0) { landCool = 0.15; sfx.land(Math.min(1, (hit - 1.4) / 5)); }
    for (var it = 0; it < 4; it++) for (var i = 0; i < cs.length; i++) resolve(cs[i], it === 0);
    /* positional correction: the deepest push per axis, not the sum */
    var corr = [0, 0, 0];
    cs.forEach(function (c) {
      var d = Math.max(0, c.d - 0.004);
      for (var k = 0; k < 3; k++) { var x = c.n[k] * d; if (Math.abs(x) > Math.abs(corr[k])) corr[k] = x; }
    });
    p = add(p, mul(corr, 0.6));

    if (cs.length && len(v) < 0.12 && len(w) < 0.25) sleepT += h; else sleepT = 0;
    if (sleepT > 0.35) { sleeping = true; v = [0, 0, 0]; w = [0, 0, 0]; }
  }

  function step(dt) {
    if (!sleeping) {
      var h = 1 / 240;
      while (dt > 0) { var s = Math.min(h, dt); substep(s); dt -= s; if (sleeping) break; }
      coins.forEach(function (c) { if (!c.taken && len(sub(p, c.p)) < (c.gem ? GEM_PICK : PICK_R)) collect(c); });
      if (!left && !won) { won = true; wonAt = 0; if (save.level >= LEVELS) sfx.gameDone(); else sfx.finish(); }
      if (p[1] < -6) place(PAD);                 /* over the rim and gone */
      if (has("trail")) { trail.push(p.slice()); if (trail.length > 48) trail.shift(); }
      if (has("sparkle") && len(v) > 1.5) glitter([p[0] + rnd(-HALF, HALF), p[1] + rnd(-HALF, HALF), p[2] + rnd(-HALF, HALF)], 1, true, true);
    }
    clock += dt;
    coins.forEach(function (c) { if (c.taken && c.t < 1) c.t = Math.min(1, c.t + dt * 5); });
    for (var i = sparks.length - 1; i >= 0; i--) {
      var k = sparks[i]; k.t += dt;
      if (k.t >= k.life) { sparks.splice(i, 1); continue; }
      k.v[1] -= 5 * dt; k.v = mul(k.v, 1 - 1.8 * dt);
      k.p = add(k.p, mul(k.v, dt));
    }
    for (i = floaters.length - 1; i >= 0; i--) { floaters[i].t += dt; if (floaters[i].t > 1.0) floaters.splice(i, 1); }
    if (won) { wonAt += dt; if (wonAt > 2.2) { if (save.level >= LEVELS) startFinale(); else { loadLevel(save.level + 1); sfx.level(save.level); } } }
  }

  /* --- viewport ------------------------------------------------------------
     A perspective camera over the near-left corner, where the pad is, looking
     into the level; heights read as heights, not as depth. */

  var css = getComputedStyle(document.documentElement);
  var light, col, BASE, GEM_BASE;

  /* Read the palette out of the page. Called again when the visitor changes
     the theme, so the viewport follows the site instead of the load-time
     guess. Everything drawn here goes through these four. */
  function readTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    light = t !== "dark" && t !== "disco";
    col = {
      text:      css.getPropertyValue("--text").trim()     || "#f0f2f6",
      dim:       css.getPropertyValue("--text-dim").trim() || "#9aa1af",
      accent:    css.getPropertyValue("--accent").trim()   || "#5aa0ff",
      bg:        css.getPropertyValue("--bg").trim()       || "#0a0b0f",
      grid:      light ? "rgba(40, 50, 80, 0.14)" : "rgba(140, 150, 170, 0.18)",
      gridMajor: light ? "rgba(40, 50, 80, 0.26)" : "rgba(140, 150, 170, 0.32)",
      axisX:     light ? "#d8283f" : "#ff3352",
      axisZ:     light ? "#5aa000" : "#8bdc00",
      select:    light ? "#e8791c" : "#ffa028",
      coin:      light ? "#e9a820" : "#ffc233",
      coinEdge:  light ? "#a8720a" : "#c8901a",
      shadow:    light ? "rgba(0, 0, 0, 0.22)" : "rgba(0, 0, 0, 0.45)",
      pin:       light ? "rgba(168, 114, 10, 0.55)" : "rgba(255, 194, 51, 0.5)",
      gemEdge:   light ? "#0b6f8a" : "#9be9ff",
      gemPin:    light ? "rgba(11, 111, 138, 0.55)" : "rgba(155, 233, 255, 0.5)"
    };
    BASE = light ? [0.74, 0.74, 0.77] : [0.80, 0.80, 0.82];
    GEM_BASE = light ? [0.30, 0.78, 1.0] : [0.45, 0.88, 1.0];
  }
  readTheme();
  document.addEventListener("swl-theme", function () { readTheme(); if (!running) draw(); });
  var LIGHT = norm([-0.45, 0.85, 0.6]);

  var W = 0, H = 0, dpr = 1, F = 500;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    F = Math.min(W, H) * 1.17;
  }

  /* Blender's axis gizmo, top right: turns with the camera, drags to orbit,
     and a click on a ball looks along that axis. Named the Blender way, so Z
     is up and Y runs along the green line. No ball under the floor: the
     camera does not go there. */
  var gizmo = root.querySelector("[data-sim-gizmo]"), gctx = gizmo && gizmo.getContext("2d");
  var AXES = [
    { d: [1, 0, 0],  c: "#e8384f", name: "X", yaw: -Math.PI / 2 }, { d: [-1, 0, 0], c: "#e8384f", yaw: Math.PI / 2 },
    { d: [0, 0, -1], c: "#6ea31a", name: "Y", yaw: Math.PI },      { d: [0, 0, 1],  c: "#6ea31a", yaw: 0 },
    { d: [0, 1, 0],  c: "#2f7fe0", name: "Z", top: true }
  ];
  function gizmoBalls() {
    return AXES.map(function (a) { var t = view(a.d); return { a: a, x: 80 + t[0] * 58, y: 80 - t[1] * 58, z: t[2] }; })
               .sort(function (m, n) { return m.z - n.z; });
  }
  function drawGizmo() {
    if (!gctx) return;
    gctx.clearRect(0, 0, 160, 160);
    gctx.textAlign = "center"; gctx.textBaseline = "middle"; gctx.font = "700 20px system-ui, sans-serif";
    gizmoBalls().forEach(function (b) {
      gctx.strokeStyle = gctx.fillStyle = b.a.c; gctx.lineWidth = 4;
      if (b.a.name) { gctx.beginPath(); gctx.moveTo(80, 80); gctx.lineTo(b.x, b.y); gctx.stroke(); }
      gctx.beginPath(); gctx.arc(b.x, b.y, b.a.name ? 17 : 14, 0, Math.PI * 2);
      if (b.a.name) { gctx.fill(); gctx.fillStyle = "#fff"; gctx.fillText(b.a.name, b.x, b.y + 1); }
      else { gctx.globalAlpha = 0.25; gctx.fill(); gctx.globalAlpha = 1; gctx.lineWidth = 3; gctx.stroke(); }
    });
  }
  function lookAlong(a) {
    if (a.top) { camTo.pitch = PITCH_MAX; start(); return; }
    var turn = (a.yaw - camTo.yaw) % (Math.PI * 2);                 /* the short way round */
    if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2;
    camTo.yaw += turn; camTo.pitch = PITCH_MIN; start();
  }
  if (gizmo) {
    var grab = null;
    gizmo.addEventListener("pointerdown", function (e) {
      e.preventDefault(); grab = { x: e.clientX, y: e.clientY, far: 0 };
      try { gizmo.setPointerCapture(e.pointerId); } catch (err) {}
    });
    gizmo.addEventListener("pointermove", function (e) {
      if (!grab) return;
      var dx = e.clientX - grab.x, dy = e.clientY - grab.y;
      grab.far += Math.abs(dx) + Math.abs(dy); grab.x = e.clientX; grab.y = e.clientY;
      if (grab.far > 4) { orbit(dx * 0.015, dy * 0.012, true); if (!running) draw(); }
    });
    gizmo.addEventListener("pointerup", function (e) {
      var g = grab; grab = null; if (!g || g.far > 4) return;
      var r = gizmo.getBoundingClientRect(), x = (e.clientX - r.left) * 160 / r.width, y = (e.clientY - r.top) * 160 / r.height;
      var hit = gizmoBalls().filter(function (b) { return Math.hypot(b.x - x, b.y - y) < 22; }).pop();   /* nearest the eye */
      if (hit) lookAlong(hit.a);
    });
    gizmo.addEventListener("pointercancel", function () { grab = null; });
  }

  var DIST = 13.5, PITCH_MIN = 0.22, PITCH_MAX = 1.25;
  var cam = { yaw: -0.55, pitch: 0.62 }, camTo = { yaw: -0.55, pitch: 0.62 };
  var cy, sy, cp, sp, TO_CAM, EYE, EYE_V, E_R, E_U;
  function setCamera() {
    cy = Math.cos(cam.yaw); sy = Math.sin(cam.yaw); cp = Math.cos(cam.pitch); sp = Math.sin(cam.pitch);
    TO_CAM = norm([-cp*sy, sp, cp*cy]);            /* world direction toward the eye */
    EYE = add(mul(TO_CAM, DIST), [0, 0.9, 0]);      /* the camera, in world space */
    EYE_V = view(EYE);
    E_R = [cy, 0, sy]; E_U = [sy, 0, -cy];          /* ground directions: screen right, screen up */
    drawGizmo();
  }
  function view(a) {
    var x1 = a[0]*cy + a[2]*sy, z1 = -a[0]*sy + a[2]*cy;
    return [x1, a[1]*cp - z1*sp, a[1]*sp + z1*cp];
  }
  function project(a) {
    var t = view(a), d = Math.max(0.5, EYE_V[2] - t[2]);
    return [W/2 + (t[0] - EYE_V[0]) * F / d, H*0.5 - (t[1] - EYE_V[1]) * F / d];
  }
  function orbit(dyaw, dpitch, snap) {
    camTo.yaw += dyaw;
    camTo.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, camTo.pitch + dpitch));
    if (snap) { cam.yaw = camTo.yaw; cam.pitch = camTo.pitch; setCamera(); }
    start();
  }
  setCamera();

  function poly(pts, fill, stroke, width) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1; ctx.lineJoin = "round"; ctx.stroke(); }
  }
  function line(a, b, color, width, dash) {
    var pa = project(a), pb = project(b);
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]);
    ctx.strokeStyle = color; ctx.lineWidth = width || 1; ctx.setLineDash(dash || []);
    ctx.stroke(); ctx.setLineDash([]);
  }
  function shade(n, base, at, gloss) {
    var d = Math.max(0, dot(n, LIGHT));
    var k = (light ? 0.52 : 0.40) + (light ? 0.50 : 0.62) * d;
    if (gloss === 2) k = k * 0.8 + 0.25 * Math.pow(d, 3);        /* metal: darker, harder falloff */
    var r = base[0]*k, g = base[1]*k, b = base[2]*k + 0.02;
    if (gloss) {
      var hv = norm(add(LIGHT, norm(sub(EYE, at))));
      var s = gloss === 2 ? Math.pow(Math.max(0, dot(n, hv)), 10) * 0.55 : Math.pow(Math.max(0, dot(n, hv)), 28) * 0.7;
      r += s; g += s; b += s;
    }
    return "rgb(" + Math.round(Math.min(1, r)*255) + "," + Math.round(Math.min(1, g)*255) + "," + Math.round(Math.min(1, b)*255) + ")";
  }

  /* A box: front faces only (convex, so they never overlap each other), an
     optional selection outline on the silhouette edges. */
  function drawBox(wv, base, outline, finish) {
    if (finish === "crystal") return drawCrystal(wv, base, outline);
    var pts = wv.map(project), facing = [], wire = finish === "wire", neon = finish === "neon";
    CUBE_FACES.forEach(function (f, fi) {
      var n = norm(cross(sub(wv[f[3]], wv[f[0]]), sub(wv[f[1]], wv[f[0]])));
      facing[fi] = dot(n, sub(EYE, wv[f[0]])) > 0;
      if (!facing[fi]) return;
      var b = finish === "rainbow" ? RAINBOW[fi] : base;
      var fill = shade(n, b, wv[f[0]], finish === "gloss" || finish === "rainbow" ? 1 : finish === "metal" ? 2 : 0);
      if (wire || neon) { ctx.save(); ctx.globalAlpha = wire ? 0.16 : 0.3; poly(f.map(function (i) { return pts[i]; }), fill, null); ctx.restore(); }
      else poly(f.map(function (i) { return pts[i]; }), fill, fill, 0.75);
    });
    if (wire || neon) {
      ctx.save();
      if (neon) { ctx.shadowColor = hex(base); ctx.shadowBlur = 14; }
      ctx.beginPath();
      CUBE_EDGES.forEach(function (e) { ctx.moveTo(pts[e[0]][0], pts[e[0]][1]); ctx.lineTo(pts[e[1]][0], pts[e[1]][1]); });
      ctx.strokeStyle = hex(base); ctx.lineWidth = neon ? 2 : 1.4; ctx.lineJoin = "round"; ctx.stroke();
      if (neon) ctx.stroke();
      ctx.restore();
    }
    if (!outline) return facing;
    silhouette(pts, facing);
    ctx.strokeStyle = outline; ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
    return facing;
  }

  /* Crystal: a cut gem you can see into. The back faces show faintly through
     the front ones; each front face is split into four facets from its centre
     that catch the light differently; a glint sweeps the faces in turn; the
     edges glow ice-white. */
  function drawCrystal(wv, base, outline) {
    var pts = wv.map(project), facing = [], normals = [];
    var tint = [0.55 + base[0] * 0.45, 0.62 + base[1] * 0.38, 0.72 + base[2] * 0.28];
    var t = performance.now() / 1000;
    var rgba = function (c, a) { return "rgba(" + Math.round(Math.min(1, c[0]) * 255) + "," + Math.round(Math.min(1, c[1]) * 255) + "," + Math.round(Math.min(1, c[2]) * 255) + "," + a + ")"; };
    CUBE_FACES.forEach(function (f, fi) {
      var n = norm(cross(sub(wv[f[3]], wv[f[0]]), sub(wv[f[1]], wv[f[0]])));
      normals[fi] = n;
      facing[fi] = dot(n, sub(EYE, wv[f[0]])) > 0;
    });
    ctx.save();
    /* the far side, seen through the near one */
    CUBE_FACES.forEach(function (f, fi) {
      if (facing[fi]) return;
      poly(f.map(function (i) { return pts[i]; }), rgba(tint, 0.16), rgba([1, 1, 1], 0.22), 0.8);
    });
    CUBE_FACES.forEach(function (f, fi) {
      if (!facing[fi]) return;
      var n = normals[fi], d = Math.max(0, dot(n, LIGHT));
      var mid = [0, 0, 0];
      f.forEach(function (i) { mid = add(mid, mul(wv[i], 0.25)); });
      var pm = project(mid);
      var hv = norm(add(LIGHT, norm(sub(EYE, mid))));
      var spec = Math.pow(Math.max(0, dot(n, hv)), 20);
      /* four facets: each tilts its normal toward its own edge */
      for (var k = 0; k < 4; k++) {
        var a = wv[f[k]], b = wv[f[(k + 1) % 4]];
        var edgeMid = mul(add(a, b), 0.5);
        var tilt = norm(add(n, mul(norm(sub(edgeMid, mid)), 0.55)));
        var dk = Math.max(0, dot(tilt, LIGHT));
        var lit = 0.35 + 0.5 * dk + 0.6 * Math.pow(Math.max(0, dot(tilt, hv)), 16);
        var col = [tint[0] * lit, tint[1] * lit, tint[2] * lit];
        poly([pm, pts[f[k]], pts[f[(k + 1) % 4]]], rgba(col, 0.42 + 0.18 * dk), rgba([1, 1, 1], 0.28), 0.7);
      }
      /* the glint: a soft sweep that visits the faces one after another */
      var sweep = Math.pow(Math.max(0, Math.sin(t * 1.6 + fi * 1.1)), 12);
      var shine = Math.min(0.7, sweep * 0.55 + spec * 0.5);
      if (shine > 0.02) poly(f.map(function (i) { return pts[i]; }), rgba([1, 1, 1], shine.toFixed(3)), null);
    });
    /* bright edges with a cold glow */
    ctx.shadowColor = "rgba(190, 235, 255, 0.9)"; ctx.shadowBlur = 10;
    ctx.beginPath();
    CUBE_EDGES.forEach(function (e) { ctx.moveTo(pts[e[0]][0], pts[e[0]][1]); ctx.lineTo(pts[e[1]][0], pts[e[1]][1]); });
    ctx.strokeStyle = "rgba(245, 252, 255, 0.85)"; ctx.lineWidth = 1.3; ctx.lineJoin = "round"; ctx.stroke();
    ctx.restore();
    if (outline) {
      silhouette(pts, facing);
      ctx.strokeStyle = outline; ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
    }
    return facing;
  }

  /* --- the face, on the cube's local +z side ------------------------------
     Drawn in the face's own 2D coordinates (u right, v up, both in [-1, 1])
     and mapped through the cube's orientation, so it tumbles with the body.
     Eyes widen with speed and blink now and then at rest. */
  function facePoint(u, v, at) { return project(add(at, rotate(q, [u * HALF * 0.78, v * HALF * 0.78, HALF + 0.004]))); }
  /* faces drawn from pixel art: a square grid laid across the whole face,
     "#" is ink. Rows from `mouth` down are the mouth, swapped for the talking
     mouth (centre `cy`, half-width `w`, `h` as it opens) during a voice line. */
  var PIXEL_FACES = {
    smug: { mouth: 8, cy: -0.5, w: 0.3, h: 0.3, rows: [
      "............",
      "............",
      "............",
      "..####.####.",
      "...#....#...",
      ".....##.....",
      ".....##.....",
      "....####....",
      ".#........#.",
      ".##########.",
      "............",
      "............"
    ] },
    tiny: { mouth: 10, cy: -0.3, w: 0.13, h: 0.12, rows: [
      ".................",
      ".................",
      ".................",
      ".................",
      ".................",
      ".................",
      ".................",
      ".................",
      ".......#.#.......",
      ".................",
      ".......#.#.......",
      ".......###.......",
      ".................",
      ".................",
      ".................",
      ".................",
      "................."
    ] }
  };
  function drawFace(at, facing, rgb) {
    if (!facing[1] || save.face === "blank") return;
    var lum = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
    var ink = lum > 0.42 ? "#1b1d24" : "#f6f7fb";
    var s0 = facePoint(0, 0, at), s1 = facePoint(1, 0, at);
    var px = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);      /* pixels per face unit */
    if (px < 4) return;
    var speed = sleeping ? 0 : len(v), wide = 1 + Math.min(0.9, speed / 9);
    var blink = sleeping && (clock % 3.7) < 0.13;
    var kind = finale ? (save.face === "blank" ? "smile" : save.face === "cool" || save.face === "cat" || PIXEL_FACES[save.face] ? save.face : "happy") : save.face;
    ctx.save();
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(1, px * 0.09);
    var curve = function (pts) {
      ctx.beginPath();
      pts.forEach(function (uv, i) { var s = facePoint(uv[0], uv[1], at); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
      ctx.stroke();
    };
    var dotAt = function (u, vv, r) { var s = facePoint(u, vv, at); ctx.beginPath(); ctx.arc(s[0], s[1], Math.max(0.8, px * r), 0, Math.PI * 2); ctx.fill(); };
    var eyeY = 0.28, eyeX = 0.38;
    /* a pixel-art face: drawn cell by cell from its 12 x 12 grid */
    if (PIXEL_FACES[kind]) {
      var talking = sfx.talk(), pf = PIXEL_FACES[kind], n = pf.rows.length, d = 2 / n;
      pf.rows.forEach(function (row, gy) {
        if (talking && gy >= pf.mouth) return;      /* the talking mouth replaces the drawn one */
        for (var gx = 0; gx < row.length; gx++) {
          if (row.charAt(gx) !== "#") continue;
          var u0 = -1 + gx * d, v0 = 1 - gy * d;
          poly([facePoint(u0, v0, at), facePoint(u0 + d, v0, at), facePoint(u0 + d, v0 - d, at), facePoint(u0, v0 - d, at)], ink, ink, 0.5);
        }
      });
      if (talking) {
        var th = pf.h * (0.15 + 0.85 * talking), tw = pf.w * (1 + 0.2 * talking), tl = [];
        for (var ta = 0; ta < 16; ta++) { var tt = ta / 16 * Math.PI * 2; tl.push(facePoint(Math.cos(tt) * tw, pf.cy + Math.sin(tt) * th, at)); }
        poly(tl, ink, null);
      }
      ctx.restore();
      return;
    }
    /* eyes */
    if (kind === "cool") {
      ctx.fillStyle = "#14161c";
      [-1, 1].forEach(function (sgn) {
        var r = [[-0.3, 0.2], [0.3, 0.2], [0.3, -0.2], [-0.3, -0.2]].map(function (uv) { return facePoint(sgn * eyeX + uv[0], eyeY + uv[1], at); });
        poly(r, "#14161c", null);
      });
      curve([[-eyeX + 0.3, eyeY], [eyeX - 0.3, eyeY]]);
      ctx.fillStyle = ink;
    } else if (kind === "happy" || blink || kind === "sleepy") {
      var up = kind === "happy" ? 1 : kind === "sleepy" ? -0.35 : 0;
      [-1, 1].forEach(function (sgn) { curve([[sgn * eyeX - 0.2, eyeY - 0.12 * up], [sgn * eyeX, eyeY + 0.14 * up], [sgn * eyeX + 0.2, eyeY - 0.12 * up]]); });
    } else {
      dotAt(-eyeX, eyeY, 0.075 * wide); dotAt(eyeX, eyeY, 0.075 * wide);
      if (kind === "cat") { dotAt(-eyeX, eyeY, 0.075 * wide); }
    }
    /* mouth: while a voice line plays, every face opens and closes with it */
    var said = sfx.talk();
    if (kind === "cat") {
      var nose0 = [[-0.08, -0.05], [0.08, -0.05], [0, -0.16]].map(function (uv) { return facePoint(uv[0], uv[1], at); });
      if (said) poly(nose0, ink, null);
    }
    if (said) {
      var hh = 0.04 + 0.26 * said, ww = 0.2 + 0.06 * said, cy = -0.36;
      var lips = [];
      for (var a = 0; a < 16; a++) { var t = a / 16 * Math.PI * 2; lips.push(facePoint(Math.cos(t) * ww, cy + Math.sin(t) * hh, at)); }
      poly(lips, ink, null);
      if (kind === "cat") [-1, 1].forEach(function (sgn) { curve([[sgn * 0.45, -0.1], [sgn * 0.95, -0.02]]); curve([[sgn * 0.45, -0.22], [sgn * 0.95, -0.3]]); });
    } else if (kind === "cat") {
      var nose = [[-0.08, -0.05], [0.08, -0.05], [0, -0.16]].map(function (uv) { return facePoint(uv[0], uv[1], at); });
      poly(nose, ink, null);
      curve([[-0.3, -0.28], [-0.15, -0.4], [0, -0.28], [0.15, -0.4], [0.3, -0.28]]);
      [-1, 1].forEach(function (sgn) { curve([[sgn * 0.45, -0.1], [sgn * 0.95, -0.02]]); curve([[sgn * 0.45, -0.22], [sgn * 0.95, -0.3]]); });
    } else if (kind === "sleepy") {
      var o = facePoint(0.05, -0.38, at); ctx.beginPath(); ctx.arc(o[0], o[1], Math.max(1, px * 0.07), 0, Math.PI * 2); ctx.stroke();
    } else if (kind === "cool") {
      curve([[-0.25, -0.38], [0.15, -0.38], [0.32, -0.3]]);
    } else {
      var big = kind === "happy" ? 1.5 : 1;
      var open = speed > 6 ? 1 : 0;
      if (open) { var m = [[-0.18, -0.3], [0.18, -0.3], [0.18, -0.55], [-0.18, -0.55]].map(function (uv) { return facePoint(uv[0], uv[1], at); }); poly(m, ink, null); }
      else curve([[-0.36 * big, -0.3], [-0.18 * big, -0.42 - 0.06 * big], [0.18 * big, -0.42 - 0.06 * big], [0.36 * big, -0.3]]);
    }
    ctx.restore();
  }

  /* --- the party hat: a cone on the local +y side ---------------------------- */
  function drawHat(at) {
    var apex = add(at, rotate(q, [0, HALF + 0.5, 0])), N = 10, ring = [];
    for (var i = 0; i < N; i++) { var t = i / N * Math.PI * 2; ring.push(add(at, rotate(q, [Math.cos(t) * 0.22, HALF, Math.sin(t) * 0.22]))); }
    var pa = project(apex), base = light ? [0.92, 0.22, 0.32] : [0.98, 0.30, 0.40];
    for (i = 0; i < N; i++) {
      var a = ring[i], b = ring[(i + 1) % N];
      var n = norm(cross(sub(apex, a), sub(b, a)));
      if (dot(n, sub(EYE, a)) <= 0) continue;
      var fill = shade(n, (i % 2) ? base : [0.98, 0.95, 0.85], a, 0);
      poly([project(a), project(b), pa], fill, fill, 0.75);
    }
    ctx.beginPath(); ctx.arc(pa[0], pa[1], Math.max(2, 0.07 * F / 9), 0, Math.PI * 2); ctx.fillStyle = light ? "#f4f6fb" : "#ffffff"; ctx.fill();
    ctx.strokeStyle = light ? "#8a8f9c" : "#c9ced8"; ctx.lineWidth = 0.8; ctx.stroke();
  }
  /* path of the edges between a visible and a hidden face */
  function silhouette(pts, facing) {
    var seen = {};
    ctx.beginPath();
    CUBE_FACES.forEach(function (f, fi) {
      for (var i = 0; i < 4; i++) {
        var a = f[i], b = f[(i + 1) % 4], key = a < b ? a + "-" + b : b + "-" + a;
        if (seen[key] === undefined) { seen[key] = fi; continue; }
        if (facing[fi] !== facing[seen[key]]) { ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); }
      }
    });
  }
  function facingOf(wv) {
    return CUBE_FACES.map(function (f) {
      var n = cross(sub(wv[f[3]], wv[f[0]]), sub(wv[f[1]], wv[f[0]]));
      return dot(n, sub(EYE, wv[f[0]])) > 0;
    });
  }

  function drawFloor() {
    var b = boxes[0];
    drawBox(boxVerts(b.c, b.h, null), BASE, null);
    var A = ARENA;
    for (var i = -4; i <= 4; i++) {
      var c = i === 0 ? null : (i % 2 === 0 ? col.gridMajor : col.grid);
      line([i, 0, -A], [i, 0, A], i === 0 ? col.axisZ : c, i === 0 ? 1.4 : 1);
      line([-A, 0, i], [A, 0, i], i === 0 ? col.axisX : c, i === 0 ? 1.4 : 1);
    }
  }

  /* the height of whatever is directly under a point */
  function groundAt(x, z) {
    var y = 0;
    boxes.forEach(function (b) {
      if (b.floor || b.hidden) return;
      if (Math.abs(x - b.c[0]) < b.h[0] && Math.abs(z - b.c[2]) < b.h[2]) y = Math.max(y, b.c[1] + b.h[1]);
    });
    return y;
  }

  /* the coin's face: pixel art (assets/img/cubois/coin.png), mapped onto the
     spinning disc; the flat disc stands in until the image has loaded */
  var COIN_IMG = new Image(), coinReady = false;
  COIN_IMG.onload = function () { coinReady = true; };
  COIN_IMG.src = (document.body.getAttribute("data-base") || "") + "assets/img/cubois/coin.png";
  function drawCoin(c) {
    var a = spin + c.p[0] * 1.7 + c.p[2] * 0.9, ca = Math.cos(a), sa = Math.sin(a);
    var r = COIN_R * (c.taken ? 1 + c.t * 1.8 : 1), y = c.p[1] + (c.taken ? c.t * 0.5 : Math.sin(spin * 1.3 + c.p[0]) * 0.05);
    var pts = [];
    for (var i = 0; i < 14; i++) {
      var t = i / 14 * Math.PI * 2, u = Math.cos(t) * r, h = Math.sin(t) * r;
      pts.push(project([c.p[0] + u * ca, y + h, c.p[2] + u * sa]));
    }
    ctx.save();
    if (c.taken) ctx.globalAlpha = 1 - c.t;
    else {
      /* a pin down to the surface below, so height reads as height */
      var g = groundAt(c.p[0], c.p[2]);
      if (y - r - g > 0.08) line([c.p[0], g, c.p[2]], [c.p[0], y - r, c.p[2]], col.pin, 1, [2, 3]);
      var s = project([c.p[0], g, c.p[2]]), s2 = project([c.p[0] + r, g, c.p[2]]);
      var rr = Math.abs(s2[0] - s[0]);
      ctx.beginPath(); ctx.ellipse(s[0], s[1], rr, rr * 0.42, 0, 0, Math.PI * 2); ctx.fillStyle = col.shadow; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
    }
    var toEye = norm(sub(EYE, c.p));
    var edge = Math.abs(sa * toEye[0] - ca * toEye[2]);      /* how face-on the disc is */
    if (coinReady) {
      /* the disc's two axes on screen: across (turning with the spin) and up */
      var C = project([c.p[0], y, c.p[2]]);
      var U = project([c.p[0] + r * ca, y, c.p[2] + r * sa]), V = project([c.p[0], y + r, c.p[2]]);
      var ux = U[0] - C[0], uy = U[1] - C[1], vx = V[0] - C[0], vy = V[1] - C[1];
      if (ux * vy - uy * vx > 0) { ux = -ux; uy = -uy; }     /* the back shows the "1" the right way round */
      /* a sliver of rim behind the face, so a coin seen edge-on is not a hairline */
      poly(pts, col.coinEdge, col.coinEdge, 1 + edge * 1.5);
      ctx.transform(ux, uy, -vx, -vy, C[0], C[1]);
      ctx.drawImage(COIN_IMG, -1, -1, 2, 2);
    } else poly(pts, col.coin, col.coinEdge, 1 + edge * 1.5);
    ctx.restore();
  }

  /* The gem: an octahedron in cyan, turning slowly, with its own pin. */
  function drawGem(c) {
    var a = spin * 0.6, ca = Math.cos(a), sa = Math.sin(a);
    var r = GEM_R * (c.taken ? 1 + c.t * 1.8 : 1), y = c.p[1] + (c.taken ? c.t * 0.5 : Math.sin(spin * 0.9) * 0.08);
    var eq = 0.62 * r, vs = [[0, r, 0], [0, -r, 0]];
    for (var i = 0; i < 4; i++) { var t = i * Math.PI / 2; vs.push([Math.cos(t + a) * eq, 0, Math.sin(t + a) * eq]); }
    var wv = vs.map(function (u) { return [c.p[0] + u[0], y + u[1], c.p[2] + u[2]]; });
    var faces = [[0,2,3],[0,3,4],[0,4,5],[0,5,2],[1,3,2],[1,4,3],[1,5,4],[1,2,5]];
    ctx.save();
    if (c.taken) ctx.globalAlpha = 1 - c.t;
    else {
      var g = groundAt(c.p[0], c.p[2]);
      line([c.p[0], g, c.p[2]], [c.p[0], y - r, c.p[2]], col.gemPin, 1, [2, 3]);
      var s0 = project([c.p[0], g, c.p[2]]), s1 = project([c.p[0] + r, g, c.p[2]]), rr = Math.abs(s1[0] - s0[0]);
      ctx.beginPath(); ctx.ellipse(s0[0], s0[1], rr, rr * 0.42, 0, 0, Math.PI * 2); ctx.fillStyle = col.shadow; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = c.taken ? 1 - c.t : 1;
    }
    var pts = wv.map(project);
    faces.forEach(function (f) {
      var n = norm(cross(sub(wv[f[1]], wv[f[0]]), sub(wv[f[2]], wv[f[0]])));
      if (dot(n, sub(EYE, wv[f[0]])) <= 0) return;
      var fill = shade(n, GEM_BASE, wv[f[0]], true);
      poly([pts[f[0]], pts[f[1]], pts[f[2]]], fill, fill, 0.75);
    });
    /* outline: the equator and the two spines */
    ctx.beginPath();
    for (i = 2; i < 6; i++) { var j = i === 5 ? 2 : i + 1; ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); }
    ctx.strokeStyle = col.gemEdge; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  /* Painter's order for disjoint boxes: the pair's separating axis says which
     is farther from the eye. Kahn's algorithm turns the pairwise facts into
     an order; ties (and rare overlaps mid-contact) fall back to depth. */
  function order(items) {
    var n = items.length, after = [], indeg = [];
    for (var i = 0; i < n; i++) { after.push([]); indeg.push(0); }
    for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
      var a = items[i], b = items[j], best = -Infinity, axis = -1, aNeg = true;
      for (var k = 0; k < 3; k++) {
        var g1 = b.min[k] - a.max[k], g2 = a.min[k] - b.max[k];
        if (g1 > best) { best = g1; axis = k; aNeg = true; }
        if (g2 > best) { best = g2; axis = k; aNeg = false; }
      }
      if (axis < 0 || best < -0.06) continue;
      /* the one on the eye's side of the separating plane is drawn later */
      var plane = aNeg ? (a.max[axis] + b.min[axis]) / 2 : (b.max[axis] + a.min[axis]) / 2;
      var eyePos = EYE[axis] > plane;
      var first = (aNeg === eyePos) ? i : j, later = first === i ? j : i;
      after[first].push(later); indeg[later]++;
    }
    var out = [], done = [];
    while (out.length < n) {
      var pick = -1;
      for (i = 0; i < n; i++) if (!done[i] && indeg[i] === 0 && (pick < 0 || items[i].z < items[pick].z)) pick = i;
      if (pick < 0) for (i = 0; i < n; i++) if (!done[i] && (pick < 0 || items[i].z < items[pick].z)) pick = i;
      done[pick] = true; out.push(items[pick]);
      after[pick].forEach(function (x) { indeg[x]--; });
    }
    return out;
  }
  function item(pts, draw) {
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], z = 0;
    pts.forEach(function (x) {
      for (var k = 0; k < 3; k++) { if (x[k] < min[k]) min[k] = x[k]; if (x[k] > max[k]) max[k] = x[k]; }
      z += view(x)[2];
    });
    return { min: min, max: max, z: z / pts.length, draw: draw };
  }

  var drag = null;   /* { x0, y0, x, y } while pulling */

  function pullVector() {
    if (!drag) return null;
    var sx = drag.x - drag.x0, sy = drag.y - drag.y0, m = Math.sqrt(sx*sx + sy*sy);
    var maxPull = Math.min(W, H) * 0.28, power = Math.min(1, m / maxPull);
    if (m < 1) return { power: 0, dir: [0, 0, 1], m: m };
    var dir = norm(add(mul(E_R, -sx), mul(E_U, sy)));
    return { power: power, dir: dir, m: m };
  }
  function launchVelocity(pull) {
    var speed = 3 + 7.5 * pull.power, el = 0.72;   /* ~41° above the ground */
    return add(mul(pull.dir, speed * Math.cos(el)), [0, speed * Math.sin(el), 0]);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawFloor();

    var pull = pullVector(), shown = p;
    if (pull && !sleeping && slings <= 0) pull = null;   /* no air sling left: nothing to preview */
    if (pull && pull.power > 0) shown = add(p, mul(pull.dir, -0.5 * pull.power));
    var colour = colourOf(save.colour).rgb, finish = save.finish;

    /* contact shadow on the floor, fading with height */
    var cv = boxVerts(shown, [HALF, HALF, HALF], q);
    ctx.save(); ctx.globalAlpha = 0.45 * Math.max(0, 1 - shown[1] / 6);
    poly(hull(cv.map(function (x) { return project([x[0], 0, x[2]]); })), col.shadow);
    ctx.restore();

    if (trail.length > 1) {
      ctx.save(); ctx.strokeStyle = hex(colour); ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (var i = 1; i < trail.length; i++) {
        var a = project(trail[i - 1]), b = project(trail[i]);
        ctx.globalAlpha = 0.5 * i / trail.length; ctx.lineWidth = 1 + 3 * i / trail.length;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.restore();
    }

    var items = [];
    boxes.forEach(function (b) {
      if (b.floor || b.hidden) return;
      var wv = boxVerts(b.c, b.h, null);
      items.push(item(wv, function () { drawBox(wv, BASE, null); }));
    });
    var oc = outlineHex();
    items.push(item(cv, function () {
      var hat = has("hat"), apexFar = hat && view(add(shown, rotate(q, [0, HALF + 0.5, 0])))[2] < view(shown)[2];
      if (apexFar) drawHat(shown);
      var facing = drawBox(cv, colour, oc || null, finish);
      drawFace(shown, facing, finish === "rainbow" ? RAINBOW[1] : colour);
      if (hat && !apexFar) drawHat(shown);
    }));
    coins.forEach(function (c) {
      if (c.taken && c.t >= 1) return;
      var r = c.gem ? GEM_R : COIN_R, g = c.taken ? c.p[1] - r : groundAt(c.p[0], c.p[2]);
      var box = [[c.p[0]-r, Math.min(g, c.p[1]-r), c.p[2]-r], [c.p[0]+r, c.p[1]+r, c.p[2]+r]];
      items.push(item(box, function () { if (c.gem) drawGem(c); else drawCoin(c); }));
    });
    order(items).forEach(function (it) { it.draw(); });

    /* the selection outline again, faintly, through whatever is in front:
       a cube behind a tall block is still findable */
    ctx.save(); ctx.globalAlpha = 0.8; ctx.setLineDash([4, 3]);
    silhouette(cv.map(project), facingOf(cv));
    ctx.strokeStyle = oc || col.select; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();

    /* glitter and the little "+1"s */
    if (sparks.length) {
      ctx.save(); ctx.lineCap = "round";
      sparks.forEach(function (k) {
        var s0 = project(k.p), s1 = project([k.p[0] + k.r, k.p[1], k.p[2]]);
        var rr = Math.max(1.2, Math.abs(s1[0] - s0[0])) * (0.6 + 0.4 * Math.abs(Math.sin(k.t * k.tw)));
        var fade = 1 - k.t / k.life;
        ctx.globalAlpha = Math.min(1, fade * 1.6);
        ctx.strokeStyle = k.cyan ? col.gemEdge : k.gold ? col.coin : (light ? "#ffffff" : "#f3f6ff");
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(s0[0] - rr, s0[1]); ctx.lineTo(s0[0] + rr, s0[1]);
        ctx.moveTo(s0[0], s0[1] - rr); ctx.lineTo(s0[0], s0[1] + rr);
        ctx.stroke();
        if (k.gold || k.cyan) { ctx.fillStyle = k.cyan ? col.gemEdge : col.coin; ctx.beginPath(); ctx.arc(s0[0], s0[1], rr * 0.35, 0, Math.PI * 2); ctx.fill(); }
      });
      ctx.restore();
    }
    if (floaters.length) {
      ctx.save();
      ctx.font = "700 13px 'Schibsted Grotesk', system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      floaters.forEach(function (f) {
        if (f.t < 0) return;
        var s0 = project([f.p[0], f.p[1] + 0.35 + f.t * 0.9, f.p[2]]);
        ctx.globalAlpha = 1 - Math.pow(f.t / 1.0, 2);
        ctx.font = (f.combo ? "700 12px" : f.gem ? "700 15px" : "700 13px") + " 'Schibsted Grotesk', system-ui, sans-serif";
        ctx.lineWidth = 3; ctx.strokeStyle = col.bg; ctx.strokeText(f.text, s0[0], s0[1]);
        ctx.fillStyle = f.combo ? col.accent : f.gem ? col.gemEdge : col.coinEdge; ctx.fillText(f.text, s0[0], s0[1]);
      });
      ctx.restore();
    }

    /* the sling: anchor ring, band, and the predicted arc */
    if (pull && pull.power > 0) {
      var a0 = project(p), b0 = project(shown);
      ctx.beginPath(); ctx.arc(a0[0], a0[1], 4, 0, Math.PI * 2);
      ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b0[0], b0[1]);
      ctx.strokeStyle = col.accent; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.stroke();
      var pp = p.slice(), vv = launchVelocity(pull), h = 1 / 30;
      ctx.fillStyle = col.accent;
      for (var k = 0; k < 70; k++) {
        vv[1] += G * h; pp = add(pp, mul(vv, h));
        if (pp[1] < 0 || Math.abs(pp[0]) > ARENA + 1 || Math.abs(pp[2]) > ARENA + 1) break;
        if (k % 2) continue;
        var d = project(pp);
        ctx.globalAlpha = 0.85 - k / 90;
        ctx.beginPath(); ctx.arc(d[0], d[1], 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (won) banner(save.level >= LEVELS
      ? "Level " + LEVELS + " cleared. Cuboi is free!"
      : "Level " + save.level + " / " + LEVELS + " cleared in " + shots + (shots === 1 ? " shot" : " shots") + ". Building the next one…",
      H * 0.4);   /* a little above the middle of the screen */
    return { v: sleeping ? 0 : len(v) };
  }

  function banner(text, y, alpha, night, size) {
    ctx.save();
    ctx.font = "600 " + (size || 14) + "px 'Schibsted Grotesk', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var hh = (size || 14) + 18, tw = ctx.measureText(text).width + 28, x = W / 2;
    y = y || 30;
    ctx.globalAlpha = alpha === undefined ? Math.min(1, wonAt * 3) : alpha;
    ctx.fillStyle = night ? "rgba(10, 14, 38, 0.85)" : col.bg; ctx.strokeStyle = night ? "#8fb4ff" : col.accent; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(x - tw / 2, y - hh / 2, tw, hh); ctx.fill(); ctx.stroke();
    ctx.fillStyle = night ? "#f3f6ff" : col.text; ctx.fillText(text, x, y);
    ctx.restore();
  }

  /* --- fireworks (screen space) and the dance ------------------------------- */
  var FIRE = ["#ff5f7a", "#ffc233", "#7dffb0", "#5ee0ff", "#b58bff", "#ff8a3d", "#ffffff"];
  function launchRocket() {
    rockets.push({ x: W * rnd(0.12, 0.88), y: H + 4, vx: rnd(-25, 25), vy: -rnd(H * 0.9, H * 1.25), fuse: rnd(0.9, 1.5), t: 0,
                   hue: FIRE[Math.floor(Math.random() * FIRE.length)], px: 0, py: 0 });
  }
  function burst(x, y, hue, big) {
    var n = big ? 90 : 55, ring = Math.random() < 0.35;
    for (var i = 0; i < n; i++) {
      var a = ring ? i / n * Math.PI * 2 : Math.random() * Math.PI * 2;
      var sp = ring ? rnd(150, 170) : rnd(40, 230);
      embers.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, px: x, py: y,
                    life: rnd(0.8, 1.6), t: 0, hue: Math.random() < 0.15 ? "#ffffff" : hue, r: rnd(1.2, 2.4) });
    }
  }
  function drawFinale(dt) {
    var nextIn = (drawFinale.nextIn = (drawFinale.nextIn === undefined ? 0.2 : drawFinale.nextIn) - dt);
    if (nextIn <= 0) { launchRocket(); if (Math.random() < 0.3) launchRocket(); drawFinale.nextIn = rnd(0.45, 1.1); }

    /* sky */
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#070b22"); sky.addColorStop(1, "#1b1f4a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    /* a few fixed stars */
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    for (var i = 0; i < 40; i++) {
      var sx = ((i * 97) % 101) / 101 * W, sy = ((i * 57) % 89) / 89 * H * 0.6;
      var tw = 0.5 + 0.5 * Math.sin(finaleT * 3 + i);
      ctx.globalAlpha = 0.3 + 0.6 * tw; ctx.fillRect(sx, sy, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;

    /* rockets */
    for (i = rockets.length - 1; i >= 0; i--) {
      var rk = rockets[i]; rk.t += dt;
      rk.px = rk.x; rk.py = rk.y;
      rk.vy += 260 * dt; rk.x += rk.vx * dt; rk.y += rk.vy * dt;
      ctx.strokeStyle = rk.hue; ctx.lineWidth = 2; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(rk.px, rk.py); ctx.lineTo(rk.x, rk.y); ctx.stroke();
      if (rk.t >= rk.fuse || rk.vy > -40) { burst(rk.x, rk.y, rk.hue, Math.random() < 0.3); rockets.splice(i, 1); }
    }
    /* embers, with a short tail */
    ctx.lineCap = "round";
    for (i = embers.length - 1; i >= 0; i--) {
      var em = embers[i]; em.t += dt;
      if (em.t >= em.life) { embers.splice(i, 1); continue; }
      em.px = em.x; em.py = em.y;
      em.vy += 110 * dt; em.vx *= (1 - 1.6 * dt); em.vy *= (1 - 1.6 * dt);
      em.x += em.vx * dt; em.y += em.vy * dt;
      var fade = 1 - em.t / em.life;
      ctx.globalAlpha = fade * (em.t > em.life * 0.7 ? (0.5 + 0.5 * Math.sin(em.t * 40)) : 1);
      ctx.strokeStyle = em.hue; ctx.lineWidth = em.r * (0.6 + fade);
      ctx.beginPath(); ctx.moveTo(em.px, em.py); ctx.lineTo(em.x, em.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (embers.length > 1500) embers.splice(0, embers.length - 1500);

    /* the grid floor, in night colours */
    var A = ARENA;
    for (i = -4; i <= 4; i++) {
      var c = i === 0 ? null : (i % 2 === 0 ? "rgba(170, 185, 230, 0.28)" : "rgba(170, 185, 230, 0.14)");
      line([i, 0, -A], [i, 0, A], i === 0 ? "#8bdc00" : c, i === 0 ? 1.4 : 1);
      line([-A, 0, i], [A, 0, i], i === 0 ? "#ff3352" : c, i === 0 ? 1.4 : 1);
    }

    /* the dance: a hop with a twirl, a lean on the beat, the eyes on the camera */
    var beat = finaleT * 2.6, hop = Math.abs(Math.sin(beat)) * 0.7;
    var yaw = finaleT * 1.9 + Math.sin(beat * 0.5) * 0.6, lean = Math.sin(beat * 2) * 0.22;
    var qy = [Math.cos(yaw / 2), 0, Math.sin(yaw / 2), 0], qz = [Math.cos(lean / 2), 0, 0, Math.sin(lean / 2)];
    q = qmul(qy, qz);
    p = [Math.sin(finaleT * 0.9) * 0.8, HALF + hop, Math.cos(finaleT * 0.7) * 0.6];
    var cv = boxVerts(p, [HALF, HALF, HALF], q);
    ctx.save(); ctx.globalAlpha = 0.5 * Math.max(0, 1 - hop / 3);
    poly(hull(cv.map(function (x) { return project([x[0], 0, x[2]]); })), "rgba(0,0,0,0.6)");
    ctx.restore();
    if (Math.random() < 0.25) glitter([p[0], p[1] - HALF, p[2]], 1, true, true);
    var colour = colourOf(save.colour).rgb, finish = save.finish, oc = outlineHex();
    var hat = has("hat"), apexFar = hat && view(add(p, rotate(q, [0, HALF + 0.5, 0])))[2] < view(p)[2];
    if (apexFar) drawHat(p);
    var facing = drawBox(cv, colour, oc || null, finish);
    drawFace(p, facing, finish === "rainbow" ? RAINBOW[1] : colour);
    if (hat && !apexFar) drawHat(p);
    /* the soft sparkle it sheds */
    for (i = sparks.length - 1; i >= 0; i--) {
      var k = sparks[i]; k.t += dt;
      if (k.t >= k.life) { sparks.splice(i, 1); continue; }
      k.v[1] -= 3 * dt; k.p = add(k.p, mul(k.v, dt));
      var s0 = project(k.p), rr = 2 * (1 - k.t / k.life);
      ctx.globalAlpha = 1 - k.t / k.life; ctx.fillStyle = col.coin;
      ctx.beginPath(); ctx.arc(s0[0], s0[1], rr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    banner("Cuboi escaped!", 34, Math.min(1, finaleT * 2), true, 20);
    banner("All " + LEVELS + " levels in " + save.runShots + (save.runShots === 1 ? " shot" : " shots") + (save.escapes > 1 ? "  ·  escape #" + save.escapes : ""), 68, Math.min(1, Math.max(0, finaleT - 0.6) * 2), true, 13);
    showAgain(finaleT > 1.5);
    return { v: 0 };
  }

  /* 2D convex hull (monotone chain) for the shadow footprint */
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cr = function (o, a, b) { return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]); };
    var lo = [], hi = [];
    pts.forEach(function (x) { while (lo.length >= 2 && cr(lo[lo.length-2], lo[lo.length-1], x) <= 0) lo.pop(); lo.push(x); });
    for (var i = pts.length - 1; i >= 0; i--) { var x = pts[i]; while (hi.length >= 2 && cr(hi[hi.length-2], hi[hi.length-1], x) <= 0) hi.pop(); hi.push(x); }
    lo.pop(); hi.pop();
    return lo.concat(hi);
  }

  /* --- interaction: pull back, let go ------------------------------------- */

  var orbiting = null;   /* { x, y } while the camera is being dragged */

  /* the first press anywhere in the game unlocks audio so the first jump is heard */
  root.addEventListener("pointerdown", function () { sfx.wake(); sfx.startMusic(); });
  root.addEventListener("keydown", function () { sfx.wake(); sfx.startMusic(); });
  canvas.addEventListener("pointerdown", function (e) {
    var r = canvas.getBoundingClientRect();
    /* right or middle button: orbit the camera, as in Blender */
    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      orbiting = { x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (finale) return;   /* the party ends with its Play again button, not a click */
    if (won) return;
    /* in flight: a tap is the jump, a pull is the one air sling (decided on release) */
    drag = { x0: e.clientX - r.left, y0: e.clientY - r.top, x: e.clientX - r.left, y: e.clientY - r.top };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    start();
  });
  canvas.addEventListener("pointermove", function (e) {
    if (orbiting) {
      orbit((e.clientX - orbiting.x) * 0.008, (e.clientY - orbiting.y) * 0.006, true);
      orbiting = { x: e.clientX, y: e.clientY };
      return;
    }
    if (!drag) return;
    var r = canvas.getBoundingClientRect();
    drag.x = e.clientX - r.left; drag.y = e.clientY - r.top;
  });
  function release(e) {
    if (orbiting) { orbiting = null; return; }
    if (!drag) return;
    var pull = pullVector(); drag = null;
    if (e.type === "pointercancel") return;
    if (!pull || pull.m < 14) { if (!sleeping) jump(); return; }   /* a tap: in flight that is the jump */
    if (!sleeping) {
      if (slings <= 0) return;                     /* one redirect per flight */
      slings--;
      glitter([p[0], p[1] - HALF, p[2]], 10, false);
      sfx.sling();
    } else { shots++; save.runShots++; persist(); jumps = 1; slings = has("sling2") ? 2 : 1; sfx.sling(); }
    v = launchVelocity(pull);
    w = mul(cross([0, 1, 0], pull.dir), 4 + 5 * pull.power);   /* a forward tumble */
    sleeping = false; sleepT = 0;
    start();
  }
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  function resetCube() { if (finale) { newRun(); update(draw()); return; } if (!won) { place(PAD); update(draw()); } }

  /* keyboard, when the canvas has focus: arrows orbit, space jumps, R resets */
  canvas.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowLeft")       orbit(-0.12, 0);
    else if (k === "ArrowRight") orbit(0.12, 0);
    else if (k === "ArrowUp")    orbit(0, 0.08);
    else if (k === "ArrowDown")  orbit(0, -0.08);
    else if (k === " ")          jump();
    else if (k === "r" || k === "R") resetCube();
    else if (k === "m" || k === "M") toggleMute();
    else return;
    e.preventDefault();
  });

  /* the buttons under the canvas */
  /* The right-hand column (outliner, transform, shop). Beside the viewport and
     open where there is room; on narrow screens it slides over the game, and
     playing on or Escape puts it away. */
  var roomy = window.matchMedia("(min-width: 900px)");
  var shopToggle = root.querySelector("[data-sim-shop-toggle]");
  if (shopToggle && shopEl) {
    var setShop = function (open) {
      root.classList.toggle("is-shop", open);
      shopToggle.setAttribute("aria-expanded", open ? "true" : "false");
    };
    shopToggle.addEventListener("click", function () { setShop(!root.classList.contains("is-shop")); });
    canvas.addEventListener("pointerdown", function () { if (!roomy.matches) setShop(false); });
    root.addEventListener("keydown", function (e) { if (e.key === "Escape" && !roomy.matches) setShop(false); });
    setShop(roomy.matches);
    if (roomy.addEventListener) roomy.addEventListener("change", function () { setShop(roomy.matches); });
  }

  var btnReset = root.querySelector("[data-sim-reset]"), btnJump = root.querySelector("[data-sim-jump]");
  if (btnReset) btnReset.addEventListener("click", resetCube);
  if (btnJump)  btnJump.addEventListener("click", jump);
  /* mute: remembered per browser, also on the M key */
  var btnMute = root.querySelector("[data-sim-mute]");
  function showMute() {
    if (!btnMute) return;
    var m = sfx.muted();
    btnMute.setAttribute("aria-pressed", m ? "true" : "false");
    btnMute.setAttribute("aria-label", m ? "Unmute sound" : "Mute sound");
    btnMute.title = (m ? "Unmute sound" : "Mute sound") + " (M)";
  }
  function toggleMute() { sfx.setMuted(!sfx.muted()); showMute(); }
  if (btnMute) btnMute.addEventListener("click", toggleMute);
  showMute();
  Array.prototype.forEach.call(root.querySelectorAll("[data-sim-orbit]"), function (b) {
    b.addEventListener("click", function () { orbit(parseFloat(b.getAttribute("data-sim-orbit")) * Math.PI / 4, 0); });
  });
  Array.prototype.forEach.call(root.querySelectorAll("[data-sim-tilt]"), function (b) {
    b.addEventListener("click", function () { orbit(0, parseFloat(b.getAttribute("data-sim-tilt")) * 0.2); });
  });

  /* --- loop ---------------------------------------------------------------- */

  var running = false, visible = true, raf = 0, prev = 0, ema = 0;

  /* Nudges: once the player has started, a level still not cleared after
     34 seconds of play plays the "samla" voice clip, and after 1 min 45 s
     the "slow" one; each once per level. The
     clock only runs while the game is on screen and the tab is visible. */
  var played = false;
  root.addEventListener("pointerdown", function () { played = true; });
  root.addEventListener("keydown", function () { played = true; });
  setInterval(function () {
    if (!played || won || finale || slowed || !visible || document.hidden) return;
    levelT += 1;
    if (levelT >= 34 && !nagged) { nagged = true; sfx.nag(); }
    if (levelT >= 105) { slowed = true; sfx.slow(); }
  }, 1000);

  function plain() { var n = 0; coins.forEach(function (c) { if (!c.gem) n++; }); return n; }
  function put(el, text) { if (el && el.textContent !== text) el.textContent = text; }
  function metres(n) { n = n.toFixed(2); return (n === "-0.00" ? "0.00" : n) + " m"; }
  var tabbed = 0;
  function update(r) {
    if (out.tabs && tabbed !== save.level) {
      tabbed = save.level; var t = "";
      for (var i = 1; i <= LEVELS; i++) t += "<span" + (i === tabbed ? ' class="is-on"' : i < tabbed ? ' class="is-done"' : "") + ">" + (i === tabbed ? "Level " : "") + i + "</span>";
      out.tabs.innerHTML = t;
    }
    put(out.coins2, (plain() - left) + " / " + plain());
    put(out.state, finale ? "Escaped" : won ? "Cleared" : sleeping ? "Ready" : "In flight");
    var gem = coins.filter(function (c) { return c.gem; })[0];
    if (out.gemRow && out.gemRow.hidden === !!gem) out.gemRow.hidden = !gem;
    if (gem) put(out.gem, gem.taken ? "Taken" : "+" + GEM_VALUE);
    put(out.x, metres(p[0])); put(out.y, metres(-p[2])); put(out.z, metres(p[1]));   /* Blender's axes: Z up */
    if (out.level) out.level.textContent = save.level + " / " + LEVELS;
    if (out.coins) out.coins.textContent = (plain() - left) + " / " + plain();
    if (out.shots) out.shots.textContent = String(shots);
    if (out.wallet && out.wallet.textContent !== String(save.wallet)) out.wallet.textContent = String(save.wallet);
    if (out.v)     out.v.textContent     = r.v.toFixed(1) + " m/s";
    if (btnJump) {
      var can = !won && !finale && (sleeping || jumps > 0);
      if (btnJump.disabled === can) btnJump.disabled = !can;
    }
  }

  function frame(now) {
    if (!running) return;
    var dt = prev ? (now - prev) / 1000 : 1 / 60;
    prev = now;
    ema = ema ? ema * 0.92 + (dt * 1000) * 0.08 : dt * 1000;
    dt = Math.min(dt, 1 / 20);
    spin += dt * 2.2;
    var dy = camTo.yaw - cam.yaw, dp = camTo.pitch - cam.pitch;
    if (Math.abs(dy) > 1e-4 || Math.abs(dp) > 1e-4) {
      var k = 1 - Math.pow(0.0015, dt);
      cam.yaw += dy * k; cam.pitch += dp * k;
      if (Math.abs(dy) < 2e-3 && Math.abs(dp) < 2e-3) { cam.yaw = camTo.yaw; cam.pitch = camTo.pitch; }
      setCamera();
    }
    var r;
    if (finale) { finaleT += dt; r = drawFinale(dt); }
    else { step(dt); r = draw(); }
    if (out.ms) out.ms.textContent = ema > 0 ? String(Math.round(1000 / ema)) : "—";
    update(r);
    raf = requestAnimationFrame(frame);
  }
  /* Start-up card over the canvas: the box draws itself, Cuboi drops in and
     bounces, the title slides in, three dots pulse, then it fades into the
     game. Pure CSS animation on an SVG; a click, tap or key skips it. Not
     shown under reduced motion. */
  function splash() {
    if (reduce) return;
    var stage = canvas.parentNode;
    if (!stage.classList.contains("sim__screen")) {
      stage = document.createElement("div");
      stage.className = "sim__stage";
      canvas.parentNode.insertBefore(stage, canvas);
      stage.appendChild(canvas);
    }
    var el = document.createElement("div");
    el.className = "cs-splash";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<svg viewBox="0 120 640 400" xmlns="http://www.w3.org/2000/svg">' +
        '<g transform="translate(40 200)">' +
          '<path class="cs-splash__box" d="M118 18 H18 V160 H158 V64" />' +
          '<g class="cs-splash__cube"><g class="cs-splash__squash">' +
            '<rect x="54" y="98" width="62" height="62" rx="2" fill="#f26c3d" />' +
            '<g class="cs-splash__face">' +
              '<circle cx="73" cy="122" r="3.6" fill="#1b1b1b" /><circle cx="97" cy="122" r="3.6" fill="#1b1b1b" />' +
              '<path d="M72 134 Q85 146 98 134" fill="none" stroke="#1b1b1b" stroke-width="3.4" stroke-linecap="round" />' +
            "</g>" +
          "</g></g>" +
          '<text class="cs-splash__title" x="200" y="92">Cuboi&#8217;s</text>' +
          '<text class="cs-splash__sub" x="204" y="150">' +
            "ESCAPE".split("").map(function (c, i) { return '<tspan style="--d:' + i + '">' + c + "</tspan>"; }).join("") +
          "</text>" +
        "</g>" +
        '<g class="cs-splash__dots"><circle cx="300" cy="470" r="6" /><circle cx="320" cy="470" r="6" /><circle cx="340" cy="470" r="6" /></g>' +
      "</svg>";
    stage.appendChild(el);
    var gone = false;
    function close() {
      if (gone) return; gone = true;
      el.classList.add("is-out");
      if (!finale) sfx.greet(save.level);   /* the opening level's line: hello on 1, or a saved level's own */
      setTimeout(function () { el.remove(); }, 450);
    }
    /* Play once the card is actually on screen, not while it is below the fold. */
    var timer = 0;
    function play() { if (timer || gone) return; el.classList.add("is-play"); setTimeout(function () { if (!gone) { sfx.intro(); lips(); } }, 1400);   /* as the face appears */ timer = setTimeout(close, 3000); }
    /* the card's Cuboi mouths the intro jingle: the smile opens into a
       filled mouth as loud as the sound is, then settles back */
    var smile = el.querySelector(".cs-splash__face path"), SMILE = smile && smile.getAttribute("d");
    var gape = 0;
    function lips() {
      if (!smile || gone) return;
      /* the jingle is short clicks, so it is boosted and let go of slowly */
      var m = gape = Math.max(Math.min(1, sfx.talk() * 3), gape * 0.86);
      if (m > 0.04) {
        smile.setAttribute("d", "M72 134 Q85 " + (138 + 16 * m).toFixed(1) + " 98 134 Q85 " + (135 + 2 * m).toFixed(1) + " 72 134 Z");
        smile.setAttribute("fill", "#1b1b1b");
      } else if (smile.getAttribute("d") !== SMILE) {
        smile.setAttribute("d", SMILE); smile.setAttribute("fill", "none");
      }
      requestAnimationFrame(lips);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.5 });
      io.observe(el);
    } else play();
    el.addEventListener("pointerdown", function (e) { e.preventDefault(); clearTimeout(timer); close(); });
    window.addEventListener("keydown", function k() { clearTimeout(timer); close(); window.removeEventListener("keydown", k); });
  }

  function start() {
    if (running || reduce) return;
    running = true; prev = 0;
    raf = requestAnimationFrame(frame);
  }
  function halt() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  resize();
  function refit() { resize(); if (!running) { if (finale) drawFinale(0); else draw(); } }
  window.addEventListener("resize", refit);
  /* opening or closing the right-hand column changes the viewport's width; the
     redraw is immediate because resizing a canvas wipes it */
  if ("ResizeObserver" in window) new ResizeObserver(function () {
    var r = canvas.getBoundingClientRect();
    if (Math.round(r.width) === W && Math.round(r.height) === H) return;
    resize(); if (finale) drawFinale(0); else draw();
  }).observe(canvas);
  buildShop();

  splash();

  /* A run that ended on the last visit comes back to its party. */
  if (save.finale) startFinale();

  /* First paint: at rest on the pad. */
  update(finale ? drawFinale(0) : draw());
  /* read-only peek for tests and the console */
  root.simState = function () {
    return { p: p.slice(), v: v.slice(), w: w.slice(), sleeping: sleeping, shots: shots, left: left,
             level: save.level, wallet: save.wallet, mouth: sfx.mouthNow(), coins: plain(), chain: chain, slings: slings, finale: finale, finaleT: finaleT, rockets: rockets.length, embers: embers.length,
             taken: coins.map(function (c) { return c.taken; }), gem: coins.filter(function (c) { return c.gem; }).map(function (c) { return c.p; })[0] };
  };

  if (reduce) {
    if (out.ms) out.ms.textContent = "static";
    root.setAttribute("data-motion", "off");
    return;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      sfx.inView(visible);
      if (visible && !document.hidden) start(); else halt();
    }, { threshold: 0.05 }).observe(root);
  } else {
    start();
  }
  document.addEventListener("visibilitychange", function () {
    sfx.inView(visible);
    if (document.hidden) halt(); else if (visible) start();
  });
})();
