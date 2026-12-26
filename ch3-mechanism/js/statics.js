/* ============================================================
 * 靜力學與自由體圖 — 簡支梁反力計算器 + 檢核
 * ============================================================ */

let P = 100, aPct = 50, moved = false;
const canvas = document.getElementById('beamCanvas');

function compute() {
  const a = aPct / 100;            /* 載重位置比例(距 A) */
  const RB = P * a;
  const RA = P - RB;
  return { RA, RB, a };
}

function draw() {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = 280;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const x0 = 60, x1 = w - 60, beamY = h * 0.5, len = x1 - x0;
  const { RA, RB, a } = compute();
  const loadX = x0 + len * a;

  /* 梁 */
  ctx.fillStyle = '#64748B';
  ctx.fillRect(x0, beamY - 7, len, 14);

  /* A 端鉸支承(三角形) */
  ctx.fillStyle = '#C026D3';
  ctx.beginPath();
  ctx.moveTo(x0, beamY + 7); ctx.lineTo(x0 - 14, beamY + 34); ctx.lineTo(x0 + 14, beamY + 34);
  ctx.closePath(); ctx.fill();
  /* B 端滾支承(三角形 + 滾子) */
  ctx.beginPath();
  ctx.moveTo(x1, beamY + 7); ctx.lineTo(x1 - 14, beamY + 30); ctx.lineTo(x1 + 14, beamY + 30);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x1 - 7, beamY + 36, 5, 0, 7); ctx.arc(x1 + 7, beamY + 36, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#334155'; ctx.font = '13px "Noto Sans TC"';
  ctx.textAlign = 'right';
  ctx.fillText('A', x0 - 22, beamY + 28);
  ctx.textAlign = 'left';
  ctx.fillText('B', x1 + 22, beamY + 28);
  ctx.textAlign = 'center';

  /* 載重 P(向下箭頭) */
  const arrowLen = 30 + P * 0.35;
  ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(loadX, beamY - 7 - arrowLen); ctx.lineTo(loadX, beamY - 9); ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(loadX, beamY - 6); ctx.lineTo(loadX - 6, beamY - 16); ctx.lineTo(loadX + 6, beamY - 16);
  ctx.fill();
  ctx.font = '700 13px "Noto Sans TC"';
  ctx.fillText('P = ' + P + ' N', loadX, beamY - 16 - arrowLen);

  /* 反力箭頭(向上,綠) */
  function reaction(x, val, sub) {
    /* 箭頭長度隨反力加長,超過 150 N 不再加長,標籤基線(beamY+56+al)才會留在畫布內(h=280 時最低 272.5) */
    const al = 24 + Math.min(val, 150) * 0.35;
    ctx.strokeStyle = '#16A34A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, beamY + 40 + al); ctx.lineTo(x, beamY + 42); ctx.stroke();
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.moveTo(x, beamY + 38); ctx.lineTo(x - 6, beamY + 48); ctx.lineTo(x + 6, beamY + 48);
    ctx.fill();
    const mainFont = '700 12px "Noto Sans TC"';
    const subFont = '700 9px "Noto Sans TC"';
    const tail = '=' + val.toFixed(1) + ' N';  /* 與下方讀數同為一位小數,R_A+R_B 才會等於 P */
    const labelY = beamY + 56 + al;
    ctx.textAlign = 'left';
    ctx.font = mainFont;
    const wR = ctx.measureText('R').width;
    const wTail = ctx.measureText(tail).width;
    ctx.font = subFont;
    const wSub = ctx.measureText(sub).width;
    let tx = x - (wR + wSub + wTail) / 2;
    ctx.font = mainFont;
    ctx.fillText('R', tx, labelY);
    tx += wR;
    ctx.font = subFont;
    ctx.fillText(sub, tx, labelY + 3);
    tx += wSub;
    ctx.font = mainFont;
    ctx.fillText(tail, tx, labelY);
    ctx.textAlign = 'center';
  }
  reaction(x0, RA, 'A');
  reaction(x1, RB, 'B');
}

function refresh() {
  const { RA, RB } = compute();
  document.getElementById('pVal').textContent = P + ' N';
  document.getElementById('aVal').textContent = aPct + '%';
  document.getElementById('raVal').textContent = RA.toFixed(1) + ' N';
  document.getElementById('rbVal').textContent = RB.toFixed(1) + ' N';
  const closer = aPct < 50 ? 'A' : aPct > 50 ? 'B' : '正中央';
  document.getElementById('beamNote').innerHTML = aPct === 50
    ? '載重在正中央，兩端反力相等（各分擔一半）。'
    : `載重較靠近 ${closer} 端，所以 ${closer} 端反力較大——離支點越近，分擔越多。`;
  draw();
}

document.getElementById('pSlider').addEventListener('input', e => { P = +e.target.value; moved = true; refresh(); });
document.getElementById('aSlider').addEventListener('input', e => { aPct = +e.target.value; moved = true; refresh(); });
window.addEventListener('resize', draw);
refresh();

/* ---- 支承小卡:數一數 r 小測驗 ---- */
(() => {
  const wrap = document.getElementById('rQuizBtns');
  if (!wrap) return;
  const result = document.getElementById('rQuizResult');
  let solved = false;
  wrap.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (solved) return;
      if (+btn.dataset.val === 3) {
        solved = true;
        btn.classList.add('good');
        result.innerHTML =
          `<div style="background:var(--success-light);color:#166534;border-radius:8px;padding:10px 12px;margin-top:4px">
            ✓ 答對了！鉸支承提供 <strong>2</strong> 個反力分量（水平 R<sub>x</sub> + 垂直 R<sub>y</sub>），
            滾支承提供 <strong>1</strong> 個（垂直 R<sub>y</sub>），所以 r = 2 + 1 = <strong>3</strong>。
            平面上剛好有三條平衡方程式（ΣF<sub>x</sub>、ΣF<sub>y</sub>、ΣM），所以簡支梁是「靜定」的，手算就解得出來。
          </div>`;
        if (typeof SoundFX !== 'undefined') SoundFX.success();
      } else {
        btn.classList.add('bad');
        setTimeout(() => btn.classList.remove('bad'), 900);
        result.innerHTML =
          `<div style="background:var(--danger-light);color:#a72d2d;border-radius:8px;padding:10px 12px;margin-top:4px">
            再想想——對照上方小卡分開數：鉸支承有幾個分量？滾支承有幾個分量？再把兩者相加。
          </div>`;
        if (typeof SoundFX !== 'undefined') SoundFX.error();
      }
    });
  });
})();

/* ---- 檢核 ---- */
const QUIZ = [
  { question: '結構分析中，被描述為「第一步、也是最重要的一步」的是什麼？',
    options: [
      { text: '繪製自由體圖（FBD）', correct: true, explain: '正確。先把物體分離出來、畫出所有外力，後面才能計算。' },
      { text: '計算材料的降伏強度', correct: false,
        explain: '降伏強度是判斷材料會不會破壞時才用到；要先畫出自由體圖，才知道物體受哪些力。' },
      { text: '進行網格劃分', correct: false,
        explain: '網格劃分是電腦 FEA 的步驟；結構分析的第一步是畫自由體圖。' },
    ] },
  { question: '若物體處於靜止平衡狀態，下列何者正確？',
    options: [
      { text: '淨力大於零，淨力矩等於零', correct: false,
        explain: '淨力大於零時物體會加速移動，不可能保持靜止。' },
      { text: '淨力與淨力矩「都」等於零（ΣF=0 且 ΣM=0）', correct: true,
        explain: '正確。靜止平衡的條件是淨力為零、且對任一點的淨力矩也為零。' },
      { text: '只要淨力為零即可，力矩不必管', correct: false,
        explain: '淨力為零但淨力矩不為零時，物體仍會轉動，所以淨力矩也必須為零。' },
    ] },
  { question: '在反力計算器中，當你把載重從中央往 A 端移動，會觀察到什麼？',
    options: [
      { text: 'R_A 變大、R_B 變小', correct: true,
        explain: '正確。載重越靠近 A，A 端分擔越多；由力矩平衡 R_B=P·a/L 可推得。' },
      { text: '兩端反力都不變', correct: false,
        explain: '載重位置一變，對支點的力矩就變，兩端反力的分配一定跟著改變。' },
      { text: 'R_A 變小、R_B 變大', correct: false,
        explain: '方向相反了：由 R_B = P·a/L，載重往 A 移動時 a 變小，所以 R_B 變小、R_A 變大。' },
    ] },
];
// 答錯時看完解說後重出題，全部答對才算完成（原本答錯也計入完成，檢核形同虛設）
const quizCorrect = new Set();
QUIZ.forEach((q, i) => {
  const box = document.createElement('div');
  box.style.marginBottom = '14px';
  document.getElementById('quizArea').appendChild(box);
  renderQuizQ(i, box);
});
function renderQuizQ(i, box) {
  Interactions.DiagnosisQuiz({
    logKey: 'q' + (i + 1),
    container: box, question: `第 ${i + 1} 題　${QUIZ[i].question}`, options: QUIZ[i].options,
    onRetry: () => renderQuizQ(i, box),
    onAnswer: (correct) => {
      if (!correct) return;   /* 答錯:解說下方的「再試一次」由學生自己按 */
      quizCorrect.add(i);
      if (quizCorrect.size === QUIZ.length) {
        celebrateModule('ch3-statics', '靜力學與自由體圖');
        document.getElementById('nextBtn').classList.add('pop-in');
      }
    },
  });
}
