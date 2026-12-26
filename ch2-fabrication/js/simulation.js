/* ============================================================
 * 虛擬模擬與分析入門 — 懸臂梁受力小實驗 + 檢核
 * ============================================================ */

let load = 30, thick = 2;       /* thick: 1 細 / 2 中 / 3 粗 */
let movedLoad = false, switchedThick = false;

/* ---- 粗細控制 ---- */
(function buildThick() {
  const wrap = document.getElementById('thickSeg');
  [[1, '細梁'], [2, '中梁'], [3, '粗梁']].forEach(([v, label]) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (v === thick) b.classList.add('on');
    b.addEventListener('click', () => {
      wrap.querySelectorAll('button').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      thick = v; switchedThick = true;
      if (typeof SoundFX !== 'undefined') SoundFX.click();
      draw();
    });
    wrap.appendChild(b);
  });
})();

document.getElementById('loadSlider').addEventListener('input', e => {
  load = +e.target.value;
  movedLoad = true;
  draw();
});

/* ---- 相對應力(0～1):σ ∝ 載重 ×(1 − 位置)÷ 厚度² ---- */
function beamStress(load, thick, t0) {
  return (load / 100) * (1 - t0) / (thick * thick);
}

/* ---- 繪製懸臂梁 ---- */
const canvas = document.getElementById('beamCanvas');
function draw() {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = 260;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const wallX = 60, beamLen = w - 130, beamY = h * 0.38;
  /* 畫面梁厚與計算用的厚度比例一致（細：中：粗 = 1：2：3） */
  const beamThick = thick * 12;

  /* 牆 */
  ctx.fillStyle = '#475569';
  ctx.fillRect(wallX - 26, beamY - 50, 26, 130);
  for (let y = beamY - 46; y < beamY + 76; y += 14) {
    ctx.strokeStyle = '#1E293B'; ctx.beginPath();
    ctx.moveTo(wallX - 26, y); ctx.lineTo(wallX - 14, y - 10); ctx.stroke();
  }

  /* 變形量:撓度 ∝ 載重 / 厚度³（真實懸臂梁剛度與厚度三次方成正比)*/
  const stiffness = Math.pow(thick, 3);
  const maxDefl = load / stiffness * 5.5;
  const overload = maxDefl > 70;
  /* 畫面上的變形量設上限：細梁載重大時 maxDefl 可到 550 px，梁尾與載重箭頭會畫出 260 px 畫布；
     下方讀數與「變形過大」判斷仍用 maxDefl */
  const dispDefl = Math.min(maxDefl, 120);

  /* 以多段四邊形畫出變形的梁 */
  const N = 40;
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N;
    const x0 = wallX + beamLen * t0, x1 = wallX + beamLen * t1;
    const d0 = dispDefl * t0 * t0, d1 = dispDefl * t1 * t1;
    /* 相對應力:懸臂梁端點載重 P、長 L、矩形斷面 b×h,距固定端 x 處
       彎矩 M = P(L−x),表面彎曲應力 σ = 6M/(b·h²)
       → 與載重成正比、與厚度平方成反比、沿梁長線性遞減到自由端為 0。
       以「細梁(thick=1)、最大載重 100、固定端」的應力為 1 做正規化。 */
    const stress = beamStress(load, thick, t0);
    const r = Math.round(60 + stress * 195);
    const g = Math.round(120 - stress * 70);
    const b = Math.round(220 - stress * 180);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.moveTo(x0, beamY + d0);
    ctx.lineTo(x1, beamY + d1);
    ctx.lineTo(x1, beamY + d1 + beamThick);
    ctx.lineTo(x0, beamY + d0 + beamThick);
    ctx.closePath();
    ctx.fill();
  }

  /* 自由端載重箭頭（載重為 0 時不畫力箭頭） */
  const tipX = wallX + beamLen, tipY = beamY + dispDefl + beamThick;
  ctx.font = '12px "Noto Sans TC"';
  if (load > 0) {
    /* 箭頭尖端(tipY + arrowLen + 8)留在畫布內 */
    const arrowLen = Math.min(18 + load * 0.5, h - 12 - tipY);
    ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY); ctx.lineTo(tipX, tipY + arrowLen); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY + arrowLen + 8);
    ctx.lineTo(tipX - 6, tipY + arrowLen);
    ctx.lineTo(tipX + 6, tipY + arrowLen);
    ctx.fill();
    ctx.fillText(`載重 ${load}`, tipX + 10, tipY + arrowLen);
  } else {
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'right';
    ctx.fillText('載重 0（尚未施力）', tipX + 60, tipY + 16);
    ctx.textAlign = 'left';
  }

  /* 應力最大位置標示（有載重才有應力） */
  if (load > 0) {
    ctx.fillStyle = '#DC2626';
    ctx.font = '700 11px "Noto Sans TC"';
    ctx.fillText('← 這支梁應力最大處（最易斷裂）', wallX + 6, beamY - 10);
  }

  /* 圖例:顏色 = 相對應力 */
  const lgX = wallX, lgY = 10, lgW = 110, lgH = 8;
  const grad = ctx.createLinearGradient(lgX, 0, lgX + lgW, 0);
  grad.addColorStop(0, 'rgb(60,120,220)');
  grad.addColorStop(1, 'rgb(255,50,40)');
  ctx.fillStyle = grad;
  ctx.fillRect(lgX, lgY, lgW, lgH);
  ctx.fillStyle = '#64748B';
  ctx.font = '11px "Noto Sans TC"';
  ctx.fillText('相對應力：低 → 高', lgX, lgY + lgH + 13);
  ctx.fillText('（最紅 = 細梁、最大載重時的固定端）', lgX, lgY + lgH + 27);

  /* 統計 */
  const stat = document.getElementById('beamStat');
  if (overload) {
    // 只在「剛跨過載門檻」時響一次，拖曳滑桿時不連環鳴叫
    if (!draw._wasOverload && typeof SoundFX !== 'undefined') SoundFX.warn();
    draw._wasOverload = true;
    stat.innerHTML = `<div style="background:var(--danger-light);color:#a72d2d;padding:8px 12px;border-radius:8px;border-left:3px solid var(--danger)">
      ⚠ <strong>變形過大！</strong>這樣的載重對「${['細','中','粗'][thick-1]}梁」太重了，結構恐失效。
      可<strong>換用更粗的梁</strong>或<strong>減少載重</strong>——這正是模擬要先告訴我們的事。</div>`;
  } else {
    draw._wasOverload = false;
    stat.innerHTML = `<div style="font-size:13px;color:var(--text-soft)">
      目前變形量：<b style="font-family:var(--font-mono)">${maxDefl.toFixed(1)}</b>　|
      梁愈粗，剛度愈大（與厚度的<strong>三次方</strong>成正比），同樣載重下變形愈小。</div>`;
  }
}
window.addEventListener('resize', draw);
draw();

/* ---- 檢核 ---- */
const QUIZ = [
  { question: '為什麼工程師要在「製造前」先用電腦做虛擬模擬？',
    options: [
      { text: '為了讓設計圖比較好看', correct: false,
        explain: '外觀好不好看不是模擬的目的；模擬是在製造前預測會不會變形、斷裂等問題。' },
      { text: '為了在投入材料與時間前，先預測並找出設計的問題（如會不會變形、斷裂）', correct: true,
        explain: '正確。模擬能在製造前預先發現問題，避免浪費與危險。' },
      { text: '因為法律規定一定要模擬', correct: false,
        explain: '模擬的價值在於事先找出問題、減少浪費與危險，而不是為了應付規定。' },
    ] },
  { question: '從懸臂梁實驗中，你觀察到「梁愈粗，同樣載重下變形愈小」。這說明了什麼？',
    options: [
      { text: '材料的尺寸與形狀，會大大影響結構的剛度與強度', correct: true,
        explain: '正確。結構的剛度和尺寸關係極大（懸臂梁剛度與厚度三次方成正比），這正是結構分析要量化的事。' },
      { text: '粗的梁比較重，所以比較容易壞', correct: false,
        explain: '實驗結果正好相反：梁愈粗，同樣載重下變形愈小，代表剛度提高了。' },
      { text: '梁的粗細跟受力完全無關', correct: false,
        explain: '實驗中改變梁的粗細，變形量就跟著改變，可見尺寸會影響結構表現。' },
    ] },
];
let answered = 0;
const quizWrap = document.createElement('div');
quizWrap.className = 'activity-box';
quizWrap.innerHTML = '<span class="ab-label">🧠 觀念檢核</span><h3 style="margin-bottom:10px">完成下方 2 題即可完成第 2 章</h3><div id="simQuiz"></div>';
document.querySelector('.module-nav').before(quizWrap);
// 答錯時看完解說後重出題，答對才算完成（避免「答錯也計入完成」）
QUIZ.forEach((q, i) => {
  const box = document.createElement('div');
  box.style.marginBottom = '14px';
  document.getElementById('simQuiz').appendChild(box);
  function renderQ() {
    Interactions.DiagnosisQuiz({
      logKey: 'q' + (i + 1),
      container: box, question: `第 ${i + 1} 題　${q.question}`, options: q.options,
      onRetry: renderQ,
      onAnswer: (correct) => {
        if (correct) {
          answered++;
          if (answered === QUIZ.length) {
            celebrateModule('ch2-sim', '虛擬模擬與分析入門');
            chapterDoneToast('ch2');
            document.getElementById('nextBtn').classList.add('pop-in');
          }
        }   /* 答錯:解說下方的「再試一次」由學生自己按 */
      },
    });
  }
  renderQ();
});
