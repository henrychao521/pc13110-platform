/* ============================================================
 * 認識 ESP32 與實作 — 腳位互動圖 + 開發流程排序 + 檢核
 * ============================================================ */

/* 代表性腳位:[名稱, 類別色, 功能說明] */
const CAT = {
  pwr:  '#DC2626', gpio: '#16A34A', adc: '#2563EB', dac: '#7C3AED',
  touch:'#0891B2', serial:'#D97706', flash:'#64748B',
};
const PINS_L = [
  { n: '3V3', c: 'pwr',   d: '電源輸出腳位:提供 3.3V 電源給外部元件。' },
  { n: 'GND', c: 'pwr',   d: '接地腳位:電路的共同參考點,所有元件都要接到 GND。' },
  { n: 'GPIO36', c: 'adc', d: '類比輸入腳位:可用 analogRead() 讀取類比訊號(如感測器電壓)。注意:GPIO34-39 只能輸入,不能輸出。' },
  { n: 'GPIO25', c: 'dac', d: 'DAC 數位類比轉換腳位:能輸出真正的類比電壓,常用於音訊輸出。' },
  { n: 'GPIO4',  c: 'touch', d: '觸控感測腳位:內建電容觸控功能,人手碰觸即可感測,免接按鈕。' },
  { n: 'GPIO2',  c: 'gpio', d: '一般數位 I/O 腳位:可用 digitalWrite() 輸出高/低電位,常用來接 LED。' },
];
const PINS_R = [
  { n: '5V',   c: 'pwr',   d: '電源腳位:插 USB 時,這支腳直接接到 USB 的 5V,可供 5V 小電流元件使用;板上的穩壓 IC 則把 5V 降成 3.3V 給 ESP32 晶片。' },
  { n: 'GPIO1（TX）', c: 'serial', d: '序列埠 TX 腳位:程式燒錄與序列通訊使用。建議避免接其他元件,以免無法輸出序列訊息。' },
  { n: 'GPIO3（RX）', c: 'serial', d: '序列埠 RX 腳位:序列通訊接收使用,同樣建議保留。' },
  { n: 'GPIO6-11', c: 'flash', d: 'SPI 快閃記憶體腳位:模組內部已接到存放程式的快閃記憶體(Flash),外接元件會干擾 CPU 讀取程式,導致無法開機或當機,不要使用。(程式燒錄走的是 GPIO1/GPIO3 序列埠)' },
  { n: 'GPIO21', c: 'gpio', d: 'I2C 的 SDA 腳位:可與 LCD、感測器等 I2C 介面裝置通訊。' },
  { n: 'EN',   c: 'pwr',   d: 'Enable 重置腳位:當 EN 為低電位時會重新啟動 ESP32(相當於重開機)。' },
];

(function buildBoard() {
  const board = document.getElementById('espBoard');
  const colL = document.createElement('div'); colL.className = 'pin-col';
  const chip = document.createElement('div'); chip.className = 'esp-chip'; chip.textContent = 'ESP32';
  const colR = document.createElement('div'); colR.className = 'pin-col';
  function addPin(col, p, right) {
    const el = document.createElement('div');
    el.className = 'pin' + (right ? ' pin-r' : '');
    el.textContent = p.n;
    el.style.background = CAT[p.c];
    el.addEventListener('click', () => {
      document.querySelectorAll('.pin.sel').forEach(x => x.classList.remove('sel'));
      el.classList.add('sel');
      document.getElementById('pinInfo').innerHTML = `<strong>${p.n}</strong>　${p.d}`;
      if (typeof SoundFX !== 'undefined') SoundFX.click();
    });
    col.appendChild(el);
  }
  PINS_L.forEach(p => addPin(colL, p, false));
  PINS_R.forEach(p => addPin(colR, p, true));
  board.appendChild(colL); board.appendChild(chip); board.appendChild(colR);
})();

/* ---- 開發流程排序 ---- */
Interactions.SequencePuzzle({
  logKey: 'order',
  container: '#seqArea',
  title: '把 ESP32 在 Arduino IDE 的開發流程排回正確順序',
  items: [
    '下載並安裝 Arduino IDE 與 USB 晶片驅動程式(CP210x 或 CH340)',
    '在「開發板管理員」安裝 ESP32 相容性套件',
    '在工具選單選擇開發板(如 NodeMCU-32S,選 Node32s 也可)與序列埠',
    '撰寫程式,編譯並上傳燒錄到 ESP32',
  ],
  onComplete: () => {},
});

/* ============================================================
 * PWM 工作週期模擬 — 方波繪製 + LED 亮度 + 平均電壓
 * ============================================================ */
(function pwmSim() {
  const canvas = document.getElementById('pwmCanvas');
  if (!canvas) return;
  const slider = document.getElementById('dutySlider');
  const dutyVal = document.getElementById('dutyVal');
  const led = document.getElementById('pwmLed');
  const volt = document.getElementById('pwmVolt');

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = 190;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const duty = +slider.value / 100;
    const padL = 44, padR = 14, yHi = 38, yLo = h - 44;

    /* 3.3V / 0V 參考線與標籤 */
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(padL, yHi); ctx.lineTo(w - padR, yHi); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padL, yLo); ctx.lineTo(w - padR, yLo); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#94A3B8'; ctx.font = '10px "JetBrains Mono"'; ctx.textAlign = 'right';
    ctx.fillText('3.3V', padL - 6, yHi + 3);
    ctx.fillText('0V', padL - 6, yLo + 3);

    /* 平均電壓虛線 */
    const yAvg = yLo - (yLo - yHi) * duty;
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(padL, yAvg); ctx.lineTo(w - padR, yAvg); ctx.stroke();
    ctx.setLineDash([]);

    /* 方波:4 個週期,高電位比例 = duty */
    const periods = 4, pw = (w - padL - padR) / periods;
    ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 2.5;
    ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(padL, duty > 0 ? yHi : yLo);
    for (let i = 0; i < periods; i++) {
      const x0 = padL + i * pw, xMid = x0 + pw * duty, x1 = x0 + pw;
      if (duty > 0) { ctx.lineTo(x0, yHi); ctx.lineTo(xMid, yHi); }
      if (duty < 1) { ctx.lineTo(xMid, yLo); ctx.lineTo(x1, yLo); }
    }
    if (duty >= 1) ctx.lineTo(w - padR, yHi);
    ctx.stroke();

    /* 平均電壓標籤(移到方波後繪製並加底框,避免被波形線條壓住) */
    const avgLabel = '平均 ' + (Math.round(3.3 * duty * 1000) / 1000).toFixed(3) + 'V';
    const avgW = ctx.measureText(avgLabel).width;
    const avgX = padL + 6, avgY = yAvg - 5;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(avgX - 3, avgY - 11, avgW + 6, 14);
    ctx.fillStyle = '#F59E0B'; ctx.textAlign = 'left';
    ctx.fillText(avgLabel, avgX, avgY);

    /* 週期標註(頻率固定 1kHz → 1ms) */
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, h - 24); ctx.lineTo(padL + pw, h - 24);
    ctx.moveTo(padL, h - 28); ctx.lineTo(padL, h - 20);
    ctx.moveTo(padL + pw, h - 28); ctx.lineTo(padL + pw, h - 20);
    ctx.stroke();
    ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'center';
    ctx.fillText('1 週期 = 1 ms(1 kHz)', padL + pw / 2, h - 8);
    ctx.fillText('duty ' + Math.round(duty * 100) + '%', w - padR - 44, 20);
  }

  function update() {
    const d = +slider.value;
    dutyVal.textContent = d + '%';
    led.style.opacity = (d / 100).toFixed(2);
    volt.textContent = (Math.round(3.3 * d * 10) / 1000).toFixed(3) + ' V';   /* 三位小數:25% → 0.825 V,與檢核題一致(toFixed(2) 會顯示 0.82) */
    draw();
  }
  slider.addEventListener('input', update);
  window.addEventListener('resize', draw);
  update();
})();

/* ---- 檢核 ---- */
const QUIZ = [
  { question: 'ESP32 相較於一般 Arduino Uno,最大的優勢是什麼?',
    options: [
      { text: '內建 WiFi 與藍牙,適合物聯網專案', correct: true,
        explain: '正確。ESP32 把 WiFi 與藍牙做進晶片,還有雙核心 CPU,很適合需要連網的專案。' },
      { text: '工作電壓是 5V,可直接接各種 5V 感測器', correct: false,
        explain: 'ESP32 的工作電壓是 3.3V,不是 5V;它相較於 Uno 最大的優勢是內建 WiFi 與藍牙。' },
      { text: '運算速度較慢,但比 Uno 更省電', correct: false,
        explain: 'ESP32 是雙核心 CPU,運算速度比 Uno 快;它最大的優勢是內建 WiFi 與藍牙。' },
    ] },
  { question: 'ESP32 的 GPIO6～11 腳位,為什麼「不建議使用」?',
    options: [
      { text: '它們已接到模組內部存放程式的快閃記憶體,接其他元件會讓程式無法讀取、無法開機或當機', correct: true,
        explain: '正確。GPIO6～11 是 ESP32 讀取 SPI 快閃記憶體(Flash)的腳位,CPU 執行程式時一直在用;燒錄程式則是走 GPIO1/GPIO3 的序列埠。' },
      { text: '它們是只能輸入、不能輸出的腳位,所以沒辦法用來控制 LED 或馬達這類需要輸出訊號的元件', correct: false,
        explain: '只能輸入的是 GPIO34～39。GPIO6～11 的問題是已接到模組內部的快閃記憶體,CPU 執行程式時一直在用。' },
      { text: '它們輸出的是 5V 而不是 3.3V,直接接上一般 3.3V 的感測器或模組會把元件燒壞', correct: false,
        explain: 'ESP32 的 GPIO 都是 3.3V 邏輯,沒有 5V 輸出的腳位。GPIO6～11 的問題是已接到模組內部的快閃記憶體。' },
    ] },
  { question: '在「序列埠控制 LED」實作中,為什麼「閃爍模式」的程式碼要放在會持續執行的迴圈裡?',
    options: [
      { text: '因為閃爍需要「持續地」改變 LED 狀態,不是一次性設定', correct: true,
        explain: '正確。恆亮/恆滅是一次設定;閃爍要不斷切換狀態,所以必須放在持續執行的迴圈中。' },
      { text: '因為 LED 設定一次就會自己閃,放進迴圈只是讓程式比較整齊', correct: false,
        explain: 'LED 本身只有亮與滅兩種狀態,不會自己閃;要閃爍就得由程式反覆切換,所以要放在持續執行的迴圈裡。' },
      { text: '因為程式放在迴圈裡比較省電,LED 也比較不容易壞', correct: false,
        explain: '放在迴圈裡和省電無關。閃爍要不斷切換亮與滅,不是一次性設定,所以必須放在持續執行的迴圈中。' },
    ] },
  { question: 'ESP32 以 PWM 輸出(高電位 3.3V),工作週期 25% 時,腳位的「平均電壓」約是多少?',
    options: [
      { text: '約 0.825V(3.3V × 0.25)', correct: true,
        explain: '正確。平均電壓 = 高電位電壓 × 工作週期 = 3.3V × 0.25 = 0.825V,LED 看起來就是「約四分之一亮」。' },
      { text: '3.3V,因為高電位本來就是 3.3V', correct: false,
        explain: '3.3V 只是「高電位瞬間」的電壓。PWM 有 75% 的時間在低電位,平均要乘上工作週期。' },
      { text: '0V,因為大部分時間都在低電位', correct: false,
        explain: '雖然低電位時間較長,但仍有 25% 時間輸出 3.3V,平均電壓是 3.3 × 0.25 = 0.825V。' },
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
        celebrateModule('ch5-esp32', '認識 ESP32 與實作');
        document.getElementById('nextBtn').classList.add('pop-in');
      }
    },
  });
}
