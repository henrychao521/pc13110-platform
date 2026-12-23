/* ltb-3d 共用器材檢視器（2026-12-10；2026-12-23 加上拆解圖）
 * 程式模型：const v = await (await import('…/ltb-3d/viewer.js')).mount(容器, 'sg90', { height: 300 });
 * glb 模型：const v = await (await import('…/ltb-3d/viewer.js')).mountGLB(容器, 'motor.glb', { height: 340 });
 *   glb 要由 models/tool-glb 產線輸出（零件名稱、說明、拆開位移寫在 asset.extras.ltbParts）；沒有零件資料時回傳 null。
 *   v.set('angle', 45)；v.highlight('horn')；v.explode(1)  // 0 組合、1 完全拆開
 * 模型模組格式見 SPEC.md。只在需要時重畫（省電），畫面外暫停。
 */
import * as THREE from './three.js';
import { OrbitControls } from './orbit.js';

const CSS = `
.ltb3d{margin:12px 0;border:1px solid #d8d2c4;border-radius:10px;background:#faf8f3;overflow:hidden;font-size:14px;line-height:1.6;color:#2b2a27;text-align:left}
.ltb3d-stage{position:relative;touch-action:pan-y;background:linear-gradient(#dfe5eb,#b9c4cf)}
.ltb3d-stage canvas{display:block;width:100%;height:100%}
.ltb3d-pins{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden}
.ltb3d-pins line{stroke:#4a473f;stroke-width:1}
.ltb3d-pins circle.dot{fill:#4a473f}
.ltb3d-pins g{pointer-events:auto;cursor:pointer}
.ltb3d-pins g circle.pin{fill:#fff;stroke:#2b2a27;stroke-width:1.4}
.ltb3d-pins g text{font:600 12px/1 system-ui,sans-serif;fill:#2b2a27;text-anchor:middle;dominant-baseline:central}
.ltb3d-pins g.on circle.pin{fill:#2f5d8a;stroke:#2f5d8a}.ltb3d-pins g.on text{fill:#fff}
.ltb3d button{font:inherit;color:inherit;cursor:pointer}
.ltb3d-reset{position:absolute;right:8px;top:8px;min-height:36px;padding:4px 12px;border:1px solid #c9c1ae;border-radius:8px;background:#fff;font-size:13px}
.ltb3d-ctl{display:grid;gap:8px;padding:10px 12px;border-top:1px solid #e6e0d2}
.ltb3d-ctl label{display:grid;grid-template-columns:7.5em 1fr 4.2em;align-items:center;gap:8px}
.ltb3d-ctl .ltb3d-ex{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px}
.ltb3d-ctl .ltb3d-ex button{min-height:44px;min-width:7em;padding:6px 14px;border:0;border-radius:8px;background:#2f5d8a;color:#fff;font-weight:600}
.ltb3d-ctl input[type=range]{width:100%;min-height:32px;margin:0}
.ltb3d-ctl output{text-align:right;font-variant-numeric:tabular-nums}
.ltb3d-parts{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px}
.ltb3d-parts button{min-height:40px;padding:4px 12px;border:1px solid #c9c1ae;border-radius:8px;background:#fff;font-size:14px}
.ltb3d-parts button b{display:inline-block;min-width:1.3em;margin-right:4px;font-variant-numeric:tabular-nums;color:#6d6656}
.ltb3d-parts button[aria-pressed=true]{background:#2f5d8a;color:#fff;border-color:#2f5d8a}
.ltb3d-parts button[aria-pressed=true] b{color:#fff}
.ltb3d-desc{min-height:3.2em;padding:0 12px 8px;color:#4a473f}
.ltb3d-note{padding:6px 12px 10px;font-size:12px;color:#6d6656;border-top:1px dashed #e0d9c8}
.ltb3d-host .ltb3d{margin:0;border:0;border-radius:0}
.ltb3d-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.ltb3d-tabs button{min-height:44px;padding:6px 14px;border:1px solid #b9c4cf;border-radius:8px;background:#fff;color:#2b2a27;font:inherit;font-size:14px;cursor:pointer}
.ltb3d-tabs button[aria-pressed=true]{background:#2f5d8a;border-color:#2f5d8a;color:#fff}
.ltb3d-fail{padding:16px;color:#7a3b2e}
`;
function injectCSS() {
  if (document.getElementById('ltb3d-css')) return;
  const s = document.createElement('style'); s.id = 'ltb3d-css'; s.textContent = CSS; document.head.appendChild(s);
}
function el(tag, attrs, kids) {
  const e = document.createElement(tag);
  for (const k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
  (kids || []).forEach(c => c && e.appendChild(c));
  return e;
}
function sv(tag, attrs) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); return e; }
let glOK = null;
function webglOK() {
  if (glOK === null) try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); glOK = !!g; const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { glOK = false; }
  return glOK;
}

/* ---------- 程式模型 ---------- */
export async function mount(container, id, opts = {}) {
  injectCSS();
  if (!webglOK()) { container.appendChild(el('figure', { class: 'ltb3d', 'data-ltb3d': id }, [el('div', { class: 'ltb3d-fail', text: '這台裝置無法顯示 3D 模型。' })])); return null; }
  const mod = await import(new URL(`./models/${id}.js`, import.meta.url).href);
  const meta = mod.meta, h = mod.build(THREE);
  // 零件有 ex（完全拆開時的位移，mm，Y 朝上）就能拆解：外面包一層群組來移動，不干擾 set() 自己的動作
  if (meta.parts.some(p => p.ex && p.ex.some(v => v))) {
    const wrap = {};
    for (const p of meta.parts) { const o = h.parts[p.key], w = new THREE.Group(); o.parent.add(w); w.add(o); wrap[p.key] = [w, new THREE.Vector3(...(p.ex || [0, 0, 0]))]; }
    h.explode = t => { for (const k in wrap) wrap[k][0].position.copy(wrap[k][1]).multiplyScalar(t); };
  }
  const note = `程式建模示意，尺寸依${/^[A-Za-z0-9]/.test(meta.sizeSource) ? ' ' : ''}${meta.sizeSource}。單位 mm。`;
  return stageUp(container, id, meta, h, { note, env: meta.env !== false && meta.version >= 2, ...opts });
}

/* ---------- glb 模型（帶零件資料） ---------- */
let loaderP = null;
function loader() {
  return loaderP || (loaderP = Promise.all([import('./lib/GLTFLoader.js'), import('./lib/DRACOLoader.js')]).then(([G, D]) => {
    const d = new D.DRACOLoader(); d.setDecoderPath(new URL('./lib/draco/', import.meta.url).href); d.setWorkerLimit(1);
    const g = new G.GLTFLoader(); g.setDRACOLoader(d); return g;
  }));
}
export async function loadGLB(url) {
  const g = await (await loader()).loadAsync(url);
  const list = g.asset && g.asset.extras && g.asset.extras.ltbParts;
  if (!list || !list.length) return null;
  const root = new THREE.Group(); root.add(g.scene);
  const parts = {}, base = {}, ex = {}, mats = {};
  const byName = {}; g.scene.traverse(o => { byName[(o.userData && o.userData.name) || o.name] = o; });
  for (const p of list) {
    const grp = new THREE.Group(); grp.name = p.key; g.scene.add(grp); parts[p.key] = grp; mats[p.key] = [];
    for (const n of p.nodes) { const o = byName[n] || byName[THREE.PropertyBinding.sanitizeNodeName(n)]; if (!o) throw new Error('glb 缺零件 ' + n); grp.add(o); }
    grp.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.userData.c0 = o.material.color.clone(); mats[p.key].push(o.material); } });
    ex[p.key] = new THREE.Vector3(p.ex[0], p.ex[2], -p.ex[1]).multiplyScalar(0.001);   // 建模座標（Z 上、mm）→ glb（Y 上、m）
  }
  const h = {
    root, parts, set() {}, explode(t) { for (const k in parts) parts[k].position.copy(ex[k]).multiplyScalar(t); },
    highlight(key) {
      for (const k in mats) for (const m of mats[k]) {
        const on = k === key; if (on) m.color.set(0xf08a1d); else m.color.copy(m.userData.c0); m.emissive.set(on ? 0x7a3000 : 0x000000);
        const fade = key && !on; m.transparent = !!fade; m.opacity = fade ? 0.28 : 1; m.depthWrite = !fade; m.needsUpdate = true;
      }
    },
    dispose() { root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
  };
  const canEx = list.filter(p => p.ex.some(v => v)).length > 0;
  if (!canEx) delete h.explode;
  return { meta: { name: '', controls: [], parts: list.map(p => ({ key: p.key, label: p.zh, desc: p.desc })) }, h };
}
export async function mountGLB(container, url, opts = {}) {
  injectCSS();
  if (!webglOK()) return null;
  const r = await loadGLB(url); if (!r) return null;
  r.meta.name = opts.name || '';
  return stageUp(container, url.split('/').pop().split('.')[0], r.meta, r.h, { env: true, note: '零件拆開的方向和距離是為了看清楚，不是實際的拆卸步驟。', ...opts });
}

/* ---------- 共用舞台 ---------- */
async function stageUp(container, id, meta, h, opts) {
  const box = el('figure', { class: 'ltb3d', 'data-ltb3d': id }); container.appendChild(box);
  const H = opts.height || 300;
  const stage = el('div', { class: 'ltb3d-stage', style: `height:${H}px` });
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', `${meta.name} 3D 模型，可以用手指旋轉、兩指縮放。零件：${meta.parts.map(p => p.label).join('、')}`);
  stage.appendChild(cv);
  const pins = sv('svg', { class: 'ltb3d-pins', 'aria-hidden': 'true' }); stage.appendChild(pins);
  const reset = el('button', { type: 'button', class: 'ltb3d-reset', text: '重設視角' }); stage.appendChild(reset);
  box.appendChild(stage);

  const scene = new THREE.Scene();
  if (opts.env) {
    const { RoomEnvironment } = await import('./lib/RoomEnvironment.js');
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose();
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(1, 2, 1.5); scene.add(sun);
  } else {
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8578, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(1, 2, 1.5); scene.add(sun);
  }
  scene.add(h.root);
  const canEx = !!h.explode && opts.explode !== false;
  const single = {}; meta.parts.forEach((p, i) => { single[p.key] = i + 1; });

  // 取景：把每個零件外框的八個角投影到畫面，算出剛好放得下的距離（拆開時跟著退遠）
  const skip = new Set((opts.frameIgnore || []).map(k => h.parts[k]).filter(Boolean));
  function corners() {
    h.root.updateMatrixWorld(true); const out = [], bb = new THREE.Box3();
    h.root.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (skip.has(p) || p.visible === false) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox);
      for (let i = 0; i < 8; i++) out.push(new THREE.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld)); });
    return out;
  }
  const camera = new THREE.PerspectiveCamera(30, 1, 0.001, 1000);
  function fit(dir) {
    const pts = corners(), z = dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x);
    const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.9, tx = ty * camera.aspect;
    const c = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()); let d = 1;
    for (let k = 0; k < 6; k++) {
      d = 0; const q = pts.map(p => { const v = p.clone().sub(c); return [v.dot(x), v.dot(y), v.dot(z)]; });
      for (const [a, b, e] of q) d = Math.max(d, e + Math.abs(a) / tx, e + Math.abs(b) / ty);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b, e] of q) { const s = d / (d - e || 1e-9); x0 = Math.min(x0, a * s); x1 = Math.max(x1, a * s); y0 = Math.min(y0, b * s); y1 = Math.max(y1, b * s); }
      c.addScaledVector(x, (x0 + x1) / 2).addScaledVector(y, (y0 + y1) / 2);
    }
    return { c, d };
  }
  const controls = new OrbitControls(camera, cv); controls.enableDamping = false; controls.enablePan = false;
  const VIEWS = { iso: [0.9, 0.55, 1.2], front: [0, 0.0001, 1], side: [1, 0.0001, 0], top: [0, 1, 0.0001], back: [0, 0.0001, -1] };
  let viewDir = opts.view || meta.view || VIEWS.iso, fitD = 1, t = 0;
  function frame(dir, zoom) {
    const f = fit(dir); fitD = f.d;
    camera.near = f.d / 100; camera.far = f.d * 20; camera.updateProjectionMatrix();
    controls.minDistance = f.d * 0.25; controls.maxDistance = f.d * 4;
    controls.target.copy(f.c); camera.position.copy(f.c).addScaledVector(dir.clone().normalize(), f.d * zoom); controls.update(); render();
  }
  const home = () => frame(new THREE.Vector3(...viewDir), 1 / (opts.zoom || 1));
  /** 保留使用者目前的角度與縮放倍率，只跟著零件散開調整距離 */
  const reframe = () => { const off = camera.position.clone().sub(controls.target); frame(off, off.length() / fitD); };
  let W = 0;
  function resize() {
    const w = stage.clientWidth; if (!w || w === W) return; const first = !W; W = w;
    renderer.setSize(w, H, false); camera.aspect = w / H; camera.updateProjectionMatrix(); pins.setAttribute('viewBox', `0 0 ${w} ${H}`);
    if (first) home(); else reframe();
  }
  let pending = false, visible = true, dead = false;
  function render() {
    if (pending || !visible || dead) return; pending = true;
    requestAnimationFrame(() => { pending = false; if (dead) return; renderer.render(scene, camera); drawPins(); });
  }
  controls.addEventListener('change', render);
  reset.addEventListener('click', home);
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) render(); }) : null;
  if (io) io.observe(stage);

  // ---- 圖號氣泡（拆開到三成以上，或點了某個零件時顯示）
  /** 引線指的點：零件表面上離外框中心最近的一點（L 形、環形零件的外框中心常落在空白處） */
  const anchors = {};
  function anchor(k) {
    const g = h.parts[k]; if (!anchors[k]) {
      g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3()), v = new THREE.Vector3(); if (bb.isEmpty()) return null;
      const best = new THREE.Vector3(); let bd = Infinity;
      g.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, st = 3 * Math.max(1, Math.floor(n / 9000)), q = new THREE.Vector3();
        for (let i = 0; i + 2 < n; i += st) { q.set(0, 0, 0); for (let j = 0; j < 3; j++) q.add(v.fromBufferAttribute(P, I ? I.getX(i + j) : i + j)); q.divideScalar(3).applyMatrix4(o.matrixWorld); const d = q.distanceToSquared(c); if (d < bd) { bd = d; best.copy(q); } } });
      anchors[k] = best.applyMatrix4(inv);
    }
    return anchors[k].clone().applyMatrix4(g.matrixWorld);
  }
  function drawPins() {
    const show = canEx && t > 0.3; const list = [];
    meta.parts.forEach(p => { if (show || cur === p.key) list.push(p.key); });
    pins.textContent = ''; if (!list.length || !W) return;
    const R = 11;
    const a = list.map(k => { const v = anchor(k); if (!v) return null; v.project(camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; return { k, x, y, px: x, py: y - 16 }; }).filter(Boolean);
    for (let n = 0; n < 60; n++) {
      let moved = false;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
        let dx = a[j].px - a[i].px, dy = a[j].py - a[i].py, d = Math.hypot(dx, dy); if (d >= 2 * R + 5) continue;
        if (d < 0.01) { dx = 1; dy = 0.3 * (j - i); d = Math.hypot(dx, dy); } const m = (2 * R + 5 - d) / 2; dx /= d; dy /= d;
        a[i].px -= dx * m; a[i].py -= dy * m; a[j].px += dx * m; a[j].py += dy * m; moved = true;
      }
      for (const q of a) { q.px = Math.min(W - R - 3, Math.max(R + 3, q.px)); q.py = Math.min(H - R - 3, Math.max(R + 3, q.py)); if (q.px > W - 100 && q.py < 50 + R) q.py = 50 + R; }
      if (!moved) break;
    }
    for (const q of a) { pins.appendChild(sv('line', { x1: q.x, y1: q.y, x2: q.px, y2: q.py })); pins.appendChild(sv('circle', { class: 'dot', cx: q.x, cy: q.y, r: 2 })); }
    for (const q of a) {
      const g = sv('g', { class: q.k === cur ? 'on' : '', 'data-ltb-hit': '1' });      // data-ltb-hit：App 的放大點擊區程式會略過
      g.appendChild(sv('circle', { cx: q.px, cy: q.py, r: R + 7, fill: 'transparent' })); g.appendChild(sv('circle', { class: 'pin', cx: q.px, cy: q.py, r: R })); const tx = sv('text', { x: q.px, y: q.py }); tx.textContent = single[q.k]; g.appendChild(tx);
      g.addEventListener('click', () => highlight(cur === q.k ? null : q.k)); pins.appendChild(g);
    }
  }

  // ---- 控制列：拆開滑桿＋參數滑桿
  const ctl = el('div', { class: 'ltb3d-ctl' }); let exIn, exBtn, anim = 0;
  function explode(v, fromUI) {
    if (!canEx) return; t = Math.max(0, Math.min(1, +v)); h.explode(t);
    if (exIn && !fromUI) exIn.value = t * 100; if (exBtn) exBtn.textContent = t > 0.5 ? '組回去' : '拆開看';
    if (W) reframe();
  }
  function animateTo(to) {
    cancelAnimationFrame(anim); const from = t, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 900;
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; explode(from + (to - from) * e); if (k < 1 && !dead) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  if (canEx) {
    exBtn = el('button', { type: 'button', text: '拆開看' }); exIn = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': '零件拆開的程度' });
    exBtn.addEventListener('click', () => animateTo(t > 0.5 ? 0 : 1)); exIn.addEventListener('input', () => { cancelAnimationFrame(anim); explode(exIn.value / 100, true); });
    ctl.appendChild(el('div', { class: 'ltb3d-ex' }, [exBtn, exIn]));
  }
  const outputs = {}, inputs = {};
  if (opts.controls !== false) for (const c of meta.controls) {
    const inp = el('input', { type: 'range', min: c.min, max: c.max, step: c.step, value: c.value, 'aria-label': c.label }), out = el('output', { text: fmt(c, c.value) });
    inp.addEventListener('input', () => { const v = +inp.value; h.set(c.key, v); out.textContent = fmt(c, v); render(); box.dispatchEvent(new CustomEvent('ltb3d-change', { detail: { key: c.key, value: v } })); });
    ctl.appendChild(el('label', {}, [el('span', { text: c.label }), inp, out])); inputs[c.key] = inp; outputs[c.key] = out;
  }
  if (ctl.children.length) box.appendChild(ctl);
  meta.controls.forEach(c => h.set(c.key, c.value));

  // ---- 零件表
  const desc = el('div', { class: 'ltb3d-desc', 'aria-live': 'polite' });
  const partsBar = el('div', { class: 'ltb3d-parts', role: 'group', 'aria-label': '零件' });
  let cur = null; const btns = {};
  const HINT = canEx ? '點零件名稱或圖上的號碼，看它的作用。' : '';
  for (const p of meta.parts) {
    const b = el('button', { type: 'button', 'aria-pressed': 'false' }, [canEx ? el('b', { text: single[p.key] }) : null, el('span', { text: p.label })]);
    b.addEventListener('click', () => highlight(cur === p.key ? null : p.key)); partsBar.appendChild(b); btns[p.key] = b;
  }
  function highlight(k) {
    cur = k; h.highlight(k);
    for (const key in btns) btns[key].setAttribute('aria-pressed', String(key === k));
    const p = meta.parts.find(x => x.key === k); desc.textContent = p ? `${p.label}：${p.desc}` : HINT; render();
  }
  desc.textContent = HINT;
  box.appendChild(partsBar); box.appendChild(desc);
  if (opts.note) box.appendChild(el('figcaption', { class: 'ltb3d-note', text: opts.note }));

  resize();
  function fmt(c, v) { const d = (String(c.step).split('.')[1] || '').length; return (+v).toFixed(d) + (c.unit || ''); }
  const api = {
    meta, box, handle: h, canExplode: canEx,
    set(key, v) { h.set(key, v); const c = meta.controls.find(x => x.key === key); if (c && inputs[key]) { inputs[key].value = v; outputs[key].textContent = fmt(c, v); } render(); },
    highlight, explode: v => explode(v),
    /** 視角：'iso'｜'front'｜'side'｜'top'｜'back'（截圖、講義用） */
    view(name) { viewDir = VIEWS[name] || (Array.isArray(name) ? name : VIEWS.iso); home(); },
    get(key) { return h.get ? h.get(key) : undefined; },
    capture() { renderer.render(scene, camera); drawPins(); return cv.toDataURL('image/png'); },
    dispose() { dead = true; cancelAnimationFrame(anim); ro.disconnect(); if (io) io.disconnect(); controls.dispose(); h.dispose(); if (scene.environment) scene.environment.dispose(); renderer.dispose(); renderer.forceContextLoss(); box.remove(); }
  };
  box.ltb3d = api;      // 自我測試、截圖用
  return api;
}
