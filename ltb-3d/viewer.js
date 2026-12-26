/* ltb-3d 共用器材檢視器（2026-12-10；2026-12-23 加上拆解圖）
 * 程式模型：const v = await (await import('…/ltb-3d/viewer.js')).mount(容器, 'sg90', { height: 300 });
 * glb 模型：const v = await (await import('…/ltb-3d/viewer.js')).mountGLB(容器, 'motor.glb', { height: 340 });
 *   glb 要由 models/tool-glb 產線輸出（零件名稱、說明、拆開位移寫在 asset.extras.ltbParts）；沒有零件資料時回傳 null。
 *   v.set('angle', 45)；v.highlight('horn')；v.explode(1)  // 0 組合、1 完全拆開
 *   mount 選項 hideParts: ['beam']：這一頁用不到的零件不畫、不列清單、不編號；meta.zoom：模型自己的開場取景倍率（小於 1 退遠）；meta.frameBox：取景要放得下的範圍。
 * 操作：左右拖曳旋轉、兩指縮放、上下滑照樣捲頁；滾輪也是捲頁，按住 Ctrl／Command（或觸控板捏合）才縮放；下方有前、側、上視角按鈕。
 * 模型模組格式見 SPEC.md。只在需要時重畫（省電），畫面外暫停。
 */
import * as THREE from './three.js';
import { OrbitControls } from './orbit.js';

const CSS = `
.ltb3d{margin:12px 0;border:1px solid #d8d2c4;border-radius:10px;background:#faf8f3;overflow:hidden;font-size:14px;line-height:1.6;color:#2b2a27;text-align:left}
.ltb3d-stage{position:relative;max-height:calc(100vh - 24px);touch-action:pan-y;background:linear-gradient(#dfe5eb,#b9c4cf)}
.ltb3d-stage canvas{display:block;width:100%;height:100%}
.ltb3d-pins{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden}
.ltb3d-pins line{stroke:#4a473f;stroke-width:1}
.ltb3d-pins circle.dot{fill:#4a473f}
.ltb3d-pins g{pointer-events:auto;cursor:pointer}
.ltb3d-pins g circle.pin{fill:#fff;stroke:#2b2a27;stroke-width:1.4}
.ltb3d-pins g text{font:600 12px/1 system-ui,sans-serif;fill:#2b2a27;text-anchor:middle;dominant-baseline:central}
.ltb3d-pins g.on circle.pin{fill:#2f5d8a;stroke:#2f5d8a}.ltb3d-pins g.on text{fill:#fff}
.ltb3d button{font:inherit;color:inherit;cursor:pointer}
.ltb3d-reset{position:absolute;right:8px;top:8px;min-height:44px;padding:4px 12px;border:1px solid #c9c1ae;border-radius:8px;background:#fff;font-size:13px}
/* 控制列看自己有多寬來排（不看螢幕寬：檢視器也會放在抽屜、分割畫面裡）。預設是窄的排法：滑桿自成一行，按鈕留在同一列 */
.ltb3d-ctl{display:grid;gap:8px;padding:10px 12px;border-top:1px solid #e6e0d2;container-type:inline-size}
.ltb3d-ctl label{display:grid;grid-template-columns:1fr auto;align-items:center;gap:0 8px}
.ltb3d-ctl label input,.ltb3d-ctl .ltb3d-ex input{grid-column:1/-1;grid-row:2}
.ltb3d-ctl .ltb3d-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 8px}
.ltb3d-ctl .ltb3d-ex{display:contents}
.ltb3d-ctl .ltb3d-ex button{min-height:44px;padding:6px 0;border:0;border-radius:8px;background:#2f5d8a;color:#fff;font-weight:600;white-space:nowrap}
.ltb3d-ctl .ltb3d-view{display:flex;align-items:center;gap:6px}
.ltb3d-ctl .ltb3d-view span{font-size:13px;color:#6d6656;white-space:nowrap}
.ltb3d-ctl .ltb3d-view button{min-width:44px;min-height:44px;padding:6px 8px;border:1px solid #c9c1ae;border-radius:8px;background:#fff}
.ltb3d-ctl .ltb3d-ex + .ltb3d-view span{display:none}
@container (min-width:240px){.ltb3d-ctl .ltb3d-ex + .ltb3d-view span{display:inline}}
@container (min-width:400px){.ltb3d-ctl label{grid-template-columns:7.5em 1fr 4.2em;gap:8px}.ltb3d-ctl label input{grid-column:auto;grid-row:auto}}
@container (min-width:480px){.ltb3d-ctl .ltb3d-bar{grid-template-columns:auto minmax(0,1fr) auto;gap:12px}.ltb3d-ctl .ltb3d-ex button{min-width:7em;padding:6px 14px}.ltb3d-ctl .ltb3d-ex input{grid-column:auto;grid-row:auto}}
.ltb3d-ctl input[type=range]{width:100%;min-height:44px;margin:0}
.ltb3d-ctl input[type=range]:disabled{opacity:.4}
.ltb3d-ctl output{text-align:right;font-variant-numeric:tabular-nums}
.ltb3d-parts{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px}
.ltb3d-parts button{min-height:44px;padding:4px 12px;border:1px solid #c9c1ae;border-radius:8px;background:#fff;font-size:14px}
.ltb3d-parts button b{display:inline-block;min-width:1.3em;margin-right:4px;font-variant-numeric:tabular-nums;color:#6d6656}
.ltb3d-parts button[aria-pressed=true]{background:#2f5d8a;color:#fff;border-color:#2f5d8a}
.ltb3d-parts button[aria-pressed=true] b{color:#fff}
.ltb3d-desc{min-height:3.2em;padding:0 12px 8px;color:#4a473f}
.ltb3d-note{padding:6px 12px 10px;font-size:12px;color:#6d6656;border-top:1px dashed #e0d9c8}
.ltb3d-host .ltb3d{margin:0;border:0;border-radius:0}
.ltb3d-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.ltb3d-tabs button{min-height:44px;padding:6px 14px;border:1px solid #b9c4cf;border-radius:8px;background:#fff;color:#2b2a27;font:inherit;font-size:14px;cursor:pointer}
.ltb3d-tabs button[aria-pressed=true]{background:#2f5d8a;border-color:#2f5d8a;color:#fff}
.ltb3d-tip{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;padding:4px 12px;border-radius:8px;background:rgba(43,42,39,.86);color:#fff;font-size:13px;text-align:center;pointer-events:none}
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
/** 第一次在模型上滾滾輪時說一聲怎麼縮放（一頁一次，幾秒後消失；只給用滑鼠的人看，報讀略過） */
let tipDone = false;
function wheelTip(stage) {
  if (tipDone || !matchMedia('(pointer: fine)').matches) return; tipDone = true;
  const d = el('div', { class: 'ltb3d-tip', 'aria-hidden': 'true', text: '按住 Ctrl（Mac 為 Command）再滾動，可以縮放模型' }); stage.appendChild(d); setTimeout(() => d.remove(), 3500);
}
let glOK = null;
function webglOK() {
  if (glOK === null) try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); glOK = !!g; const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { glOK = false; }
  return glOK;
}

/* ---------- 程式模型 ---------- */
export async function mount(container, id, opts = {}) {
  injectCSS();
  if (!webglOK()) { container.appendChild(el('figure', { class: 'ltb3d', 'data-ltb3d': id }, [el('div', { class: 'ltb3d-fail', text: '這台裝置無法顯示 3D 模型。' })])); return null; }
  // 模型檔沿用這支檢視器網址上的 ?v=：模型改過時把 viewer.js?v= 加 1，瀏覽器才不會拿快取裡的舊模型
  const mod = await import(new URL(`./models/${id}.js${new URL(import.meta.url).search}`, import.meta.url).href);
  const h = mod.build(THREE), hide = (opts.hideParts || []).filter(k => h.parts[k]);
  const meta = hide.length ? { ...mod.meta, parts: mod.meta.parts.filter(p => !hide.includes(p.key)) } : mod.meta;
  for (const k of hide) { const o = h.parts[k], w = new THREE.Group(); w.visible = false; o.parent.add(w); w.add(o); }   // 外面包一層看不見的群組，模型的 set() 再打開也不會出現
  // 零件有 ex（完全拆開時的位移，mm，Y 朝上）就能拆解：外面包一層群組來移動，不干擾 set() 自己的動作。
  // 一個零件其實是好幾件、要往不同方向拆的（三顆馬達、三支螺桿），再用 sub: { 物件名稱: [x, y, z] } 各自加一段位移
  if (meta.parts.some(p => (p.ex && p.ex.some(v => v)) || p.sub)) {
    const moves = [], hang = (o, v) => { const w = new THREE.Group(); o.parent.add(w); w.add(o); moves.push([w, new THREE.Vector3(...v)]); };
    for (const p of meta.parts) { const o = h.parts[p.key]; for (const n in p.sub || {}) hang(o.getObjectByName(n), p.sub[n]); hang(o, p.ex || [0, 0, 0]); }
    h.explode = t => { for (const [w, v] of moves) w.position.copy(v).multiplyScalar(t); };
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
  let H = opts.height || 300;      // 之後以舞台實際高度為準（手機橫放時樣式會把它壓到比畫面矮）
  const stage = el('div', { class: 'ltb3d-stage', style: `height:${H}px` });
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement;
  cv.setAttribute('role', 'img');
  const nm = (meta.name || '').replace(/\s*3D\s*模型\s*$/, '').trim();
  cv.setAttribute('aria-label', `${nm && nm + ' '}3D 模型，左右拖曳旋轉、兩指縮放，下方有前、側、上視角按鈕。零件：${meta.parts.map(p => p.label).join('、')}`);
  stage.appendChild(cv);
  const pins = sv('svg', { class: 'ltb3d-pins', 'aria-hidden': 'true' }); stage.appendChild(pins);
  const reset = el('button', { type: 'button', class: 'ltb3d-reset', text: '重設視角' }); stage.appendChild(reset);
  box.appendChild(stage);

  const scene = new THREE.Scene(); let mkEnv = null;
  if (opts.env) {
    const { RoomEnvironment } = await import('./lib/RoomEnvironment.js');
    mkEnv = () => { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose(); }; mkEnv();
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
    const push = m => { for (let i = 0; i < 8; i++) out.push(new THREE.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(m)); };
    h.root.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (skip.has(p) || p.visible === false) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox); push(o.matrixWorld); });
    if (meta.frameBox) { bb.min.fromArray(meta.frameBox[0]); bb.max.fromArray(meta.frameBox[1]); push(h.root.matrixWorld); }      // 滑桿之後會用到的範圍也要放得下
    return out;
  }
  const camera = new THREE.PerspectiveCamera(30, 1, 0.001, 1000);
  /** rw、rh：可以用的區域占舞台寬、高的比例（只有 fitClear 會給小於 1 的值） */
  function fit(dir, rw = 1, rh = 1) {
    const pts = corners(), z = dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x);
    const T = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), ty = T * 0.9 * rh, tx = T * 0.9 * camera.aspect * rw;
    const c = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()); let d = 1, off = 0, hx = 0, hy = 0;
    for (let k = 0; k < 6; k++) {
      d = 0; const q = pts.map(p => { const v = p.clone().sub(c); return [v.dot(x), v.dot(y), v.dot(z)]; });
      for (const [a, b, e] of q) d = Math.max(d, e + Math.abs(a) / tx, e + Math.abs(b) / ty);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b, e] of q) { const s = d / (d - e || 1e-9); x0 = Math.min(x0, a * s); x1 = Math.max(x1, a * s); y0 = Math.min(y0, b * s); y1 = Math.max(y1, b * s); }
      c.addScaledVector(x, (x0 + x1) / 2).addScaledVector(y, (y0 + y1) / 2); off = Math.max(Math.abs(x0 + x1) / camera.aspect, Math.abs(y0 + y1)) / 2 / d / T;
    }
    // 拆開的方向正對鏡頭時（例如從上面看拆開的注射筒），上面的逐次修正會來回震盪、停在切邊的位置。沒收斂才改成直接算：
    // 距離由左右、上下各自頂到邊的兩個角決定，中心用二分法找兩側留白一樣的地方。收斂的情況（各模型開場、平常拆開都是）維持原本的值
    if (off > 0.002) {
      const q = pts.map(p => { const v = p.clone().sub(c); return [v.dot(x), v.dot(y), v.dot(z)]; });
      const far = (i, s) => { let a = -1e9, b = -1e9; for (const p of q) { a = Math.max(a, s * p[2] + p[i]); b = Math.max(b, s * p[2] - p[i]); } return (a + b) / 2 / s; };
      const mid = i => { let a = 1e9, b = -1e9; for (const p of q) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); }
        for (let k = 0; k < 30; k++) { const m = (a + b) / 2; let l = 0, r = 0; for (const p of q) { const s = (p[i] - m) / (d - p[2]); r = Math.max(r, s); l = Math.max(l, -s); } if (r > l) a = m; else b = m; } return (a + b) / 2; };
      d = Math.max(far(0, tx), far(1, ty)); c.addScaledVector(x, mid(0)).addScaledVector(y, mid(1));
    }
    if (meta.frameBox) for (const p of pts) { const v = p.clone().sub(c), e = (d - v.dot(z)) * T; hx = Math.max(hx, Math.abs(v.dot(x)) / e / camera.aspect); hy = Math.max(hy, Math.abs(v.dot(y)) / e); }
    return { c, d, hx, hy };      // hx、hy：模型在畫面上的半寬、半高（舞台半寬、半高的幾倍），只有 fitClear 要用
  }
  /** 有宣告 meta.frameBox 的模型：整個範圍不但要放得下，也不能被右上角的「重設視角」蓋住。
   *  會蓋到就只用「按鈕以下」或「按鈕以左」的區域，挑模型比較大的那一種；畫面整個平移過去（ox、oy，px），轉動中心不變。 */
  function fitClear(dir) {
    const bw = reset.offsetWidth + 8, bh = reset.offsetHeight + 8, all = fit(dir);
    if (W / 2 * (1 + all.hx) < W - bw - 8 || H / 2 * (1 - all.hy) > bh + 8) return { ...all, ox: 0, oy: 0 };
    const low = fit(dir, 1, 1 - bh / H), left = fit(dir, 1 - bw / W, 1);
    return low.d <= left.d ? { ...low, ox: 0, oy: bh / 2 } : { ...left, ox: -bw / 2, oy: 0 };
  }
  const controls = new OrbitControls(camera, cv); controls.enableDamping = false; controls.enablePan = false;
  // 手指：上下滑還給頁面捲動，左右拖曳轉模型，兩指縮放。orbit.js 會把畫布設成 touch-action:none，整塊舞台都不能捲頁，所以在它後面改回來
  cv.style.touchAction = 'pan-y';
  // 還沒看出方向、或正在上下滑時先不轉，捲過模型時角度才不會跟著歪；轉動中與兩指時 preventDefault，瀏覽器才不會中途改成捲頁
  let fx = 0, fy = 0, turn = null;
  const finger = e => {
    const a = e.touches[0], n = e.touches.length; if (n === 1 && e.target !== cv) return;      // 按在圖號、「重設視角」上的手指不歸這裡管，稍微滑動也要算點到
    if (n !== 1) turn = true;      // 兩指是縮放；手指都離開後，滑鼠拖曳要照常能轉
    else if (e.type === 'touchstart') { fx = a.clientX; fy = a.clientY; turn = null; }
    else if (turn === null && Math.hypot(a.clientX - fx, a.clientY - fy) > 5) turn = Math.abs(a.clientX - fx) > Math.abs(a.clientY - fy);
    controls.enableRotate = !!turn;
    if (turn && n && e.cancelable) e.preventDefault();
  };
  for (const k of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) stage.addEventListener(k, finger, { passive: false });
  // 滾輪：停在模型上也照樣捲頁，按住 Ctrl／Command 才縮放（觸控板捏合送來的就是帶 ctrlKey 的滾輪）。OrbitControls 聽的是畫布，要在外層的 capture 階段先攔；程式合成的滾輪不攔
  stage.addEventListener('wheel', e => { if (!e.isTrusted || e.ctrlKey || e.metaKey) return; e.stopPropagation(); wheelTip(stage); }, { capture: true, passive: true });
  // Mac 的 Safari 觸控板捏合送的是 gesture 事件，不是滾輪。iPhone、iPad 也會送，但那裡已經有兩指縮放，要略過
  if (!navigator.maxTouchPoints) {
    let d0 = 1;
    stage.addEventListener('gesturestart', e => { e.preventDefault(); d0 = camera.position.distanceTo(controls.target); });
    stage.addEventListener('gesturechange', e => { e.preventDefault(); const d = Math.min(controls.maxDistance, Math.max(controls.minDistance, d0 / e.scale)); camera.position.sub(controls.target).setLength(d).add(controls.target); controls.update(); render(); });
  }
  const VIEWS = { iso: [0.9, 0.55, 1.2], front: [0, 0.0001, 1], side: [1, 0.0001, 0], top: [0, 1, 0.0001], back: [0, 0.0001, -1] };
  let viewDir = opts.view || meta.view || VIEWS.iso, fitD = 1, t = 0;
  function frame(dir, zoom) {
    const f = meta.frameBox && W ? fitClear(dir) : fit(dir); fitD = f.d;
    if (f.ox !== undefined) camera.setViewOffset(W, H, -f.ox, -f.oy, W, H);
    camera.near = f.d / 100; camera.far = f.d * 20; camera.updateProjectionMatrix();
    controls.minDistance = f.d * 0.25; controls.maxDistance = f.d * 4;
    controls.target.copy(f.c); camera.position.copy(f.c).addScaledVector(dir.clone().normalize(), f.d * zoom); controls.update(); render();
  }
  const Z = 1 / (opts.zoom || meta.zoom || 1), home = () => frame(new THREE.Vector3(...viewDir), Z);
  /** 保留使用者目前的角度與縮放倍率，只跟著零件散開調整距離 */
  const reframe = () => { const off = camera.position.clone().sub(controls.target); frame(off, off.length() / fitD); };
  let W = 0;
  function resize() {
    const w = stage.clientWidth, hh = stage.clientHeight; if (!w || !hh || (w === W && hh === H)) return; const first = !W; W = w; H = hh;
    renderer.setSize(w, H, false); camera.aspect = w / H; camera.updateProjectionMatrix(); pins.setAttribute('viewBox', `0 0 ${w} ${H}`);
    if (first) home(); else reframe();
  }
  let pending = false, visible = true, dead = false;
  function render() {
    if (pending || !visible || dead) return; pending = true;
    requestAnimationFrame(() => { pending = false; if (dead) return; renderer.render(scene, camera); drawPins(); });
  }
  controls.addEventListener('change', render);
  // 系統收回繪圖資源（切到背景、記憶體吃緊）再還回來時，three 會自己重建幾何與材質，但環境貼圖是算出來的、沒有原始檔，不重算金屬會變全黑、畫面也要重畫。
  // 已經 dispose 的不處理：那是自己要求釋放的，不可以再要回來
  cv.addEventListener('webglcontextlost', e => { if (!dead) e.preventDefault(); });
  cv.addEventListener('webglcontextrestored', () => { if (dead) return; if (mkEnv) mkEnv(); render(); });
  reset.addEventListener('click', home);
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) render(); }) : null;
  if (io) io.observe(stage);

  // ---- 圖號氣泡（拆開到三成以上，或點了某個零件時顯示）
  /** 引線指的點：零件表面上離外框中心最近的一點（L 形、環形零件的外框中心常落在空白處）。
   *  找一次要掃過幾萬個三角面，所以只找一次，但記的是「哪個 mesh 的哪一片三角面」而不是座標：拉參數滑桿時零件會在自己的群組裡移動、伸縮、變形，
   *  引線跟著那一片走，不會停在原處指著空白，拖曳也不會卡。那個 mesh 被藏起來或換了幾何才重找；整個零件都藏起來就不畫引線。 */
  const anchors = {}, vt = new THREE.Vector3(), seen = o => { for (; o; o = o.parent) if (o.visible === false) return false; return true; };
  /** 第 i 片三角面目前的中心（世界座標） */
  function mid(o, i, q) { const P = o.geometry.attributes.position, I = o.geometry.index; q.set(0, 0, 0); for (let j = 0; j < 3; j++) q.add(vt.fromBufferAttribute(P, I ? I.getX(i + j) : i + j)); return q.divideScalar(3).applyMatrix4(o.matrixWorld); }
  function pick(g, pin) {
    g.updateWorldMatrix(true, true); const bb = new THREE.Box3().setFromObject(g), c = pin ? g.localToWorld(new THREE.Vector3(...pin)) : bb.getCenter(new THREE.Vector3()), q = new THREE.Vector3(); let best = null, bd = Infinity; if (bb.isEmpty()) return null;
    g.traverse(o => { if (!o.isMesh || !seen(o)) return; const I = o.geometry.index, n = I ? I.count : o.geometry.attributes.position.count, st = 3 * Math.max(1, Math.floor(n / 9000));
      for (let i = 0; i + 2 < n; i += st) { const d = mid(o, i, q).distanceToSquared(c); if (d < bd) { bd = d; best = { o, geo: o.geometry, i }; } } });
    return best;
  }
  function anchor(k) {
    let a = anchors[k]; if (!a || a.o.geometry !== a.geo || !seen(a.o)) a = anchors[k] = pick(h.parts[k]);
    return a && mid(a.o, a.i, new THREE.Vector3());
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
      for (const q of a) { q.px = Math.min(W - R - 3, Math.max(R + 3, q.px)); q.py = Math.min(H - R - 3, Math.max(R + 3, q.py)); if (q.px > W - 100 && q.py < 54 + R) q.py = 54 + R; }
      if (!moved) break;
    }
    for (const q of a) { pins.appendChild(sv('line', { x1: q.x, y1: q.y, x2: q.px, y2: q.py })); pins.appendChild(sv('circle', { class: 'dot', cx: q.x, cy: q.y, r: 2 })); }
    for (const q of a) {
      const g = sv('g', { class: q.k === cur ? 'on' : '', 'data-ltb-hit': '1' });      // data-ltb-hit：App 的放大點擊區程式會略過
      g.appendChild(sv('circle', { cx: q.px, cy: q.py, r: R + 7, fill: 'transparent' })); g.appendChild(sv('circle', { class: 'pin', cx: q.px, cy: q.py, r: R })); const tx = sv('text', { x: q.px, y: q.py }); tx.textContent = single[q.k]; g.appendChild(tx);
      g.addEventListener('click', () => highlight(cur === q.k ? null : q.k)); pins.appendChild(g);
    }
  }

  // ---- 控制列：拆開滑桿＋視角按鈕＋參數滑桿
  const ctl = el('div', { class: 'ltb3d-ctl' }), bar = el('div', { class: 'ltb3d-bar' }); let exIn, exBtn, anim = 0;
  function explode(v, fromUI) {
    if (!canEx) return; t = Math.max(0, Math.min(1, +v)); h.explode(t);
    // 有 rest 的滑桿（隔震墊的位移）：變了形就拆不開、零件會互相穿過，所以一拆就回到 rest 值，組回去才能再拉
    for (const c of meta.controls) if (c.rest !== undefined) { const i = inputs[c.key], lock = t > 0; if (lock) h.set(c.key, c.rest); if (i) { if (lock) i.value = c.rest; if (i.disabled !== lock) { i.disabled = lock; outputs[c.key].textContent = lock ? '組回去才能拉' : fmt(c, +i.value); } } }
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
    bar.appendChild(el('div', { class: 'ltb3d-ex' }, [exBtn, exIn]));
  }
  // 手指上下滑是捲頁，鍵盤和報讀也轉不動畫布，所以用按鈕換視角。只移動鏡頭、不改 viewDir，按「重設視角」才回得到開場的角度
  bar.appendChild(el('div', { class: 'ltb3d-view', role: 'group', 'aria-label': '視角' }, [el('span', { 'aria-hidden': 'true', text: '視角' }), ...[['front', '前'], ['side', '側'], ['top', '上']].map(([k, s]) => {
    const b = el('button', { type: 'button', 'aria-label': `從${s}面看`, text: s }); b.addEventListener('click', () => frame(new THREE.Vector3(...VIEWS[k]), Z)); return b;
  })]));
  ctl.appendChild(bar);
  const outputs = {}, inputs = {};
  if (opts.controls !== false) for (const c of meta.controls) {
    const inp = el('input', { type: 'range', min: c.min, max: c.max, step: c.step, value: c.value, 'aria-label': c.label }), out = el('output', { text: fmt(c, c.value) });
    inp.addEventListener('input', () => { const v = +inp.value; h.set(c.key, v); out.textContent = fmt(c, v); render(); box.dispatchEvent(new CustomEvent('ltb3d-change', { detail: { key: c.key, value: v } })); });
    ctl.appendChild(el('label', {}, [el('span', { text: c.label }), inp, out])); inputs[c.key] = inp; outputs[c.key] = out;
  }
  box.appendChild(ctl);
  meta.controls.forEach(c => h.set(c.key, c.value));
  // 中央會被別的零件擋住的，模型用 pin 指定圖號落點（組合、滑桿在預設值時的零件座標，mm）；趁還沒拆開先認定是哪一片，之後跟著它走
  meta.parts.forEach(p => { if (p.pin) anchors[p.key] = pick(h.parts[p.key], p.pin); });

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
