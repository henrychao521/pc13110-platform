/* ============================================================
 * 專題規劃器 — jsMind 心智圖 + Frappe Gantt 甘特圖
 * ============================================================ */

const MIND_KEY  = 'pc13110_ch1_mind';
const GANTT_KEY = 'pc13110_ch1_gantt';
let interacted = false;

/* 甘特圖函式庫拖進度圓點時會寫一個它自己忘了宣告的變數，在嚴格模式下會出錯、圓點拖不動。
   在這裡先宣告成全域變數（一定要用 var），函式庫就寫得進去 */
var y_on_start = 0;

function markInteracted() {
  if (interacted) return;
  interacted = true;
  document.getElementById('doneBtn').disabled = false;
}

/* ---- 預設心智圖 ---- */
function defaultMind() {
  return {
    meta: { name: 'pc13110-project', author: 'student', version: '1.0' },
    format: 'node_tree',
    data: {
      id: 'root', topic: '我的工程專題',
      children: [
        { id: 'b1', topic: '🎯 界定問題', direction: 'left', children: [
          { id: 'b1a', topic: '使用者是誰？' }, { id: 'b1b', topic: '限制條件（成本/尺寸）' } ] },
        { id: 'b2', topic: '🔍 研究調查', direction: 'right', children: [
          { id: 'b2a', topic: '既有方案有哪些？' }, { id: 'b2b', topic: '需要的背景知識' } ] },
        { id: 'b3', topic: '💡 構思設計', direction: 'left', children: [
          { id: 'b3a', topic: '創意發想' }, { id: 'b3b', topic: 'CAD 草圖' } ] },
        { id: 'b4', topic: '🔧 製作原型', direction: 'right', children: [
          { id: 'b4a', topic: '材料與元件' }, { id: 'b4b', topic: '加工方式' } ] },
        { id: 'b5', topic: '📊 測試改進', direction: 'left', children: [
          { id: 'b5a', topic: '測試方法' }, { id: 'b5b', topic: '改進記錄' } ] },
      ],
    },
  };
}

/* ---- 編輯節點時別被鍵盤蓋住 ----
 * jsMind 的編輯框是臨時放進節點裡的，手機鍵盤升起後常常剛好在鍵盤底下。
 * 鍵盤升好（可見範圍改變）後，把編輯框捲到看得見的範圍中段；沒有螢幕鍵盤的電腦上不會觸發。 */
document.addEventListener('focusin', e => {
  const box = e.target;
  if (!box.classList || !box.classList.contains('jsmind-editor') || !window.visualViewport) return;
  const vv = window.visualViewport;
  const center = () => {
    if (!box.isConnected) return;
    // 換成「離可見範圍上緣多遠」。不能直接減 vv.offsetTop：iPhone App 的網頁元件把它和頁面捲動量重複計算，會把看得到的框推走
    const r = box.getBoundingClientRect(), shift = window.scrollY - vv.pageTop;
    const top = r.top + shift, bottom = r.bottom + shift;
    // 上緣留給頂端列、下緣留給 App 的卡片列；已經在中段就不動。直接到位，不用平滑捲動（還在動就再算一次會來回跑）
    if (top < 90 || bottom > vv.height - 110) window.scrollBy({ top: (top + bottom) / 2 - vv.height * .4, behavior: 'instant' });
    // 靠左右邊的節點：編輯框會被圖框切掉一截，把圖也橫向捲過來
    const pane = box.closest('.jsmind-inner');
    if (pane) {
      const p = pane.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (b.left < p.left + 8) pane.scrollLeft -= p.left + 8 - b.left;
      else if (b.right > p.right - 8) pane.scrollLeft += Math.min(b.right - p.right + 8, b.left - p.left - 8);
    }
  };
  let t = [];
  // 鍵盤第一次叫出來可能要兩三秒，所以從「可見範圍改變」起算；iPhone 自己也會捲一次，之後再確認兩次
  const later = () => { t.forEach(clearTimeout); t = [120, 500, 1000].map(ms => setTimeout(center, ms)); };
  vv.addEventListener('resize', later);
  const room = document.body.style.paddingBottom, again = [];
  if (matchMedia('(pointer: coarse)').matches) {
    // 心智圖在頁面最下面，不先墊高就捲不上去；離開編輯框再還原
    document.body.style.paddingBottom = '60vh';
    // 鍵盤本來就開著時不會有「可見範圍改變」，所以也從進入編輯起算看幾次
    for (const ms of [350, 700, 1100]) again.push(setTimeout(center, ms));
  }
  box.addEventListener('blur', () => {
    t.forEach(clearTimeout); again.forEach(clearTimeout); vv.removeEventListener('resize', later);
    document.body.style.paddingBottom = room;
  }, { once: true });
});

/* ---- 初始化 jsMind ---- */
let jm;
function initMind() {
  let data;
  try { data = JSON.parse(localStorage.getItem(MIND_KEY)); } catch (e) {}
  if (!data) data = defaultMind();
  document.getElementById('jsmindBox').innerHTML = '';
  jm = new jsMind({
    container: 'jsmindBox',
    editable: true,
    theme: 'primary',
    view: { engine: 'svg', hmargin: 60, vmargin: 40, line_width: 2, line_color: '#94A3B8' },
  });
  jm.show(data);
  // 編輯結束時 jsMind 會把焦點放回整張圖，瀏覽器跟著把圖捲到頂端、上面的按鈕被捲走 → 放焦點但不捲頁
  const panel = document.querySelector('#jsmindBox .jsmind-inner');
  if (panel) panel.focus = opt => HTMLElement.prototype.focus.call(panel, { ...opt, preventScroll: true });
  jm.add_event_listener((type) => {
    /* type 3 = edit：節點新增/刪除/改名 */
    if (type === 3 || type === jsMind.event_type.edit) {
      try { localStorage.setItem(MIND_KEY, JSON.stringify(jm.get_data('node_tree'))); } catch (e) {}
      markInteracted();
    }
  });
}
initMind();

let nodeSeq = 100;
function newId() { return 'n' + (nodeSeq++) + Date.now().toString(36).slice(-3); }

document.getElementById('mAddChild').addEventListener('click', () => {
  const sel = jm.get_selected_node();
  if (!sel) { showToast('請先點選一個節點', 'warning'); return; }
  const node = jm.add_node(sel, newId(), '新項目');
  if (node) { jm.select_node(node); jm.begin_edit(node); }
  SoundFX && SoundFX.click();
});
document.getElementById('mAddSib').addEventListener('click', () => {
  const sel = jm.get_selected_node();
  if (!sel || !sel.parent) { showToast('請先選一個非中心的節點', 'warning'); return; }
  const node = jm.add_node(sel.parent, newId(), '新項目');
  if (node) { jm.select_node(node); jm.begin_edit(node); }
  SoundFX && SoundFX.click();
});
document.getElementById('mEdit').addEventListener('click', () => {
  const sel = jm.get_selected_node();
  if (!sel) { showToast('請先點選一個節點', 'warning'); return; }
  jm.begin_edit(sel);
});
document.getElementById('mDel').addEventListener('click', () => {
  const sel = jm.get_selected_node();
  if (!sel) { showToast('請先點選一個節點', 'warning'); return; }
  if (sel.id === 'root') { showToast('中心主題不能刪除', 'danger'); return; }
  jm.remove_node(sel);
  SoundFX && SoundFX.click();
});
document.getElementById('mReset').addEventListener('click', () => {
  if (!confirm('重設為範例心智圖？目前的編輯會消失。')) return;
  localStorage.removeItem(MIND_KEY);
  initMind();
});

/* ============================================================
 * Frappe Gantt 甘特圖
 * ============================================================ */
// 甘特圖的日期一律用「當地日期」字串，不能經過 toISOString()：
// 它輸出的是 UTC，台北（UTC+8）在當地 00:00–07:59 之間會退回前一天，
// 早自習排出來的專案會整份提早一天，拖曳也會被存成前一天。
function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(base, n) {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
// start、end 都寫日期，end 是最後一天（含當天），後一項從隔天開始
function defaultTasks() {
  const t0 = new Date();
  return [
    { id: 't1', name: '界定問題與背景調查', start: addDays(t0, 0),  end: addDays(t0, 4),  progress: 20 },
    { id: 't2', name: '創意構思與選擇方案', start: addDays(t0, 5),  end: addDays(t0, 8),  progress: 0, dependencies: 't1' },
    { id: 't3', name: 'CAD 設計與建模',     start: addDays(t0, 9),  end: addDays(t0, 17), progress: 0, dependencies: 't2' },
    { id: 't4', name: '製作與組裝原型',     start: addDays(t0, 18), end: addDays(t0, 29), progress: 0, dependencies: 't3' },
    { id: 't5', name: '測試與評估',         start: addDays(t0, 30), end: addDays(t0, 36), progress: 0, dependencies: 't4' },
    { id: 't6', name: '改進設計與成果發表', start: addDays(t0, 37), end: addDays(t0, 43), progress: 0, dependencies: 't5' },
  ];
}
function loadTasks() {
  try {
    const t = JSON.parse(localStorage.getItem(GANTT_KEY));
    if (t && t.length) {
      /* 舊版在月檢視拖曳會存成結束日早於開始日，畫出來沒有長條；讀回來時至少留一天 */
      t.forEach(x => { if (x.end < x.start) x.end = x.start; });
      return t;
    }
  } catch (e) {}
  return defaultTasks();
}
function saveTasks(tasks) {
  try { localStorage.setItem(GANTT_KEY, JSON.stringify(tasks)); } catch (e) {}
}

let gantt, ganttTasks = loadTasks(), currentView = 'Day';
/* 函式庫只畫到 end 那一刻：直接給日期字串，最後一天不會畫出來，而且每拖一次就少存一天。
   所以畫圖時把 end 換成「最後一天的隔天 0 時」（當地時間），存檔仍然存最後一天 */
function dayAt(str, plus) { const [y, m, d] = String(str).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d + (plus || 0)); }
function ganttRows() {
  return ganttTasks.map(t => ({ id: t.id, name: t.name, progress: t.progress || 0,
    dependencies: [].concat(t.dependencies || []).join(','), start: dayAt(t.start), end: dayAt(t.end, 1) }));
}
/* 月檢視只能看：函式庫在這個檢視把日期捨到每月 1 日，拖一下任務就變成 0 天，後面相依的也一起錯 */
let monthRedraw = 0;
function monthReadOnly() {
  /* 函式庫已經改了自己手上的日期，要整張重畫；相依的任務會連續通知好幾次，只重畫最後一次 */
  clearTimeout(monthRedraw);
  monthRedraw = setTimeout(() => {
    const box = document.querySelector('#ganttBox .gantt-container'), x = box ? box.scrollLeft : 0;
    renderGantt();
    const now = document.querySelector('#ganttBox .gantt-container');
    if (now) now.scrollLeft = x;
    showToast('月檢視只能看，要改日期請切到日或週', 'warning');
  }, 0);
}
function renderGantt() {
  document.getElementById('ganttBox').innerHTML = '';
  gantt = new Gantt('#ganttBox', ganttRows(), {
    view_mode: currentView,
    readonly: currentView === 'Month',
    readonly_progress: false,
    language: 'zh-TW',
    scroll_to: 'start',
    today_button: false,          /* 會蓋住月份；打開時已經直接捲到第一個任務 */
    popup: ({ task, set_title, set_subtitle, set_details }) => {
      const md = d => `${d.getMonth() + 1}/${d.getDate()}`;
      set_title(task.name); set_subtitle('');
      set_details(`${md(task._start)}～${md(new Date(task._end - 1000))}（${Math.round((task._end - task._start) / 864e5)} 天）<br>進度 ${Math.round(task.progress)}%`);
    },
    on_date_change: (task, start, end) => {
      if (currentView === 'Month') { monthReadOnly(); return; }
      const t = ganttTasks.find(x => x.id === task.id);
      if (t) { t.start = start instanceof Date ? ymd(start) : String(start).slice(0, 10);
               t.end = end instanceof Date ? ymd(end) : String(end).slice(0, 10); }
      saveTasks(ganttTasks); markInteracted();
      showToast('已更新「' + task.name + '」時程', 'success');
    },
    on_progress_change: (task, progress) => {
      const t = ganttTasks.find(x => x.id === task.id);
      if (t) t.progress = progress;
      saveTasks(ganttTasks); markInteracted();
    },
  });
  showFirstTask();
}
/* 捲到第一個任務，左邊留一點空白（函式庫預設停在最左邊，前面約一個月都是空的） */
function showFirstTask() {
  const box = document.querySelector('#ganttBox .gantt-container');
  const xs = box ? [...box.querySelectorAll('.bar-wrapper .bar')].map(b => +b.getAttribute('x')).filter(Number.isFinite) : [];
  if (xs.length) box.scrollLeft = Math.max(0, Math.min(...xs) - 24);
}
renderGantt();

/* 函式庫只聽滑鼠事件，手指拖不動長條。這裡把單指的水平拖曳轉成滑鼠事件：
   從長條上開始、而且先往左右移，才當作拖長條；先往上下移就讓頁面照常捲動，空白處左右滑也照常捲甘特圖。
   靠近右端＝改長度、靠近進度圓點＝改進度，其他地方＝整條移動（手指比把手粗，所以放寬範圍） */
(function touchDrag() {
  const box = document.getElementById('ganttBox');
  let d = null;       /* { el, x, y, on }：按到的元件、起點、是否已經開始拖 */
  function pick(wrap, x) {
    const bar = wrap.querySelector('.bar').getBoundingClientRect();
    const near = Math.min(18, bar.width / 4);
    const mid = el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
    const right = wrap.querySelector('.handle.right'), dot = wrap.querySelector('.handle.progress');
    if (right && Math.abs(x - mid(right)) <= near) return right;
    if (dot && Math.abs(x - mid(dot)) <= near) return dot;
    return wrap;
  }
  function send(type, x, y) {
    /* 一律發給一開始按到的元件：拖到別條上面也不會換對象 */
    d.el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window,
      clientX: x, clientY: y, buttons: type === 'mouseup' ? 0 : 1 }));
  }
  function finish() {
    if (d && d.on) send('mouseup', d.lx, d.ly);
    d = null;
  }
  box.addEventListener('touchstart', e => {
    if (e.touches.length > 1) { finish(); return; }
    const wrap = e.target.closest && e.target.closest('.bar-wrapper');
    const p = e.touches[0];
    if (!wrap || currentView === 'Month') { d = null; return; }   /* 月檢視只能看，留給左右捲動 */
    const el = pick(wrap, p.clientX);
    d = { el, x: p.clientX, y: p.clientY, lx: p.clientX, ly: p.clientY, on: false };
  }, { passive: true });
  box.addEventListener('touchmove', e => {
    if (!d) return;
    const p = e.touches[0], dx = Math.abs(p.clientX - d.x), dy = Math.abs(p.clientY - d.y);
    if (!d.on) {
      if (dx < 4 && dy < 4) return;
      if (dy >= dx) { d = null; return; }
      d.on = true;
      send('mousedown', d.x, d.y);
    }
    if (e.cancelable) e.preventDefault();
    d.lx = p.clientX; d.ly = p.clientY;
    send('mousemove', d.lx, d.ly);
  }, { passive: false });
  box.addEventListener('touchend', finish);
  box.addEventListener('touchcancel', finish);
})();

document.querySelectorAll('.gv').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.gv').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentView = btn.dataset.view;
    if (gantt && gantt.change_view_mode) {
      gantt.options.readonly = currentView === 'Month';
      gantt.change_view_mode(currentView); showFirstTask();
    }
    else renderGantt();
    SoundFX && SoundFX.click();
  });
});
document.getElementById('gReset').addEventListener('click', () => {
  if (!confirm('重設為範例時程？')) return;
  localStorage.removeItem(GANTT_KEY);
  ganttTasks = defaultTasks();
  renderGantt();
});

/* ---- 分頁切換 ---- */
document.querySelectorAll('#planTabs .tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('#planTabs .tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    SoundFX && SoundFX.click();
    if (tab.dataset.tab === 'gantt') setTimeout(renderGantt, 30);
  });
});

/* ============================================================
 * 決策矩陣（Decision Matrix）
 * 加權總分 = Σ(權重 × 評分)，最高分方案整欄亮綠 + 👑
 * ============================================================ */
const DM_KEY = 'pc13110_ch1_matrix';
const DM_MAX_CRIT = 6, DM_MAX_OPT = 5;

function defaultMatrix() {
  return {
    options: ['方案 A', '方案 B', '方案 C'],
    criteria: [
      { name: '成本',   weight: 3 },
      { name: '可行性', weight: 3 },
      { name: '創新性', weight: 3 },
      { name: '效益',   weight: 3 },
    ],
    /* scores[準則][方案]，皆為 1–5 */
    scores: [[3,3,3],[3,3,3],[3,3,3],[3,3,3]],
  };
}
/* 範例：自走車底盤材料選擇
 * 木板   = 5×5 + 4×5 + 2×2 + 3×3 = 58（最高）
 * 壓克力 = 5×3 + 4×4 + 2×3 + 3×4 = 49
 * 3D列印 = 5×2 + 4×3 + 2×5 + 3×4 = 44 */
function sampleMatrix() {
  return {
    options: ['木板', '壓克力', '3D 列印'],
    criteria: [
      { name: '成本',   weight: 5 },
      { name: '可行性', weight: 4 },
      { name: '創新性', weight: 2 },
      { name: '效益',   weight: 3 },
    ],
    scores: [
      [5, 3, 2],   /* 成本：木板最省 */
      [5, 4, 3],   /* 可行性：木工加工門檻最低 */
      [2, 3, 5],   /* 創新性：3D 列印造型自由 */
      [3, 4, 4],   /* 效益：壓克力/列印精度較佳 */
    ],
  };
}

function dmValid(m) {
  return m && Array.isArray(m.options) && Array.isArray(m.criteria) && Array.isArray(m.scores)
    && m.options.length > 0 && m.criteria.length > 0
    && m.scores.length === m.criteria.length
    && m.scores.every(row => Array.isArray(row) && row.length === m.options.length);
}
function dmLoad() {
  try {
    const m = JSON.parse(localStorage.getItem(DM_KEY));
    if (dmValid(m)) return m;
  } catch (e) {}
  return defaultMatrix();
}
let dm = dmLoad();
function dmSave() {
  try { localStorage.setItem(DM_KEY, JSON.stringify(dm)); } catch (e) {}
}
function dmChanged() { dmSave(); markInteracted(); }

function dmSelect(value, onChange) {
  const s = document.createElement('select');
  for (let v = 1; v <= 5; v++) {
    const o = document.createElement('option');
    o.value = v; o.textContent = v;
    s.appendChild(o);
  }
  s.value = value;
  s.addEventListener('change', () => {
    onChange(parseInt(s.value, 10));
    if (typeof SoundFX !== 'undefined') SoundFX.click();
  });
  return s;
}
function dmNameInput(value, onChange) {
  const inp = document.createElement('input');
  inp.type = 'text'; inp.className = 'dm-name';
  inp.value = value; inp.maxLength = 12;
  inp.addEventListener('change', () => onChange(inp.value.trim() || '（未命名）'));
  return inp;
}
function dmDelBtn(title, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dm-del'; b.title = title; b.textContent = '✕';
  b.addEventListener('click', onClick);
  return b;
}

function dmTotals() {
  return dm.options.map((_, oi) =>
    dm.criteria.reduce((sum, c, ci) => sum + c.weight * dm.scores[ci][oi], 0));
}

function renderMatrix() {
  const table = document.getElementById('dmTable');
  table.innerHTML = '';
  const totals = dmTotals();
  const best = Math.max(...totals);

  /* ---- 表頭：準則 | 權重 | 各方案 ---- */
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  ['準則', '權重'].forEach(t => {
    const th = document.createElement('th');
    th.textContent = t;
    hr.appendChild(th);
  });
  dm.options.forEach((name, oi) => {
    const th = document.createElement('th');
    if (totals[oi] === best) th.className = 'dm-best';
    th.appendChild(dmNameInput(name, v => { dm.options[oi] = v; dmChanged(); renderMatrix(); }));
    if (dm.options.length > 1) {
      th.appendChild(dmDelBtn('刪除此方案', () => {
        dm.options.splice(oi, 1);
        dm.scores.forEach(row => row.splice(oi, 1));
        dmChanged(); renderMatrix();
        if (typeof SoundFX !== 'undefined') SoundFX.click();
      }));
    }
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  /* ---- 各準則列 ---- */
  const tbody = document.createElement('tbody');
  dm.criteria.forEach((c, ci) => {
    const tr = document.createElement('tr');
    const tdName = document.createElement('td');
    tdName.appendChild(dmNameInput(c.name, v => { dm.criteria[ci].name = v; dmChanged(); }));
    if (dm.criteria.length > 1) {
      tdName.appendChild(dmDelBtn('刪除此準則', () => {
        dm.criteria.splice(ci, 1);
        dm.scores.splice(ci, 1);
        dmChanged(); renderMatrix();
        if (typeof SoundFX !== 'undefined') SoundFX.click();
      }));
    }
    tr.appendChild(tdName);
    const tdW = document.createElement('td');
    tdW.appendChild(dmSelect(c.weight, v => { dm.criteria[ci].weight = v; dmChanged(); renderMatrix(); }));
    tr.appendChild(tdW);
    dm.options.forEach((_, oi) => {
      const td = document.createElement('td');
      if (totals[oi] === best) td.className = 'dm-best';
      td.appendChild(dmSelect(dm.scores[ci][oi], v => { dm.scores[ci][oi] = v; dmChanged(); renderMatrix(); }));
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  /* ---- 表尾：加權總分 ---- */
  const tfoot = document.createElement('tfoot');
  const fr = document.createElement('tr');
  const fLabel = document.createElement('td');
  fLabel.colSpan = 2; fLabel.textContent = '加權總分 Σ（權重×評分）';
  fr.appendChild(fLabel);
  totals.forEach(t => {
    const td = document.createElement('td');
    td.textContent = (t === best ? '👑 ' : '') + t;
    if (t === best) td.className = 'dm-best';
    fr.appendChild(td);
  });
  tfoot.appendChild(fr);
  table.appendChild(tfoot);
}
renderMatrix();

document.getElementById('dmAddCrit').addEventListener('click', () => {
  if (dm.criteria.length >= DM_MAX_CRIT) { showToast(`準則最多 ${DM_MAX_CRIT} 個`, 'warning'); return; }
  dm.criteria.push({ name: '新準則', weight: 3 });
  dm.scores.push(dm.options.map(() => 3));
  dmChanged(); renderMatrix();
  if (typeof SoundFX !== 'undefined') SoundFX.click();
});
document.getElementById('dmAddOpt').addEventListener('click', () => {
  if (dm.options.length >= DM_MAX_OPT) { showToast(`方案最多 ${DM_MAX_OPT} 個`, 'warning'); return; }
  dm.options.push('方案 ' + String.fromCharCode(65 + dm.options.length));
  dm.scores.forEach(row => row.push(3));
  dmChanged(); renderMatrix();
  if (typeof SoundFX !== 'undefined') SoundFX.click();
});
document.getElementById('dmSample').addEventListener('click', () => {
  dm = sampleMatrix();
  dmChanged(); renderMatrix();
  showToast('已載入範例：自走車底盤材料選擇', 'success');
});
document.getElementById('dmReset').addEventListener('click', () => {
  if (!confirm('清空決策矩陣、回到預設？目前的評分會消失。')) return;
  localStorage.removeItem(DM_KEY);
  dm = defaultMatrix();
  renderMatrix();
});

/* ---- 完成 ---- */
document.getElementById('doneBtn').addEventListener('click', () => {
  celebrateModule('ch1-planner', '專題規劃器');
  const b = document.getElementById('doneBtn');
  b.textContent = '✓ 已完成'; b.disabled = true;
  document.getElementById('nextBtn').classList.add('pop-in');
});
/* 在 App 裡把這個模組改回「未完成」時，App 會送出 ltb-uncomplete：按鈕跟著回到可以再按的樣子 */
window.addEventListener('ltb-uncomplete', () => {
  const b = document.getElementById('doneBtn');
  if (b.textContent !== '✓ 已完成') return;   // 還沒按過完成：維持原本能不能按的狀態
  b.textContent = '完成專題規劃'; b.disabled = false;
  document.getElementById('nextBtn').classList.remove('pop-in');
});
