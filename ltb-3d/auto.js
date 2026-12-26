/* 把頁面上的 <model-viewer> 升級成可拆解的檢視器（2026-12-23）。
 * 用法：<script type="module" src="../../ltb-3d/auto.js"></script>；頁面原本的分頁按鈕照舊改 model-viewer 的 src 就好。
 * glb 沒有零件資料、或裝置不能用 WebGL 時，維持原本的 model-viewer。
 * 程式模型：<div data-ltb3d-model="ball-bearing" data-names="滾珠軸承"></div>；多件用逗號隔開，會出現切換鈕。
 * 選用屬性：data-view="x,y,z"（起始視角）、data-no-parts（這一個不升級）。 */
import { mount, mountGLB } from './viewer.js?v=8';
const HEIGHT = 360;
/** 報讀用的名稱。用分頁鈕換模型的頁，按鈕帶 data-src：找檔名和目前模型相同的那一顆，用它的字（固定的 alt 換了模型就會念錯）；沒有分頁鈕才用 alt。 */
const fileOf = u => (u || '').split(/[?#]/)[0].split('/').pop();
const nameOf = (mv, src) => { const b = [...document.querySelectorAll('button[data-src]')].find(x => fileOf(x.dataset.src) === fileOf(src)); return ((b && b.textContent) || mv.getAttribute('alt') || '').trim(); };
async function upgrade(mv) {
  if (mv.dataset.ltb3d || mv.hasAttribute('data-no-parts')) return; mv.dataset.ltb3d = '1';
  const host = document.createElement('div'); host.className = 'ltb3d-host'; mv.after(host);
  const shown = mv.style.display; let v = null, seq = 0, last = '';
  async function sync() {
    const src = mv.getAttribute('src'); if (!src || src === last) return; last = src; const my = ++seq;
    let next = null;
    try {
      const tmp = document.createElement('div'); host.appendChild(tmp);
      const view = (mv.dataset.view || '').split(',').map(Number);
      next = await mountGLB(tmp, new URL(src, document.baseURI).href, { height: Math.max(HEIGHT, mv.clientHeight || 0), name: nameOf(mv, src), view: view.length === 3 && view.every(isFinite) ? view : undefined });
      if (!next) tmp.remove();
    } catch (e) { console.warn('ltb-3d 改用原本的檢視器：', e); }
    if (my !== seq) { if (next) next.dispose(); return; }
    if (v) v.dispose(); v = next;
    mv.style.display = v ? 'none' : shown;
  }
  new MutationObserver(sync).observe(mv, { attributes: true, attributeFilter: ['src'] });
  sync();
}
async function models(box) {
  const ids = box.dataset.ltb3dModel.split(',').map(x => x.trim()), names = (box.dataset.names || '').split(',').map(x => x.trim());
  const host = document.createElement('div'); let v = null, seq = 0; const btns = [];
  async function show(i) {
    const my = ++seq; btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    if (v) { v.dispose(); v = null; } host.textContent = '';
    const next = await mount(host, ids[i], { height: HEIGHT }); if (my !== seq) { if (next) next.dispose(); return; } v = next;
  }
  if (ids.length > 1) {
    const bar = document.createElement('div'); bar.className = 'ltb3d-tabs'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '選擇模型');
    ids.forEach((id, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = names[i] || id; b.addEventListener('click', () => show(i)); bar.appendChild(b); btns.push(b); }); box.appendChild(bar);
  }
  box.appendChild(host); box.style.minHeight = '';
  try { await show(0); } catch (e) { console.error('ltb-3d', e); host.textContent = '3D 模型載入失敗，回上一頁再打開。'; }
}
/** 自我測試用：不等捲到畫面就載入（App 會把段落收合，收起來的不會自動載入） */
window.ltb3dLoad = e => { if (io) io.unobserve(e); if (e.dataset.ltb3dRun) return; run(e); };
const run = e => { if (e.dataset.ltb3dRun) return; e.dataset.ltb3dRun = '1'; return e.tagName === 'MODEL-VIEWER' ? upgrade(e) : models(e); };
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { rootMargin: '500px' }) : null;
function scan() { document.querySelectorAll('model-viewer:not([data-ltb3d]):not([data-ltb3d-wait]), [data-ltb3d-model]:not([data-ltb3d-wait])').forEach(m => { m.dataset.ltb3dWait = '1'; if (m.dataset.ltb3dModel) m.style.minHeight = HEIGHT + 'px'; io ? io.observe(m) : run(m); }); }
scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
