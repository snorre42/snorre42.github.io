/* ===========================================================================
   configurator.js — a real-time 3D product configurator.

   Built the way a car configurator is: the product sits in a small lit set,
   every choice is a material or geometry swap applied live, and the
   presentation has its own controls — time of day, camera positions, an
   auto-turn, a snapshot, a shareable link.

   What it configures comes entirely from `configurator` in projects.js. With
   no model file it builds a procedural star lamp (a stand-in for the
   Snøstjerne); give it `model.src` (a .glb) and a `parts` map from slot names
   to mesh names and the same options drive a real model — a lamp, a chair,
   a car.

   An ES module, imported by site.js only when a visitor opens the
   configurator. Three.js comes from jsDelivr at that moment; nothing here
   costs anything on a page load.
   =========================================================================== */

const CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0";

let THREE, OrbitControls, RoomEnvironment, GLTFLoader;

/* Start the downloads without building anything (site.js calls this when a
   pointer reaches the open button). */
export function warm(needGltf) { libs(needGltf).catch(() => {}); }

async function libs(needGltf) {
  if (!THREE) {
    const [t, oc, re] = await Promise.all([
      import(CDN + "/+esm"),
      import(CDN + "/examples/jsm/controls/OrbitControls.js/+esm"),
      import(CDN + "/examples/jsm/environments/RoomEnvironment.js/+esm")
    ]);
    THREE = t; OrbitControls = oc.OrbitControls; RoomEnvironment = re.RoomEnvironment;
  }
  if (needGltf && !GLTFLoader) {
    GLTFLoader = (await import(CDN + "/examples/jsm/loaders/GLTFLoader.js/+esm")).GLTFLoader;
  }
}

/* Colour temperature to linear RGB, after Tanner Helland's fit. */
function kelvin(k) {
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); }
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = (v) => Math.max(0, Math.min(255, v)) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}

const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------------- */

export async function mount(stage, cfg, initial) {
  await libs(!!(cfg.model && cfg.model.src));

  const css = getComputedStyle(document.documentElement);
  const token = (name, fallback) => (css.getPropertyValue(name).trim() || fallback);

  /* --- renderer, scene, camera -------------------------------------------- */

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "cfg__canvas";
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 1.2;
  controls.maxDistance = 9;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.autoRotateSpeed = 0.9;

  /* the set: a floor that fades into the backdrop */
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(2.5, 5.5, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -2.5; key.shadow.camera.right = 2.5;
  key.shadow.camera.top = 3; key.shadow.camera.bottom = -1;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  scene.add(key);
  const fill = new THREE.HemisphereLight(0xffffff, 0x444444, 0.35);
  scene.add(fill);

  const bulb = new THREE.PointLight(0xffd7a0, 0, 0, 2);   /* physical falloff */
  bulb.castShadow = false;

  /* --- the product ---------------------------------------------------------
     Slots are named groups of meshes: shade, core, cord, base. Options act on
     slots; the product is rebuilt only when a choice changes its geometry
     (the mount), everything else is a material edit. */

  const product = new THREE.Group();
  scene.add(product);
  const slots = {};                       /* slot name -> array of meshes */
  const mats = {};                        /* slot name -> shared material */
  let lampCentre = new THREE.Vector3(0, 1.55, 0);
  let lampRadius = 0.6;

  function slotMaterial(name, init) {
    if (!mats[name]) mats[name] = new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }, init || {}));
    return mats[name];
  }
  function addTo(slot, mesh) {
    (slots[slot] = slots[slot] || []).push(mesh);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }

  /* A 14-point star: six spikes on the axes, eight on the diagonals. */
  function buildStar(parent) {
    const shade = slotMaterial("shade", { roughness: 0.9, flatShading: true });
    const spikeGeo = new THREE.ConeGeometry(0.15, 1, 4, 1);
    spikeGeo.translate(0, 0.5, 0);
    const up = new THREE.Vector3(0, 1, 0);
    const dirs = [];
    [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((d) => dirs.push([new THREE.Vector3(...d), 0.62]));
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) dirs.push([new THREE.Vector3(sx, sy, sz).normalize(), 0.46]);
    for (const [d, len] of dirs) {
      const m = addTo("shade", new THREE.Mesh(spikeGeo, shade));
      m.quaternion.setFromUnitVectors(up, d);
      m.scale.set(1, len, 1);
      m.position.copy(d).multiplyScalar(0.2);
      parent.add(m);
    }
    const core = addTo("shade", new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), shade));
    parent.add(core);
    return 0.82;                          /* outer radius at scale 1 */
  }

  function buildMount(kind, radius) {
    const cordMat = slotMaterial("cord", { roughness: 0.55, color: 0x1a1a1c });
    if (kind === "table") {
      const baseMat = slotMaterial("base", { roughness: 0.35, metalness: 1, color: 0x2a2a2e });
      const baseH = 0.035;
      const disc = addTo("base", new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, baseH, 48), baseMat));
      disc.position.y = baseH / 2;
      const stemTop = radius * 0.95 + 0.05;
      const stem = addTo("base", new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, stemTop, 16), baseMat));
      stem.position.y = baseH + stemTop / 2;
      const cable = addTo("cord", new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.008, 8, 48, Math.PI * 0.6), cordMat));
      cable.rotation.x = Math.PI / 2; cable.position.set(-0.28, 0.01, 0.08);
      product.add(disc, stem, cable);
      return new THREE.Vector3(0, baseH + stemTop + radius * 0.35, 0);
    }
    /* pendant: a cord up out of frame, a small ceiling cup just visible */
    const cy = 1.7;
    const cord = addTo("cord", new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 4, 12), cordMat));
    cord.position.y = cy + radius * 0.55 + 2;
    const cap = addTo("cord", new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.08, 24), cordMat));
    cap.position.y = cy + radius * 0.55 + 0.04;
    product.add(cord, cap);
    return new THREE.Vector3(0, cy, 0);
  }

  let starGroup = null, loadedModel = null;

  async function buildProduct(state) {
    product.clear();
    for (const k of Object.keys(slots)) delete slots[k];
    const size = pick("size", state);
    const scale = (size && size.scale) || 1;

    if (cfg.model && cfg.model.src) {
      /* A real model: parts map slot names to mesh names (exact or prefix*). */
      if (!loadedModel) {
        const gltf = await new GLTFLoader().loadAsync(cfg.model.src);
        loadedModel = gltf.scene;
      }
      const parts = cfg.model.parts || {};
      loadedModel.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        for (const [slot, names] of Object.entries(parts)) {
          if ([].concat(names).some((n) => n.endsWith("*") ? o.name.startsWith(n.slice(0, -1)) : o.name === n)) {
            o.material = slotMaterial(slot, { color: o.material.color, roughness: o.material.roughness, metalness: o.material.metalness, map: o.material.map || null });
            addTo(slot, o);
          }
        }
      });
      const box = new THREE.Box3().setFromObject(loadedModel);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      loadedModel.scale.setScalar(scale);
      loadedModel.position.y = -box.min.y * scale;
      product.add(loadedModel);
      lampRadius = sphere.radius * scale;
      lampCentre = new THREE.Vector3(0, (sphere.center.y - box.min.y) * scale, 0);
      bulb.position.copy(lampCentre);
      product.add(bulb);
      return;
    }

    starGroup = new THREE.Group();
    const r = buildStar(starGroup) * 0.62 * scale;
    starGroup.scale.setScalar(0.62 * scale);
    const mountChoice = pick("mount", state);
    lampCentre = buildMount(mountChoice ? mountChoice.id : "pendant", r);
    starGroup.position.copy(lampCentre);
    starGroup.rotation.y = 0.35;
    product.add(starGroup);
    lampRadius = r;
    bulb.position.copy(lampCentre);
    product.add(bulb);
  }

  function pick(optId, state) {
    const opt = (cfg.options || []).find((o) => o.id === optId);
    if (!opt) return null;
    return opt.choices.find((c) => c.id === state[optId]) || opt.choices[0];
  }

  /* --- applying a configuration -------------------------------------------
     Colour and material values tween so a change reads as a change and not
     a cut. Mount and size rebuild geometry and re-frame the camera. */

  let state = {};
  const tweens = [];
  function tweenColor(color, to) {
    if (reduce) { color.copy(to); return; }
    tweens.push({ from: color.clone(), to: to.clone(), target: color, t: 0 });
  }

  const lit = { level: 0, to: 0 };        /* 0 day, 0.5 evening, 1 night */

  async function apply(next, first) {
    const prev = state;
    state = Object.assign({}, next);
    const geomChanged = first || ["mount", "size"].some((k) => prev[k] !== state[k]);
    if (geomChanged) await buildProduct(state);

    for (const opt of cfg.options || []) {
      const c = pick(opt.id, state);
      if (!c) continue;
      const slot = opt.target || opt.id;
      const mat = mats[slot];
      if (opt.kind === "colour" && mat && c.color) tweenColor(mat.color, new THREE.Color(c.color));
      if (opt.kind === "material" && mat && c.material) {
        const m = c.material;
        mat.roughness = m.roughness ?? 0.6;
        mat.metalness = m.metalness ?? 0;
        mat.transmission = m.transmission ?? 0;
        mat.thickness = m.thickness ?? 0;
        mat.sheen = m.sheen ?? 0;
        mat.clearcoat = m.clearcoat ?? 0;
        mat.userData.glow = m.glow ?? 0.8;
        mat.needsUpdate = true;
      }
      if (opt.kind === "light") bulb.userData.color = kelvin(c.kelvin || 2700);
    }
    if (!bulb.userData.color) bulb.userData.color = kelvin(2700);
    if (geomChanged) frame(first ? "hero" : null, first);
    wake();
  }

  /* --- presentation ------------------------------------------------------- */

  const VIEWS = {
    hero:   (c, r) => [new THREE.Vector3(r * 2.7, c.y + r * 1.0, r * 3.8), c.clone().add(new THREE.Vector3(0, -r * 0.1, 0))],
    front:  (c, r) => [new THREE.Vector3(0, c.y + r * 0.15, r * 4.7), c],
    top:    (c, r) => [new THREE.Vector3(0.01, c.y + r * 4.8, r * 0.7), c],
    detail: (c, r) => [new THREE.Vector3(r * 1.5, c.y + r * 0.7, r * 2.1), c.clone().add(new THREE.Vector3(r * 0.35, r * 0.25, 0))]
  };
  let flight = null;
  function frame(view, instant) {
    const [pos, target] = (VIEWS[view] || VIEWS.hero)(lampCentre, Math.max(0.35, lampRadius));
    if (!view) {
      /* keep the current angle, just re-aim at the new product */
      const dir = camera.position.clone().sub(controls.target).normalize();
      pos.copy(lampCentre).add(dir.multiplyScalar(lampRadius * 4.7));
      target.copy(lampCentre);
    }
    if (instant || reduce) { camera.position.copy(pos); controls.target.copy(target); controls.update(); return; }
    flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, t: 0 };
    wake();
  }

  function setTime(level) { lit.to = level; if (reduce) lit.level = level; wake(); }

  function themeColours() {
    const bg = new THREE.Color(token("--bg-elev", "#f1f3f7"));
    return bg;
  }
  let bgDay = themeColours();
  const bgNight = new THREE.Color("#0b0d14");
  const FLOOR_LIFT = new THREE.Color("#8d929c");
  const skyBg = new THREE.Color();
  scene.background = skyBg;
  scene.fog = new THREE.Fog(skyBg, 3.2, 9);

  function light() {
    const n = lit.level;
    skyBg.copy(bgDay).lerp(bgNight, n);
    scene.fog.color.copy(skyBg);          /* Fog copies its colour; keep it in step */
    floorMat.color.copy(bgDay).lerp(FLOOR_LIFT, 0.22);
    scene.environmentIntensity = 1 - 0.9 * n;
    key.intensity = 2.2 * (1 - n);
    fill.intensity = 0.35 * (1 - 0.8 * n);
    const bc = bulb.userData.color || new THREE.Color(1, 0.85, 0.65);
    bulb.color.copy(bc);
    bulb.intensity = n * 38;
    const glow = n * 1.4;
    for (const [slot, mat] of Object.entries(mats)) {
      if (slot !== "shade") continue;
      mat.emissive.copy(bc);
      mat.emissiveIntensity = glow * (mat.userData.glow ?? 0.8);
    }
    renderer.toneMappingExposure = 1 - 0.15 * n;
  }

  /* --- loop: render only while something moves --------------------------- */

  let raf = 0, visible = true, alive = true;
  function wake() { if (!raf && visible && alive) raf = requestAnimationFrame(tick); }
  let last = performance.now();
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const moving = advance(dt);
    light();
    renderer.render(scene, camera);
    if (moving) wake();
  }
  /* One step of every animation; true while anything is still moving. */
  function advance(dt) {
    let moving = controls.update(dt);

    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 0.9);
      const e = 1 - Math.pow(1 - flight.t, 3);
      camera.position.lerpVectors(flight.p0, flight.p1, e);
      controls.target.lerpVectors(flight.t0, flight.t1, e);
      if (flight.t >= 1) flight = null;
      moving = true;
    }
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t = Math.min(1, tw.t + dt / 0.35);
      tw.target.copy(tw.from).lerp(tw.to, 1 - Math.pow(1 - tw.t, 3));
      if (tw.t >= 1) tweens.splice(i, 1);
      moving = true;
    }
    if (Math.abs(lit.to - lit.level) > 1e-3) {
      lit.level += (lit.to - lit.level) * Math.min(1, dt * 4);
      if (Math.abs(lit.to - lit.level) < 2e-3) lit.level = lit.to;
      moving = true;
    }
    if (controls.autoRotate) moving = true;
    return moving;
  }
  controls.addEventListener("change", wake);

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  }
  /* sized now, not on the observer's first callback, so the first frame is right */
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  window.addEventListener("resize", resize);

  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible) wake(); });
  io.observe(stage);

  const onTheme = () => { bgDay = themeColours(); wake(); };
  document.addEventListener("swl-theme", onTheme);

  await apply(initial || {}, true);
  frame("hero", true);
  light();
  renderer.render(scene, camera);         /* one frame now; the loop takes over from here */
  wake();

  /* --- the handle site.js drives ------------------------------------------ */
  return {
    set: (next) => apply(next, false),
    view: (name) => frame(name),
    time: (level) => setTime(level),
    spin: (on) => { controls.autoRotate = !!on && !reduce; wake(); },
    snapshot: () => { light(); renderer.render(scene, camera); return renderer.domElement.toDataURL("image/png"); },
    /* Run the animations forward without waiting on frames (tests, and
       browsers that throttle a background tab), then draw. */
    advance: (seconds) => {
      for (let t = 0; t < seconds; t += 1 / 60) if (!advance(1 / 60)) break;
      light(); renderer.render(scene, camera);
    },
    destroy: () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("swl-theme", onTheme);
      controls.dispose(); renderer.dispose(); pmrem.dispose(); envTex.dispose();
      renderer.domElement.remove();
    }
  };
}
