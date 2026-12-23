/* ============================================================
 * 電路設計與模擬 — 檢核
 * ============================================================ */

const QUIZ = [
  { question: '為什麼在實際接線前,要先用軟體「模擬」電路?',
    options: [
      { text: '可在電腦中預先確認電路是否正常,減少實作時燒壞零件的風險', correct: true,
        explain: '正確。SPICE 模擬能先驗證電路,降低出錯與損壞的風險。' },
      { text: '模擬結果正確,實體電路就一定不會出錯,可以省略實測', correct: false,
        explain: '不對。模擬用的是理想化模型,實體元件有誤差、接觸不良、腳位差異(如 9013 實體腳位與軟體相反),仍要實測驗證。' },
      { text: '模擬主要是畫出整齊的電路圖交作業,和實際接線關係不大', correct: false,
        explain: '不對。畫圖只是附帶產出,模擬的核心價值是在動手前先驗證電路行為。' },
    ] },
  { question: '最具代表性、許多模擬軟體以它為核心的電路模擬程式是什麼?',
    options: [
      { text: 'CNC', correct: false },
      { text: 'SPICE', correct: true,
        explain: '正確。SPICE 是最具代表性的電路模擬程式,許多電路模擬軟體都以它為核心。' },
      { text: 'PCB', correct: false },
    ] },
  { question: '「模擬 → 麵包板 → PCB」這個流程的用意是什麼?',
    options: [
      { text: '逐步驗證,把出錯與零件損壞的風險降到最低', correct: true,
        explain: '正確。先模擬、再用免焊的麵包板測試、最後才轉成正式的 PCB。' },
      { text: '故意讓流程變複雜', correct: false },
      { text: '因為麵包板比 PCB 更耐用', correct: false },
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
        celebrateModule('ch4-circuit', '電路設計與模擬');
        document.getElementById('nextBtn').classList.add('pop-in');
      }
    },
  });
}

/* ============================================================
 * 引導式電路積木 — 步驟化建構 LED 點亮 / 分壓器
 * ============================================================ */
(function gcbSim() {
  const svg = document.getElementById('gcbSvg');
  if (!svg) return;
  const tabs = document.getElementById('gcbTabs');
  const titleEl = document.getElementById('gcbTitle');
  const stepsEl = document.getElementById('gcbSteps');
  const readout = document.getElementById('gcbReadout');
  const nextBtn = document.getElementById('gcbNext');
  const resetBtn = document.getElementById('gcbReset');

  /* 共用元件繪製 */
  function battery(x, y) {
    // 電池符號:水平極板,長板在上=正極(+),短板在下=負極(−);導線自上下各接一極
    return `<g><line x1="${x}" y1="${y-22}" x2="${x}" y2="${y-5}" stroke="#1F2937" stroke-width="3"/>
      <line x1="${x-14}" y1="${y-5}" x2="${x+14}" y2="${y-5}" stroke="#1F2937" stroke-width="3"/>
      <line x1="${x-7}" y1="${y+5}" x2="${x+7}" y2="${y+5}" stroke="#1F2937" stroke-width="3"/>
      <line x1="${x}" y1="${y+5}" x2="${x}" y2="${y+22}" stroke="#1F2937" stroke-width="3"/>
      <text x="${x-18}" y="${y-8}" text-anchor="end" font-size="13" font-weight="700">+</text>
      <text x="${x-18}" y="${y+13}" text-anchor="end" font-size="13" font-weight="700" fill="#6B7280">−</text>
      <text x="${x}" y="${y+38}" text-anchor="middle" font-size="11" fill="#6B7280">9V</text></g>`;
  }
  function resistor(x, y, w, label) {
    return `<g><rect x="${x-w/2}" y="${y-7}" width="${w}" height="14" rx="3" fill="#FBBF24" stroke="#92400E" stroke-width="1.5"/>
      <text x="${x}" y="${y-12}" text-anchor="middle" font-size="11" font-weight="700" fill="#92400E">${label}</text></g>`;
  }
  function led(x, y, lit) {
    const glow = lit ? `<circle cx="${x}" cy="${y}" r="20" fill="#DC2626" opacity="0.3"/>` : '';
    const body = lit ? '#DC2626' : '#9CA3AF';
    return `<g>${glow}<polygon points="${x-10},${y-12} ${x-10},${y+12} ${x+8},${y}" fill="${body}" stroke="#1F2937" stroke-width="1.5"/>
      <rect x="${x+8}" y="${y-12}" width="3" height="24" fill="#1F2937"/>
      <text x="${x}" y="${y+30}" text-anchor="middle" font-size="11" fill="#1F2937">LED</text></g>`;
  }
  function wire(d, live) { return `<path d="${d}" stroke="${live?'#DC2626':'#1F2937'}" stroke-width="2.5" fill="none"/>`; }
  function makeDots(pid, n) {
    const dots = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', 3.5);
      c.setAttribute('fill', '#F59E0B');
      svg.appendChild(c);
      dots.push({ el: c, offset: i / n });
    }
    return { dots, pid };
  }

  /* === 場景 === */
  const SC = {
    led: {
      title: '目標:LED 點亮電路(9V + 470Ω + LED)',
      steps: [
        '放一顆 9V 電池',
        '從正極拉一條線到頂部',
        '串接一顆 470Ω 限流電阻(9V 扣掉紅光 LED 約 2V 壓降,電流約 (9−2)÷470 ≈ 15 mA)',
        '接上 LED(三角形朝右、尖端的短線是負極)',
        '回到電池負極,形成完整迴路',
        '通電 → 看電流流動,LED 點亮',
      ],
      draw(step) {
        let elements = '';
        if (step >= 1) elements += battery(60, 140);
        if (step >= 2) elements += wire('M60 118 L60 60 L175 60');
        if (step >= 3) elements += resistor(200, 60, 50, '470Ω') + wire('M225 60 L260 60');
        if (step >= 4) elements += led(300, 60, step >= 6) + wire('M260 60 L290 60') + wire('M311 60 L320 60 L320 200');
        if (step >= 5) elements += wire('M60 162 L60 200 L320 200');
        svg.innerHTML = `<g>${elements}<path id="ledLoop" d="M60 118 L60 60 L320 60 L320 200 L60 200 L60 162" fill="none" stroke="none"/></g>`;
        return step >= 6 ? makeDots('ledLoop', 10) : null;
      },
    },
    div: {
      title: '目標:分壓器測中點電壓(9V + 4.7kΩ + 10kΩ)',
      steps: [
        '放一顆 9V 電池',
        '從正極接出第一個電阻 R1 = 4.7kΩ',
        '串上第二個電阻 R2 = 10kΩ,再接回負極',
        '在 R1 與 R2 之間引出測量點(節點 B)',
        '用克希荷夫電壓定律算出 V_B = 9V × R2/(R1+R2)',
        '對照計算結果與「下方讀數」是否一致',
      ],
      draw(step) {
        let elements = '';
        if (step >= 1) elements += battery(60, 140);
        if (step >= 2) elements += wire('M60 118 L60 60 L175 60') + resistor(200, 60, 50, 'R1 4.7kΩ');
        if (step >= 3) elements += wire('M225 60 L300 60 L300 105') +
          `<rect x="288" y="105" width="24" height="50" rx="3" fill="#FBBF24" stroke="#92400E"/>
           <text x="320" y="135" font-size="11" font-weight="700" fill="#92400E">R2 10kΩ</text>` +
          wire('M300 155 L300 200 L60 200 L60 162');
        if (step >= 4) elements += `<circle cx="300" cy="100" r="6" fill="#FBBF24" stroke="#1F2937" stroke-width="2"/>
          <text x="315" y="100" font-size="13" font-weight="800" fill="#1F2937">B</text>`;
        svg.innerHTML = elements;
        if (step >= 6) {
          readout.style.display = 'block';
          readout.textContent = 'V_B = 9V × 10000 / (4700+10000) = 6.12V  ✓';
        }
        return null;
      },
    },
  };

  let cur = 'led';
  let step = 0;
  let dotGroup = null;
  let raf = 0;

  function renderSteps() {
    const ss = SC[cur].steps;
    stepsEl.innerHTML = ss.map((t, i) => {
      const cls = i < step ? 'done' : i === step ? 'active' : '';
      return `<li class="${cls}"><span class="num">${i+1}</span><span>${t}</span></li>`;
    }).join('');
    titleEl.textContent = SC[cur].title;
    nextBtn.disabled = step >= ss.length;
    nextBtn.textContent = step >= ss.length ? '✓ 已完成' : '▶ 下一步';
  }
  function redraw() {
    if (dotGroup) { dotGroup.dots.forEach(d => d.el.remove()); dotGroup = null; }
    dotGroup = SC[cur].draw(step);
    if (step === 0) {
      const hint = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      hint.setAttribute('x', '190');
      hint.setAttribute('y', '120');
      hint.setAttribute('text-anchor', 'middle');
      hint.setAttribute('dy', '0.35em');
      hint.setAttribute('font-size', '15');
      hint.setAttribute('fill', '#6B7280');
      hint.textContent = '按下一步，開始加入元件';
      svg.appendChild(hint);
    }
    readout.style.display = (cur === 'div' && step >= 6) ? 'block' : (cur === 'div' ? 'none' : 'none');
  }
  function setScenario(c) {
    cur = c; step = 0; readout.style.display = 'none';
    [...tabs.querySelectorAll('button')].forEach(b => b.classList.toggle('active', b.dataset.c === c));
    renderSteps(); redraw();
  }
  function tick() {
    if (dotGroup) {
      const p = svg.querySelector('#' + dotGroup.pid);
      if (p) {
        const L = p.getTotalLength();
        for (const d of dotGroup.dots) {
          d.offset = (d.offset + 0.012) % 1;
          const pt = p.getPointAtLength(d.offset * L);
          d.el.setAttribute('cx', pt.x);
          d.el.setAttribute('cy', pt.y);
        }
      }
    }
    raf = requestAnimationFrame(tick);
  }

  tabs.addEventListener('click', e => {
    const b = e.target.closest('button[data-c]'); if (b) setScenario(b.dataset.c);
  });
  nextBtn.addEventListener('click', () => {
    if (step < SC[cur].steps.length) { step++; renderSteps(); redraw(); }
  });
  resetBtn.addEventListener('click', () => { step = 0; renderSteps(); redraw(); });
  setScenario('led');
  tick();
})();
