/* ============================================================
 * 新興數位加工設備 — 圖鑑展開 + 技術配對挑戰
 * ============================================================ */

const EQUIPMENT = [
  { emoji: '💧', name: '光固化樹脂 3D 列印', tag: '高精度列印',
    img: 'resin-printer.jpg', credit: 'Tampere Hacklab・CC BY 2.0', file: 'Elegoo_mars.jpg',
    principle: '用 UV 紫外光（常透過 LCD 遮罩）逐層固化液態的光敏樹脂。',
    strength: '精度遠高於 FDM，表面光滑細緻，能印出極精細的結構。',
    use: '牙科模型與假牙、珠寶蠟模、公仔模型、精密零件。',
    brand: 'Formlabs（美）、Phrozen 普羅森（臺灣）、ELEGOO、Anycubic（中）。' },
  { emoji: '⚙️', name: '金屬 3D 列印', tag: '加工金屬',
    img: 'metal-3dprint.jpg', credit: 'CSIRO・CC BY 3.0', file: 'CSIRO_ScienceImage_1761_3D_printed_titanium_horseshoes.jpg',
    principle: '用高功率雷射，逐層熔融金屬粉末（雷射粉床熔融，SLM／DMLS 技術）。另有把金屬粉混黏結劑擠出成形、再脫脂燒結的做法（黏結粉末擠出，如 Markforged Metal X）。',
    strength: '能做出傳統加工無法達成的內部複雜流道、輕量化鏤空結構。',
    use: '航太引擎零件、客製化醫療植入物（如人工關節）、賽車零件。',
    brand: '雷射粉床熔融：EOS（德）、Colibrium Additive（美，原 GE Additive,2024 年更名）；黏結粉末擠出後燒結：Markforged（美）。（依 Markforged 官方產品頁與 Additive Manufacturing Media、Metal AM 的更名報導）' },
  { emoji: '📷', name: '3D 掃描器', tag: '實體轉數位',
    img: '3d-scanner.jpg', credit: 'Creative Tools・CC BY 2.0', file: 'VIUscan_handheld_3D_scanner_in_use.jpg',
    principle: '用結構光或雷射量測物體表面的形狀，轉成 3D 數位模型。',
    strength: '把「實體 → 數位」，方向與 3D 列印相反，是「逆向工程」的關鍵。',
    use: '逆向工程、文物與藝術品數位典藏、客製化（如量身訂製義肢）。',
    brand: 'SHINING 3D EinScan（中）、Revopoint（中）、Artec（盧森堡）。' },
  { emoji: '🌈', name: 'UV 平台印刷機', tag: '表面彩印',
    principle: '噴印 UV 墨水並即時用 UV 光固化，可直接印在各種材質表面。',
    strength: '不必貼標籤或轉印，能直接在有厚度的成品表面（平整或起伏很小的面）印出彩色圖案與文字；圓柱形的杯子、筆桿要另外裝旋轉治具。',
    use: '客製化手機殼、招牌、獎牌與獎盃銘牌、文創商品的表面印刷。',
    brand: 'Roland DG（日）、Mimaki（日）。' },
  { emoji: '🔄', name: '五軸 CNC 加工機', tag: '複雜曲面',
    principle: '在 X／Y／Z 三軸之外，再加上兩個旋轉軸，刀具能從更多角度切削。',
    strength: '一次夾持就能加工複雜曲面，精度高、不需反覆翻面。',
    use: '航太渦輪葉片、精密模具、複雜的機械零件。',
    brand: 'DMG MORI（德／日）、Haas（美）等工具機大廠。' },
  { emoji: '🧬', name: '生成式設計', tag: 'AI 輔助設計',
    principle: '設定目標（載重、材料、製造方式、限制），由 AI 演算法自動生成多種最佳化結構。',
    strength: '常產生「仿生」的有機造型，在足夠強度下達到極致的輕量化。',
    use: '輕量化零件、太空與汽車結構設計。（這是軟體／演算法，將在第 3 章深入）',
    brand: 'Autodesk Fusion 生成式設計、nTopology。' },
];

let openCount = 0, matchBuilt = false;
const opened = new Set();

(function buildList() {
  const list = document.getElementById('emgList');
  EQUIPMENT.forEach((e, i) => {
    const card = document.createElement('div');
    card.className = 'emg-card';
    card.innerHTML = `
      <div class="emg-head">
        <span class="eh-emoji">${e.emoji}</span>
        <span><span class="eh-name">${e.name}</span>　<span class="eh-tag">${e.tag}</span></span>
        <span class="eh-arrow">▸</span>
      </div>
      <div class="emg-body"><div class="emg-body-inner">
        ${e.img ? `<figure class="figure" style="margin:0 0 12px">
          <img src="../../assets/photos/${e.img}" alt="${e.name}" loading="lazy">
          <figcaption>📷 實物照片　${e.credit}・<a href="https://commons.wikimedia.org/wiki/File:${e.file}" target="_blank" rel="noopener">Wikimedia Commons</a></figcaption>
        </figure>` : ''}
        <div class="er"><b>原理：</b>${e.principle}</div>
        <div class="er"><b>新穎之處：</b>${e.strength}</div>
        <div class="er"><b>應用：</b>${e.use}</div>
        <div class="er" style="color:var(--text-muted)"><b>代表品牌：</b>${e.brand}</div>
      </div></div>`;
    card.querySelector('.emg-head').addEventListener('click', () => {
      card.classList.toggle('open');
      if (typeof SoundFX !== 'undefined') SoundFX.click();
      if (card.classList.contains('open') && !opened.has(i)) {
        opened.add(i);
        openCount++;
        if (openCount >= 4 && !matchBuilt) buildMatch();
      }
    });
    list.appendChild(card);
  });
})();

/* ---- 技術配對挑戰 ---- */
function buildMatch() {
  matchBuilt = true;
  document.getElementById('matchGate').style.display = 'none';
  const QUIZ = [
    { question: '牙醫要為病人製作一個極精密的牙齒模型，最適合哪種技術？',
      options: [
        { text: '光固化樹脂 3D 列印', correct: true, explain: '正確。樹脂列印精度高、表面細緻，是牙科模型的首選。' },
        { text: 'FDM 塑膠 3D 列印', correct: false,
        explain: 'FDM 的精度與表面光滑度都不如光固化樹脂列印，難以呈現牙齒模型的細節。' },
        { text: '五軸 CNC', correct: false,
        explain: '五軸 CNC 在牙科多用來從氧化鋯等塊材切削出牙冠、假牙（減法加工）；本題要的是細節多的牙齒模型，逐層固化的光固化樹脂列印更常用。' },
      ] },
    { question: '博物館想把一件古董花瓶數位典藏、建立精確的 3D 模型，該用什麼？',
      options: [
        { text: '金屬 3D 列印', correct: false,
        explain: '金屬 3D 列印是把數位模型「做出來」（數位→實體）；典藏需要的是把實體轉成數位。' },
        { text: '3D 掃描器', correct: true, explain: '正確。3D 掃描把「實體 → 數位」，是數位典藏與逆向工程的關鍵。' },
        { text: 'UV 印刷機', correct: false,
        explain: 'UV 印刷機是在物體表面印彩色圖案，不會量測形狀，也建立不了 3D 模型。' },
      ] },
    { question: '航太公司要做一個「內部有複雜散熱通道」的鈦合金零件，最適合？',
      options: [
        { text: '雷射切割', correct: false,
        explain: '雷射切割主要依 X、Y 軸切出板材的平面輪廓，做不出零件內部的立體通道。' },
        { text: '金屬 3D 列印', correct: true, explain: '正確。金屬 3D 列印能做出傳統加工無法達成的內部複雜流道。' },
        { text: '3D 掃描器', correct: false,
        explain: '3D 掃描器只能把現有實體轉成數位模型，本身不會製造零件。' },
      ] },
    { question: '想在一座已經做好的木製獎盃底座正面（平整的木面）上，印出彩色的校徽，該用？',
      options: [
        { text: 'UV 平台印刷機', correct: true, explain: '正確。UV 平台印刷機能直接在有厚度的成品平整表面印出彩色圖案；但噴頭離工件很近，起伏大的曲面印不好。' },
        { text: '光固化樹脂列印', correct: false,
        explain: '樹脂列印是從無到有印出新物件，不能在已經做好的木製獎盃表面印上彩色圖案。' },
        { text: 'CNC 雕銑', correct: false,
        explain: 'CNC 雕銑是用刀具切削材料，可以刻出圖形，但印不出彩色。' },
      ] },
  ];
  // 答錯時看完解說後重出題，答對才算完成（避免「答錯也計入完成」）
  let answered = 0;
  QUIZ.forEach((q, i) => {
    const box = document.createElement('div');
    box.style.marginBottom = '14px';
    document.getElementById('matchQuiz').appendChild(box);
    function renderQ() {
      Interactions.DiagnosisQuiz({
        logKey: 'q' + (i + 1),
        container: box, question: `第 ${i + 1} 題　${q.question}`, options: q.options,
        onRetry: renderQ,
        onAnswer: (correct) => {
          if (correct) {
            answered++;
            if (answered === QUIZ.length) {
              celebrateModule('ch2-emerging', '新興數位加工設備');
              document.getElementById('nextBtn').classList.add('pop-in');
            }
          }   /* 答錯:解說下方的「再試一次」由學生自己按 */
        },
      });
    }
    renderQ();
  });
}
