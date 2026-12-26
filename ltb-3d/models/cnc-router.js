// 桌上型三軸 CNC 雕銑機 3D 教學模型（單位：mm，Y 朝上，正面朝 +Z，底面在 y = 0）

const COLORS = {
  aluExtrusion: 0xc8cfd6,
  aluAnodizedDark: 0x3b424c,
  aluAnodizedBlue: 0x2a6fb0,
  steelShaft: 0xdce2e8,
  leadscrewSteel: 0xbac2ca,
  brassNut: 0xd4a442,
  bearingHousing: 0x8d959f,
  rubberFoot: 0x1e2126,
  stepperBlack: 0x242830,
  stepperCap: 0xc2c8cf,
  connectorWhite: 0xe6e8eb,
  couplerSilver: 0xcfd5dc,
  couplerSpiderRed: 0xc43b3b,
  spindleBody: 0xd0d6dc,
  spindleCapBlack: 0x20242b,
  colletNutBlack: 0x22262e,
  colletBrass: 0xc99c3c,
  carbideSilver: 0xdce3ea,
  woodStock: 0xd4a56a,
  clampBlue: 0x2563a6,
  clampBoltBlack: 0x2b3038,
  highlightEmissive: 0x3877b8
};

// 機台整體尺寸與機構座標常數（mm）
const MACHINE_W = 420;
const MACHINE_H = 400;
const MACHINE_D = 480;

const FOOT_H = 10;
const RAIL_W = 30;
const RAIL_H = 40;
const RAIL_CENTER_X = MACHINE_W / 2 - RAIL_W / 2; // 195 mm，使側軌外緣位於 ±210 mm
const RAIL_CENTER_Y = FOOT_H + RAIL_H / 2;        // 30 mm（y = 10 ~ 50）

const FRONT_PLATE_T = 10;
const FRONT_PLATE_Z0 = MACHINE_D / 2 - FRONT_PLATE_T; // +230 mm（前緣 +240 mm）
const REAR_PLATE_T = 10;
const REAR_STEPPER_LEN = 32;
// 後馬達占 z = -240 ~ -208，後端板位於 z = -208 ~ -198
const REAR_WALL_Z0 = -MACHINE_D / 2 + REAR_STEPPER_LEN; // -208 mm
const REAR_WALL_Z1 = REAR_WALL_Z0 + REAR_PLATE_T;       // -198 mm

const Y_SHAFT_X = 152;
const Y_SHAFT_Y = 26;
const Y_SCREW_Y = 26;

const BED_W = 300;
const BED_H = 16;
const BED_D = 330;
const BED_Y0 = 58; // 工作平台底面 y = 58，頂面 y = 74 mm

const STOCK_W = 160;
const STOCK_H = 20;
const STOCK_D = 140;

const GANTRY_UPRIGHT_T = 12;
const GANTRY_UPRIGHT_INNER_X = 164; // 兩側立柱內緣 ±164 mm（淨寬 328 mm）
const GANTRY_UPRIGHT_OUTER_X = GANTRY_UPRIGHT_INNER_X + GANTRY_UPRIGHT_T; // ±176 mm

const X_SHAFT_Y1 = 212;
const X_SHAFT_Y2 = 268;
const X_SCREW_Y = 240;
const X_DRIVE_Z = 2; // 相對於龍門架基準 Z 的偏移

const SPINDLE_Z_OFFSET = 58; // 主軸中心相對於龍門架基準 Z 的前移量
const Z_RAIL_Z_OFFSET = 20;  // Z 軸導桿與螺桿相對於龍門架基準 Z 的偏移

const X_TRAVEL = 276;  // px: 0 ~ 1 對應 -138 ~ +138 mm
const Y_TRAVEL = 292;  // py: 0 ~ 1 對應 +146 ~ -146 mm（數值變大往機台後方，和 X、Z 合成右手座標）
const Z_TRAVEL = 60;   // pz: 0 ~ 1 對應下降 0 ~ 60 mm

const CUTTER_TIP_TOP_Y = 136; // pz = 0 時刀尖高度（pz = 1 時為 76 mm > 平台 74 mm）

export const meta = {
  version: 2,
  id: 'cnc-router',
  name: '桌上型三軸 CNC 雕銑機',
  units: 'mm',
  size: { x: MACHINE_W, y: MACHINE_H, z: MACHINE_D },
  sizeTolerance: 0.02,
  sizeSource: '桌上型三軸雕銑機常見規格（行程約 300 × 300 × 60 mm）；外形為估計',
  sizeIgnores: ['gantry', 'carriage', 'spindle', 'collet', 'cutter'],
  controls: [
    { key: 'px', label: 'X 軸', min: 0, max: 1, step: 0.01, value: 0.5, unit: '' },
    { key: 'py', label: 'Y 軸', min: 0, max: 1, step: 0.01, value: 0.5, unit: '' },
    { key: 'pz', label: 'Z 軸下降', min: 0, max: 1, step: 0.01, value: 0.3, unit: '' }
  ],
  parts: [
    {
      key: 'base',
      label: '底座',
      desc: '鋁擠型框架與雙Y軸導軌，負責支撐機台並引導龍門架前後滑動。',
      ex: [0, 0, 0],
      pin: [100, 26, 246],   // 指前端板；底座中央被工作平台蓋住
      sub: { rearEnd: [0, 0, -300] } // 後端板先往後退，龍門架才能沿導軌滑出來；Y 軸推到最後面再拆開也要放得下
    },
    {
      key: 'bed',
      label: '工作平台',
      desc: '帶有T型槽的鋁合金平台，用來固定加工材料並維持平面度。',
      ex: [0, 40, 0], pin: [114, 66.7, -55]
    },
    {
      key: 'stock',
      label: '工件與壓板',
      desc: '待雕刻的木料與四組T槽壓板，夾緊工件避免切削時移動。',
      ex: [0, 100, 0]
    },
    {
      key: 'gantry',
      label: '龍門架',
      desc: '跨在平台兩側的移動橋架，沿底座導軌前後移動負責Y軸行程。',
      ex: [0, 0, -250]
    },
    {
      key: 'carriage',
      label: 'X 軸滑座',
      desc: '沿龍門架左右滑動的Z軸滑台，內含中空主軸夾環帶動刀具升降。',
      ex: [0, 390, 320], pin: [25.5, 254.7, 13.3] // 刀具組（滑座、主軸、夾頭、銑刀）都要升得比工件快，從後方往前移時才不會掃過木料
    },
    {
      key: 'spindle',
      label: '主軸馬達',
      desc: '高速旋轉的圓筒形電動馬達，提供端銑刀切削材料所需的轉速。',
      ex: [0, 245, 320]
    },
    {
      key: 'collet',
      label: '夾頭',
      desc: '裝在主軸底端的ER11螺帽與彈性筒夾，負責同軸夾緊銑刀柄。',
      ex: [0, 175, 320]
    },
    {
      key: 'cutter',
      label: '端銑刀',
      desc: '兩刃螺旋碳化鎢銑刀，旋轉時側面與底刃可同時向下或橫向切削。',
      ex: [0, 110, 320]
    },
    {
      key: 'screws',
      label: '導螺桿',
      desc: 'X、Y、Z三軸螺紋鋼桿，將馬達的旋轉運動轉換成精準直線進給。',
      ex: [0, 0, 0], // Y 軸螺桿留在底座，X 軸的往左抽出，Z 軸的跟著滑座
      inside: ['base', 'carriage'],
      sub: { xScrew: [-380, 0, -250], zScrew: [0, 390, 320] }
    },
    {
      key: 'steppers',
      label: '步進馬達',
      desc: '分別驅動三軸導螺桿的數位馬達，依脈衝訊號精確控制移動距離。',
      ex: [0, 0, 0], // 三顆馬達各沿自己的軸退開
      sub: { xStepper: [200, 0, -250], yStepper: [0, 0, -390], zStepper: [0, 500, 320] }
    }
  ]
};

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'cnc-router';

  // 共用材質庫（金屬 metalness 0.6~0.95、roughness 0.25~0.5；非金屬 metalness 0）
  const mats = {
    extrusion: new THREE.MeshStandardMaterial({
      color: COLORS.aluExtrusion,
      metalness: 0.78,
      roughness: 0.34
    }),
    darkAlu: new THREE.MeshStandardMaterial({
      color: COLORS.aluAnodizedDark,
      metalness: 0.72,
      roughness: 0.38
    }),
    blueAlu: new THREE.MeshStandardMaterial({
      color: COLORS.aluAnodizedBlue,
      metalness: 0.75,
      roughness: 0.32
    }),
    steelShaft: new THREE.MeshStandardMaterial({
      color: COLORS.steelShaft,
      metalness: 0.92,
      roughness: 0.25
    }),
    leadscrew: new THREE.MeshStandardMaterial({
      color: COLORS.leadscrewSteel,
      metalness: 0.88,
      roughness: 0.28
    }),
    brass: new THREE.MeshStandardMaterial({
      color: COLORS.brassNut,
      metalness: 0.85,
      roughness: 0.3
    }),
    bearing: new THREE.MeshStandardMaterial({
      color: COLORS.bearingHousing,
      metalness: 0.76,
      roughness: 0.36
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: COLORS.rubberFoot,
      metalness: 0,
      roughness: 0.88
    }),
    stepperBlack: new THREE.MeshStandardMaterial({
      color: COLORS.stepperBlack,
      metalness: 0,
      roughness: 0.62
    }),
    stepperCap: new THREE.MeshStandardMaterial({
      color: COLORS.stepperCap,
      metalness: 0.82,
      roughness: 0.32
    }),
    connector: new THREE.MeshStandardMaterial({
      color: COLORS.connectorWhite,
      metalness: 0,
      roughness: 0.55
    }),
    coupler: new THREE.MeshStandardMaterial({
      color: COLORS.couplerSilver,
      metalness: 0.85,
      roughness: 0.28
    }),
    spiderRed: new THREE.MeshStandardMaterial({
      color: COLORS.couplerSpiderRed,
      metalness: 0,
      roughness: 0.5
    }),
    spindle: new THREE.MeshStandardMaterial({
      color: COLORS.spindleBody,
      metalness: 0.86,
      roughness: 0.27
    }),
    spindleBlack: new THREE.MeshStandardMaterial({
      color: COLORS.spindleCapBlack,
      metalness: 0,
      roughness: 0.58
    }),
    colletNut: new THREE.MeshStandardMaterial({
      color: COLORS.colletNutBlack,
      metalness: 0.75,
      roughness: 0.36
    }),
    colletBrass: new THREE.MeshStandardMaterial({
      color: COLORS.colletBrass,
      metalness: 0.86,
      roughness: 0.28
    }),
    carbide: new THREE.MeshStandardMaterial({
      color: COLORS.carbideSilver,
      metalness: 0.94,
      roughness: 0.25
    }),
    wood: new THREE.MeshStandardMaterial({
      color: COLORS.woodStock,
      metalness: 0,
      roughness: 0.78
    }),
    clampBlue: new THREE.MeshStandardMaterial({
      color: COLORS.clampBlue,
      metalness: 0.76,
      roughness: 0.32
    }),
    boltBlack: new THREE.MeshStandardMaterial({
      color: COLORS.clampBoltBlack,
      metalness: 0.68,
      roughness: 0.42
    })
  };

  // 建立矩形或 T 槽鋁擠型剖面（中心於 0, 0，寬 w、高 h，四邊帶槽）
  function createTSlotProfileShape(w, h, slotW, slotD) {
    const hw = w / 2;
    const hh = h / 2;
    const sw = slotW / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    // 底邊
    shape.lineTo(-sw, -hh);
    shape.lineTo(-sw, -hh + slotD);
    shape.lineTo(sw, -hh + slotD);
    shape.lineTo(sw, -hh);
    shape.lineTo(hw, -hh);
    // 右邊
    shape.lineTo(hw, -sw);
    shape.lineTo(hw - slotD, -sw);
    shape.lineTo(hw - slotD, sw);
    shape.lineTo(hw, sw);
    shape.lineTo(hw, hh);
    // 頂邊
    shape.lineTo(sw, hh);
    shape.lineTo(sw, hh - slotD);
    shape.lineTo(-sw, hh - slotD);
    shape.lineTo(-sw, hh);
    shape.lineTo(-hw, hh);
    // 左邊
    shape.lineTo(-hw, sw);
    shape.lineTo(-hw + slotD, sw);
    shape.lineTo(-hw + slotD, -sw);
    shape.lineTo(-hw, -sw);
    shape.closePath();
    return shape;
  }

  // 建立正六邊形外框路徑（可選中央圓孔，用於螺帽）
  function createHexagonShape(outerRadius, innerHoleRadius) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x = Math.cos(angle) * outerRadius;
      const y = Math.sin(angle) * outerRadius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    if (innerHoleRadius > 0) {
      const hole = new THREE.Path();
      hole.absarc(0, 0, innerHoleRadius, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    return shape;
  }

  // 建立帶倒角方形剖面（用於 NEMA 17 步進馬達機身）
  function createChamferRectShape(w, h, chamfer) {
    const hw = w / 2;
    const hh = h / 2;
    const c = Math.min(chamfer, hw * 0.4, hh * 0.4);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + c, -hh);
    shape.lineTo(hw - c, -hh);
    shape.lineTo(hw, -hh + c);
    shape.lineTo(hw, hh - c);
    shape.lineTo(hw - c, hh);
    shape.lineTo(-hw + c, hh);
    shape.lineTo(-hw, hh - c);
    shape.lineTo(-hw, -hh + c);
    shape.closePath();
    return shape;
  }

  // 輔助建立內六角圓頭螺絲（圓柱頭 + 六角凹槽裝飾）
  function createSocketScrew(headR, headH) {
    const g = new THREE.Group();
    const headGeo = new THREE.CylinderGeometry(headR, headR, headH, 32);
    const head = new THREE.Mesh(headGeo, mats.boltBlack);
    head.position.y = headH / 2;
    g.add(head);
    return g;
  }

  // 輔助建立直線軸承座（SC12UU 樣式：方塊外殼配中空圓孔）
  function createLinearBlock(w, h, len, boreR) {
    const shape = new THREE.Shape();
    const hw = w / 2;
    const hh = h / 2;
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: len,
      bevelEnabled: false,
      curveSegments: 32
    });
    geo.translate(0, 0, -len / 2);
    return new THREE.Mesh(geo, mats.bearing);
  }

  // 1. 底座（base）：橡膠腳墊、兩側 30×40 鋁擠型、前後端板、平台支撐軌與雙 Y 軸導軌
  function buildBase() {
    const group = new THREE.Group();
    group.name = 'base';

    // 四個角落防震橡膠腳墊（底面貼齊 y = 0）
    const footGeo = new THREE.CylinderGeometry(14, 15, FOOT_H, 32);
    const footWasherGeo = new THREE.CylinderGeometry(9, 9, 1.5, 32);
    const footCoords = [
      [-192, -222],
      [192, -222],
      [-192, 222],
      [192, 222]
    ];
    for (const [fx, fz] of footCoords) {
      const foot = new THREE.Mesh(footGeo, mats.rubber);
      foot.position.set(fx, FOOT_H / 2, fz);
      group.add(foot);
      const washer = new THREE.Mesh(footWasherGeo, mats.steelShaft);
      washer.position.set(fx, 1.2, fz);
      group.add(washer);
    }

    // 兩側 30×40 mm T 槽鋁擠型主樑（x = ±180 ~ ±210，y = 10 ~ 50，z = -240 ~ +230，前端頂著前板）
    const sideRailShape = createTSlotProfileShape(RAIL_W, RAIL_H, 8, 4.5);
    const sideRailGeo = new THREE.ExtrudeGeometry(sideRailShape, {
      depth: MACHINE_D - FRONT_PLATE_T,
      bevelEnabled: false
    });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(sideRailGeo, mats.extrusion);
      rail.position.set(side * RAIL_CENTER_X, RAIL_CENTER_Y, -MACHINE_D / 2);
      group.add(rail);
    }

    // 前端陽極鋁板（x = -210 ~ +210，y = 10 ~ 62，z = +230 ~ +240）
    const frontPlateGeo = new THREE.BoxGeometry(MACHINE_W, 52, FRONT_PLATE_T);
    const frontPlate = new THREE.Mesh(frontPlateGeo, mats.darkAlu);
    frontPlate.position.set(0, 36, FRONT_PLATE_Z0 + FRONT_PLATE_T / 2);
    group.add(frontPlate);

    // 後端：馬達安裝橫板、加強橫桿、兩個光軸座，拆開時整組往後退
    const rearEnd = new THREE.Group();
    rearEnd.name = 'rearEnd';
    group.add(rearEnd);

    // 後側馬達安裝橫板（x = -180 ~ +180，y = 10 ~ 62，z = -208 ~ -198）
    const rearW = MACHINE_W - RAIL_W * 2;
    const rearShape = new THREE.Shape();
    rearShape.moveTo(-rearW / 2, -26);
    rearShape.lineTo(rearW / 2, -26);
    rearShape.lineTo(rearW / 2, 26);
    rearShape.lineTo(-rearW / 2, 26);
    rearShape.closePath();
    const motorHole = new THREE.Path(); // 馬達的定位凸台（半徑 11）和聯軸器從這個孔穿過
    motorHole.absarc(0, Y_SCREW_Y - 36, 11.5, 0, Math.PI * 2, true);
    rearShape.holes.push(motorHole);
    const rearPlateGeo = new THREE.ExtrudeGeometry(rearShape, { depth: REAR_PLATE_T, bevelEnabled: false, curveSegments: 32 });
    const rearPlate = new THREE.Mesh(rearPlateGeo, mats.darkAlu);
    rearPlate.position.set(0, 36, REAR_WALL_Z0);
    rearEnd.add(rearPlate);

    // 後端底部加強橫桿（位於 z = -240 ~ -228，避開 Y 軸馬達，保持底座後緣完整）
    const rearBraceGeo = new THREE.BoxGeometry(140, 14, 12);
    for (const side of [-1, 1]) {
      const brace = new THREE.Mesh(rearBraceGeo, mats.darkAlu);
      brace.position.set(side * 110, 17, -MACHINE_D / 2 + 6);
      rearEnd.add(brace);
    }

    // 前後面板角落固定螺絲
    const sideBoltPositions = [
      [-195, 20],
      [-195, 42],
      [195, 20],
      [195, 42]
    ];
    for (const [bx, by] of sideBoltPositions) {
      const bolt = createSocketScrew(3.5, 3);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, by, MACHINE_D / 2);
      group.add(bolt);
    }

    // 平台縱向支撐鋁擠型（20×20 mm，位於 x = ±100，y = 38 ~ 58，供工作平台鎖固）
    const subSpan = FRONT_PLATE_Z0 - REAR_WALL_Z1; // 428 mm
    const subRailShape = createTSlotProfileShape(20, 20, 6, 3.5);
    const subRailGeo = new THREE.ExtrudeGeometry(subRailShape, {
      depth: subSpan,
      bevelEnabled: false
    });
    const bracketGeo = new THREE.BoxGeometry(24, 24, 10);
    for (const side of [-1, 1]) {
      const subRail = new THREE.Mesh(subRailGeo, mats.extrusion);
      subRail.position.set(side * 100, 48, REAR_WALL_Z1);
      group.add(subRail);

      // 前後支撐角碼
      const fBracket = new THREE.Mesh(bracketGeo, mats.darkAlu);
      fBracket.position.set(side * 100, 45, FRONT_PLATE_Z0 - 5); // 頂面比鋁擠型低 1 mm，不搶同一個平面
      group.add(fBracket);

      const rBracket = new THREE.Mesh(bracketGeo, mats.darkAlu);
      rBracket.position.set(side * 100, 45, REAR_WALL_Z1 + 5.5); // 後端板退開後看得到端面，比鋁擠型端面縮 0.5 mm
      group.add(rBracket);
    }

    // 雙 Y 軸硬化光軸導軌（Ø12 mm，位於 x = ±152，y = 26）
    const yShaftGeo = new THREE.CylinderGeometry(6, 6, subSpan, 32);
    yShaftGeo.rotateX(Math.PI / 2);
    const holderGeo = new THREE.BoxGeometry(28, 24, 12);
    for (const side of [-1, 1]) {
      const shaft = new THREE.Mesh(yShaftGeo, mats.steelShaft);
      shaft.position.set(side * Y_SHAFT_X, Y_SHAFT_Y, (FRONT_PLATE_Z0 + REAR_WALL_Z1) / 2);
      group.add(shaft);

      const frontHolder = new THREE.Mesh(holderGeo, mats.bearing);
      frontHolder.position.set(side * Y_SHAFT_X, Y_SHAFT_Y, FRONT_PLATE_Z0 - 6);
      group.add(frontHolder);

      const rearHolder = new THREE.Mesh(holderGeo, mats.bearing);
      rearHolder.position.set(side * Y_SHAFT_X, Y_SHAFT_Y, REAR_WALL_Z1 + 6);
      rearEnd.add(rearHolder);
    }

    // Y 軸螺桿前端軸承座（KP08 帶座軸承）
    const pillowGeo = new THREE.BoxGeometry(44, 22, 10);
    const pillow = new THREE.Mesh(pillowGeo, mats.bearing);
    pillow.position.set(0, Y_SCREW_Y, FRONT_PLATE_Z0 - 5);
    group.add(pillow);

    const bearingRingGeo = new THREE.CylinderGeometry(9, 9, 12, 32);
    bearingRingGeo.rotateX(Math.PI / 2);
    const bearingRing = new THREE.Mesh(bearingRingGeo, mats.steelShaft);
    bearingRing.position.set(0, Y_SCREW_Y, FRONT_PLATE_Z0 - 5);
    group.add(bearingRing);

    return group;
  }

  // 2. 工作平台（bed）：五道標準 T 型槽鋁合金台面 + 四顆沉頭固定螺絲
  function buildBed() {
    const group = new THREE.Group();
    group.name = 'bed';

    // 繪製 300 × 16 mm 含 5 條 T 槽之剖面（x: -150 ~ +150，y: 58 ~ 74）
    const shape = new THREE.Shape();
    const hw = BED_W / 2;
    const yBot = BED_Y0;
    const yTop = BED_Y0 + BED_H;
    shape.moveTo(-hw, yBot);
    shape.lineTo(hw, yBot);
    shape.lineTo(hw, yTop);

    const slotCenters = [120, 60, 0, -60, -120];
    for (const cx of slotCenters) {
      shape.lineTo(cx + 3, yTop);
      shape.lineTo(cx + 3, yTop - 4);
      shape.lineTo(cx + 6, yTop - 4);
      shape.lineTo(cx + 6, yTop - 9);
      shape.lineTo(cx - 6, yTop - 9);
      shape.lineTo(cx - 6, yTop - 4);
      shape.lineTo(cx - 3, yTop - 4);
      shape.lineTo(cx - 3, yTop);
    }
    shape.lineTo(-hw, yTop);
    shape.closePath();

    const bedGeo = new THREE.ExtrudeGeometry(shape, {
      depth: BED_D,
      bevelEnabled: false
    });
    const bedMesh = new THREE.Mesh(bedGeo, mats.extrusion);
    bedMesh.position.z = -BED_D / 2;
    group.add(bedMesh);

    // 四顆固定於縱向支撐樑上的沉頭螺絲（位於 x = ±100，z = ±130）
    const boltGeo = new THREE.CylinderGeometry(4, 2.5, 4, 32);
    for (const bx of [-100, 100]) {
      for (const bz of [-130, 130]) {
        const bolt = new THREE.Mesh(boltGeo, mats.boltBlack);
        bolt.position.set(bx, yTop - 1.5, bz);
        group.add(bolt);
      }
    }

    return group;
  }

  // 3. 工件與壓板（stock）：實木雕刻料塊 + 四組 T 槽壓板組件
  function buildStock() {
    const group = new THREE.Group();
    group.name = 'stock';

    // 木質待加工料塊（x: -80 ~ +80，y: 74 ~ 94，z: -70 ~ +70）
    const woodShape = new THREE.Shape();
    const bev = 0.6;
    const sw = STOCK_W / 2 - bev;
    const sd = STOCK_D / 2 - bev;
    woodShape.moveTo(-sw, -sd);
    woodShape.lineTo(sw, -sd);
    woodShape.lineTo(sw, sd);
    woodShape.lineTo(-sw, sd);
    woodShape.closePath();

    const woodGeo = new THREE.ExtrudeGeometry(woodShape, {
      depth: STOCK_H - bev * 2,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2
    });
    woodGeo.rotateX(-Math.PI / 2);
    const woodMesh = new THREE.Mesh(woodGeo, mats.wood);
    woodMesh.position.y = BED_Y0 + BED_H + bev;
    group.add(woodMesh);

    // 四組 T 槽壓板（夾爪壓在木料左右邊緣，T 型螺母鎖進 x = ±120 的 T 槽）
    const tNutGeo = new THREE.BoxGeometry(11, 4.2, 16);
    const studGeo = new THREE.CylinderGeometry(2.8, 2.8, 36, 32);
    const barGeo = new THREE.BoxGeometry(58, 6, 18);
    const heelGeo = new THREE.BoxGeometry(12, STOCK_H, 18);
    const knobGeo = new THREE.CylinderGeometry(8.5, 7.5, 7, 32);
    const gripBumpGeo = new THREE.BoxGeometry(19, 6, 3.2);

    const clampSpecs = [
      { side: -1, z: -45 },
      { side: -1, z: 45 },
      { side: 1, z: -45 },
      { side: 1, z: 45 }
    ];
    const bedTopY = BED_Y0 + BED_H; // 74 mm
    const stockTopY = bedTopY + STOCK_H; // 94 mm

    for (const spec of clampSpecs) {
      const cg = new THREE.Group();
      const s = spec.side;
      cg.position.set(0, 0, spec.z);

      // T 型螺母（位於床台 T 槽內部 y = 65.5 ~ 69.7）
      const tNut = new THREE.Mesh(tNutGeo, mats.boltBlack);
      tNut.position.set(s * 120, bedTopY - 6.5, 0);
      cg.add(tNut);

      // 螺桿柱
      const stud = new THREE.Mesh(studGeo, mats.boltBlack);
      stud.position.set(s * 120, bedTopY + 13, 0);
      cg.add(stud);

      // 後端支撐墊塊（頂住壓板尾端於平台面 y = 74 ~ 94）
      const heel = new THREE.Mesh(heelGeo, mats.darkAlu);
      heel.position.set(s * 130, bedTopY + STOCK_H / 2, 0);
      cg.add(heel);

      // 藍色陽極壓板橫條（從工件邊緣 ±73 跨至 ±131）
      const bar = new THREE.Mesh(barGeo, mats.clampBlue);
      bar.position.set(s * 102, stockTopY + 3, 0);
      cg.add(bar);

      // 壓緊星形旋鈕
      const knob = new THREE.Mesh(knobGeo, mats.stepperBlack);
      knob.position.set(s * 120, stockTopY + 9.5, 0);
      cg.add(knob);

      for (let k = 0; k < 3; k++) {
        const bump = new THREE.Mesh(gripBumpGeo, mats.stepperBlack);
        bump.rotation.y = (k * Math.PI) / 3;
        bump.position.set(s * 120, stockTopY + 9.5, 0);
        cg.add(bump);
      }

      group.add(cg);
    }

    return group;
  }

  // 4. 龍門架（gantry）：下橫樑與四顆 Y 軸軸承座、左右後掠立柱、X 軸橫樑與雙光軸
  function buildGantry() {
    const group = new THREE.Group();
    group.name = 'gantry';

    // 下方連接橫樑（x = -176 ~ +176，y = 14 ~ 34，位於工作平台支撐軌下方）
    const tieBeamGeo = new THREE.BoxGeometry(GANTRY_UPRIGHT_OUTER_X * 2, 14, 38);
    const tieBeam = new THREE.Mesh(tieBeamGeo, mats.darkAlu);
    tieBeam.position.set(0, 14, 42);
    group.add(tieBeam);

    // 四顆 Y 軸中空直線軸承座（前後各兩顆包覆 x = ±152, y = 26 光軸）
    for (const side of [-1, 1]) {
      for (const bz of [28, 56]) {
        const block = createLinearBlock(24, 26, 20, 6.2);
        block.position.set(side * Y_SHAFT_X, Y_SHAFT_Y, bz);
        group.add(block);
      }
    }

    // 中央 Y 軸黃銅導螺桿螺帽座（位於 x = 0, y = 26, z = 42）
    const yNutBlock = new THREE.Mesh(new THREE.BoxGeometry(24, 24, 18), mats.darkAlu);
    yNutBlock.position.set(0, Y_SCREW_Y, 42);
    group.add(yNutBlock);

    const yBrassFlangeGeo = new THREE.CylinderGeometry(10, 10, 4, 32);
    yBrassFlangeGeo.rotateX(Math.PI / 2);
    const yBrassFlange = new THREE.Mesh(yBrassFlangeGeo, mats.brass);
    yBrassFlange.position.set(0, Y_SCREW_Y, 31);
    group.add(yBrassFlange);

    // 左右後掠式鋁合金龍門立柱（底部對齊 Y 軸承座，上部支撐 X 軸與主軸重心）
    const uprightShape = new THREE.Shape();
    // 使用 z' = -sy 映射（rotateX(-Math.PI/2) 後深度為 X）
    // 改以平面 XY 繪製側視輪廓（x = local z，y = local y），再繞 Y 軸旋轉 -90°
    uprightShape.moveTo(18, 12);
    uprightShape.lineTo(64, 12);
    uprightShape.lineTo(64, 66);
    uprightShape.lineTo(22, 194);
    uprightShape.lineTo(20, 286);
    uprightShape.lineTo(-14, 286);
    uprightShape.lineTo(-14, 194);
    uprightShape.lineTo(18, 66);
    uprightShape.closePath();

    // 立柱中央減重視窗（中空挖孔，同時呈現加工質感）
    const cutout = new THREE.Path();
    cutout.moveTo(18, 92);
    cutout.lineTo(42, 92);
    cutout.lineTo(12, 178);
    cutout.lineTo(-4, 178);
    cutout.closePath();
    uprightShape.holes.push(cutout);

    // X 軸螺桿穿過立柱的孔：右側要讓聯軸器通過，左側外面有軸承端蓋蓋住
    const screwHole = new THREE.Path();
    screwHole.absarc(X_DRIVE_Z, X_SCREW_Y, 11.5, 0, Math.PI * 2, true);
    uprightShape.holes.push(screwHole);

    const uprightGeo = new THREE.ExtrudeGeometry(uprightShape, {
      depth: GANTRY_UPRIGHT_T,
      bevelEnabled: false
    });
    // 旋轉使 2D-X 映射到 +Z，2D-Y 保持 +Y，擠出 depth 映射到 +X
    uprightGeo.rotateY(-Math.PI / 2);
    for (const side of [-1, 1]) {
      const upright = new THREE.Mesh(uprightGeo, mats.darkAlu);
      // rotateY(-PI/2) 後擠出方向為 -X，因此右側放在 +176、左側放在 -164
      upright.position.x = side === 1 ? GANTRY_UPRIGHT_OUTER_X : -GANTRY_UPRIGHT_INNER_X;
      group.add(upright);
    }

    // X 軸後方鋁合金橋樑背板（連接左右立柱）
    const xSpan = GANTRY_UPRIGHT_INNER_X * 2; // 328 mm
    const bridgeGeo = new THREE.BoxGeometry(xSpan, 88, 4);
    const bridge = new THREE.Mesh(bridgeGeo, mats.extrusion);
    bridge.position.set(0, 240, -12); // 前面留給光軸和軸承座
    group.add(bridge);

    // 橋樑上下強化肋條
    const ribGeo = new THREE.BoxGeometry(xSpan, 10, 19); // 背面比橋樑背板凸出 1 mm
    const topRib = new THREE.Mesh(ribGeo, mats.darkAlu);
    topRib.position.set(0, 281, -5.5);
    group.add(topRib);

    const botRib = new THREE.Mesh(ribGeo, mats.darkAlu);
    botRib.position.set(0, 199, -5.5);
    group.add(botRib);

    // 雙 X 軸硬化光軸導軌（Ø12 mm，x = -164 ~ +164，z = +2）
    const xShaftGeo = new THREE.CylinderGeometry(6, 6, xSpan, 32);
    xShaftGeo.rotateZ(Math.PI / 2);
    for (const sy of [X_SHAFT_Y1, X_SHAFT_Y2]) {
      const shaft = new THREE.Mesh(xShaftGeo, mats.steelShaft);
      shaft.position.set(0, sy, X_DRIVE_Z);
      group.add(shaft);
    }

    // 左側（-X）X 軸螺桿末端軸承端蓋
    const endCapGeo = new THREE.CylinderGeometry(13.5, 13.5, 8, 32);
    endCapGeo.rotateZ(Math.PI / 2);
    const endCap = new THREE.Mesh(endCapGeo, mats.bearing);
    endCap.position.set(-GANTRY_UPRIGHT_OUTER_X - 4, X_SCREW_Y, X_DRIVE_Z);
    group.add(endCap);

    return group;
  }

  // 5. X 軸滑座（carriage）：含 X 軸承座與內部可上下移動的 Z 軸滑台與中空主軸夾環
  function buildCarriage() {
    const group = new THREE.Group();
    group.name = 'carriage';

    // X 軸背板（51 × 88 × 5 mm，z = +10 ~ +15）：比 Z 軸背板窄 1 mm，側面不搶同一個平面
    const xPlateGeo = new THREE.BoxGeometry(51, 88, 5);
    const xPlate = new THREE.Mesh(xPlateGeo, mats.darkAlu);
    xPlate.position.set(0, 240, 12.5);
    group.add(xPlate);

    // 四顆 X 軸直線軸承座（z = +2，包覆上下 X 光軸）
    for (const bx of [-16, 16]) {
      for (const by of [X_SHAFT_Y1, X_SHAFT_Y2]) {
        const block = createLinearBlock(20, 15, 18, 6.2);
        block.rotation.y = Math.PI / 2;
        block.position.set(bx, by, X_DRIVE_Z);
        group.add(block);
      }
    }

    // X 軸黃銅螺桿螺帽（z = +2，y = 240）
    const xNutGeo = new THREE.CylinderGeometry(9, 9, 14, 32);
    xNutGeo.rotateZ(Math.PI / 2);
    const xNut = new THREE.Mesh(xNutGeo, mats.brass);
    xNut.position.set(0, X_SCREW_Y, X_DRIVE_Z);
    group.add(xNut);

    // Z 軸垂直框架（頂板 y = 352~360、底板 y = 144~152、背板 y = 152~352）
    // 頂板中間開孔讓 Z 軸馬達的聯軸器穿下來
    const zTopShape = new THREE.Shape();
    zTopShape.moveTo(-26, -47); zTopShape.lineTo(26, -47); zTopShape.lineTo(26, -5); zTopShape.lineTo(-26, -5); zTopShape.closePath();
    const zTopHole = new THREE.Path();
    zTopHole.absarc(0, -Z_RAIL_Z_OFFSET, 11.5, 0, Math.PI * 2, true);
    zTopShape.holes.push(zTopHole);
    const zTopPlateGeo = new THREE.ExtrudeGeometry(zTopShape, { depth: 8, bevelEnabled: false, curveSegments: 32 });
    zTopPlateGeo.rotateX(-Math.PI / 2);
    const zTopPlate = new THREE.Mesh(zTopPlateGeo, mats.darkAlu);
    zTopPlate.position.set(0, 352, 0);
    group.add(zTopPlate);

    // 底板前緣停在 z = 25.5，主軸和夾環上下移動時從它前面通過
    const zBotPlateGeo = new THREE.BoxGeometry(52, 8, 18.5);
    const zBotPlate = new THREE.Mesh(zBotPlateGeo, mats.darkAlu);
    zBotPlate.position.set(0, 148, 16.25);
    group.add(zBotPlate);

    // 背板上緣中間缺一塊，讓聯軸器有地方轉
    const zSpineShape = new THREE.Shape();
    for (const [i, [x, y]] of [[-26, 152], [26, 152], [26, 352], [11, 352], [11, 335], [-11, 335], [-11, 352], [-26, 352]].entries()) i ? zSpineShape.lineTo(x, y) : zSpineShape.moveTo(x, y);
    zSpineShape.closePath();
    const zSpineGeo = new THREE.ExtrudeGeometry(zSpineShape, { depth: 6, bevelEnabled: false });
    const zSpine = new THREE.Mesh(zSpineGeo, mats.extrusion);
    zSpine.position.set(0, 0, 8);
    group.add(zSpine);

    // 兩支 Z 軸硬化光軸導軌（Ø10 mm，x = ±18，y = 152 ~ 352，z = +20）
    const zShaftGeo = new THREE.CylinderGeometry(5, 5, 200, 32);
    for (const side of [-1, 1]) {
      const shaft = new THREE.Mesh(zShaftGeo, mats.steelShaft);
      shaft.position.set(side * 18, 252, Z_RAIL_Z_OFFSET);
      group.add(shaft);
    }

    // Z 軸可上下移動滑塊與中空 C 型主軸夾環（由 set('pz', ...) 控制 Y 位移）
    const zSlide = new THREE.Group();
    zSlide.name = 'zSlide';

    const slidePlateGeo = new THREE.BoxGeometry(50, 44, 6);
    const slidePlate = new THREE.Mesh(slidePlateGeo, mats.darkAlu);
    slidePlate.position.set(0, 220, 29);
    zSlide.add(slidePlate);

    // Z 軸導軌滑動軸承套與 Z 軸黃銅螺帽
    for (const side of [-1, 1]) {
      const zBlock = createLinearBlock(14, 12, 16, 5.2);
      zBlock.rotation.x = Math.PI / 2;
      zBlock.position.set(side * 18, 220, Z_RAIL_Z_OFFSET);
      zSlide.add(zBlock);
    }

    const zNutGeo = new THREE.CylinderGeometry(8.5, 8.5, 14, 32);
    const zNut = new THREE.Mesh(zNutGeo, mats.brass);
    zNut.position.set(0, 220, Z_RAIL_Z_OFFSET);
    zSlide.add(zNut);

    // 真正中空的 C 型開口主軸夾環（y = 202 ~ 238，內孔半徑 26.2 mm 中心在 z = 58）
    const splitHalf = 1.6;
    const boreR = 26.2;
    const splitYOnCircle = -SPINDLE_Z_OFFSET - Math.sqrt(boreR * boreR - splitHalf * splitHalf);
    const splitAng = Math.asin(splitHalf / boreR);

    const clampShape = new THREE.Shape();
    clampShape.moveTo(splitHalf, -91);
    clampShape.lineTo(34, -91);
    clampShape.lineTo(34, -32);
    clampShape.lineTo(-34, -32);
    clampShape.lineTo(-34, -91);
    clampShape.lineTo(-splitHalf, -91);
    clampShape.lineTo(-splitHalf, splitYOnCircle);
    clampShape.absarc(
      0,
      -SPINDLE_Z_OFFSET,
      boreR,
      -Math.PI / 2 - splitAng,
      -Math.PI / 2 + splitAng,
      true
    );
    clampShape.closePath();

    const clampGeo = new THREE.ExtrudeGeometry(clampShape, {
      depth: 36,
      bevelEnabled: false,
      curveSegments: 32
    });
    clampGeo.rotateX(-Math.PI / 2);
    const clampMesh = new THREE.Mesh(clampGeo, mats.blueAlu);
    clampMesh.position.y = 202;
    zSlide.add(clampMesh);

    // 夾環前端兩顆橫向鎖緊螺絲
    const clampBoltGeo = new THREE.CylinderGeometry(2.2, 2.2, 26, 32);
    clampBoltGeo.rotateZ(Math.PI / 2);
    for (const by of [211, 229]) {
      const bolt = new THREE.Mesh(clampBoltGeo, mats.boltBlack);
      bolt.position.set(0, by, 87);
      zSlide.add(bolt);

      const head = createSocketScrew(3.8, 4);
      head.rotation.z = -Math.PI / 2;
      head.position.set(13, by, 87);
      zSlide.add(head);
    }

    group.add(zSlide);

    return { group, zSlide };
  }

  // 6. 主軸馬達（spindle）：鋁合金圓筒機身、頂部散熱風扇蓋、航空插頭與精密軸頸
  function buildSpindle() {
    const group = new THREE.Group();
    group.name = 'spindle';

    // 主軸馬達旋轉剖面（基準位置為 pz = 0 時，以利統一由 zDrop 下移）
    // pz = 0 時刀尖在 y = 136（比 pz = 0.3 高 18 mm），故本體 y 範圍為 190 ~ 300
    const bodyProfile = [
      new THREE.Vector2(0, 186), // 下端是空心的，筒夾從這裡塞進去
      new THREE.Vector2(5.6, 186),
      new THREE.Vector2(5.6, 178),
      new THREE.Vector2(7.0, 178),
      new THREE.Vector2(7.0, 184),
      new THREE.Vector2(11.5, 184),
      new THREE.Vector2(11.5, 190),
      new THREE.Vector2(25.8, 190),
      new THREE.Vector2(26.0, 192),
      new THREE.Vector2(26.0, 298),
      new THREE.Vector2(25.2, 300),
      new THREE.Vector2(0, 300)
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyProfile, 40);
    const bodyMesh = new THREE.Mesh(bodyGeo, mats.spindle);
    bodyMesh.position.z = SPINDLE_Z_OFFSET;
    group.add(bodyMesh);

    // 主軸下端螺牙軸頸（供鎖緊 ER11 夾頭螺帽）
    const threadNeckGeo = new THREE.LatheGeometry([[5.6, 168], [7.5, 168], [7.5, 180], [5.6, 180], [5.6, 168]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
    const threadNeck = new THREE.Mesh(threadNeckGeo, mats.steelShaft);
    threadNeck.position.set(0, 0, SPINDLE_Z_OFFSET);
    group.add(threadNeck);

    // 頂部黑色風扇散熱護罩
    const fanCapProfile = [
      new THREE.Vector2(0, 300),
      new THREE.Vector2(25.5, 300),
      new THREE.Vector2(25.5, 314),
      new THREE.Vector2(23.5, 318),
      new THREE.Vector2(0, 318)
    ];
    const fanCapGeo = new THREE.LatheGeometry(fanCapProfile, 40);
    const fanCap = new THREE.Mesh(fanCapGeo, mats.spindleBlack);
    fanCap.position.z = SPINDLE_Z_OFFSET;
    group.add(fanCap);

    // 頂部金屬航空電源接頭（GX16）
    const plugGeo = new THREE.CylinderGeometry(6.5, 7.5, 10, 32);
    const plug = new THREE.Mesh(plugGeo, mats.steelShaft);
    plug.position.set(11, 323, SPINDLE_Z_OFFSET);
    group.add(plug);

    return group;
  }

  // 7. 夾頭（collet）：中空 ER11-A 六角鎖緊螺帽 + 內藏黃銅開槽彈性筒夾
  function buildCollet() {
    const group = new THREE.Group();
    group.name = 'collet';

    // pz = 0 時夾頭範圍 y = 158 ~ 184 mm
    // 中空六角鎖緊螺帽外圈（y = 162 ~ 174）
    const hexShape = createHexagonShape(11.0, 7.6); // 內孔比主軸螺牙（半徑 7.5）大一點
    const hexGeo = new THREE.ExtrudeGeometry(hexShape, {
      depth: 12,
      bevelEnabled: false,
      curveSegments: 32
    });
    hexGeo.rotateX(-Math.PI / 2);
    const hexNut = new THREE.Mesh(hexGeo, mats.colletNut);
    hexNut.position.set(0, 162, SPINDLE_Z_OFFSET);
    group.add(hexNut);

    // 螺帽底緣與頂端斜角中空收邊（真正中空可看到內孔）
    const collarProfile = [
      new THREE.Vector2(3.4, 158),
      new THREE.Vector2(9.2, 158),
      new THREE.Vector2(10.0, 162),
      new THREE.Vector2(4.8, 162),
      new THREE.Vector2(4.8, 159.5),
      new THREE.Vector2(3.4, 158)
    ];
    const botCollarGeo = new THREE.LatheGeometry(collarProfile, 36);
    const botCollar = new THREE.Mesh(botCollarGeo, mats.colletNut);
    botCollar.position.z = SPINDLE_Z_OFFSET;
    group.add(botCollar);

    const topCollarProfile = [
      new THREE.Vector2(7.6, 174),
      new THREE.Vector2(10.2, 174),
      new THREE.Vector2(8.8, 179),
      new THREE.Vector2(7.6, 179),
      new THREE.Vector2(7.6, 174)
    ];
    const topCollarGeo = new THREE.LatheGeometry(topCollarProfile, 36);
    const topCollar = new THREE.Mesh(topCollarGeo, mats.colletNut);
    topCollar.position.z = SPINDLE_Z_OFFSET;
    group.add(topCollar);

    // 內部黃銅 ER11 雙錐面中空彈性筒夾（從螺帽頂端略微露出，拆開後可見錐面）
    const colletProfile = [
      new THREE.Vector2(3.08, 160),
      new THREE.Vector2(4.4, 160),
      new THREE.Vector2(5.5, 172),
      new THREE.Vector2(5.5, 175),
      new THREE.Vector2(4.0, 184),
      new THREE.Vector2(3.08, 184),
      new THREE.Vector2(3.08, 160)
    ];
    const colletGeo = new THREE.LatheGeometry(colletProfile, 36);
    const colletMesh = new THREE.Mesh(colletGeo, mats.colletBrass);
    colletMesh.position.z = SPINDLE_Z_OFFSET;
    group.add(colletMesh);

    return group;
  }

  // 8. 端銑刀（cutter）：Ø6 mm 刀柄 + 兩刃螺旋切削刃（pz = 0 時刀尖位於 y = 136 mm）
  function buildCutter() {
    const group = new THREE.Group();
    group.name = 'cutter';

    const tipY = CUTTER_TIP_TOP_Y; // 136 mm（pz = 0）
    const fluteH = 18;
    const shankH = 22;

    // 上段光滑圓柱刀柄（y = 154 ~ 176）
    const shankGeo = new THREE.CylinderGeometry(3.0, 3.0, shankH, 32);
    const shank = new THREE.Mesh(shankGeo, mats.carbide);
    shank.position.set(0, tipY + fluteH + shankH / 2, SPINDLE_Z_OFFSET);
    group.add(shank);

    // 過渡倒角環
    const neckGeo = new THREE.CylinderGeometry(3.0, 2.0, 1.5, 32);
    const neck = new THREE.Mesh(neckGeo, mats.carbide);
    neck.position.set(0, tipY + fluteH - 0.5, SPINDLE_Z_OFFSET);
    group.add(neck);

    // 刃部核心軸（y = 136 ~ 154）
    const coreGeo = new THREE.CylinderGeometry(1.85, 1.85, fluteH, 32);
    const core = new THREE.Mesh(coreGeo, mats.carbide);
    core.position.set(0, tipY + fluteH / 2, SPINDLE_Z_OFFSET);
    group.add(core);

    // 兩條對稱 180° 的螺旋切削刃（TubeGeometry）
    const turns = 1.5;
    const steps = 32;
    const helixR = 2.32;
    for (const phase of [0, Math.PI]) {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = phase + t * turns * Math.PI * 2;
        const px = Math.cos(angle) * helixR;
        const pz = SPINDLE_Z_OFFSET + Math.sin(angle) * helixR;
        const py = tipY + 0.5 + t * (fluteH - 1.0);
        pts.push(new THREE.Vector3(px, py, pz));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const fluteGeo = new THREE.TubeGeometry(curve, 32, 0.72, 10, false);
      const flute = new THREE.Mesh(fluteGeo, mats.carbide);
      group.add(flute);
    }

    // 底端兩片平底端切削刃
    const endLipGeo = new THREE.BoxGeometry(5.6, 0.8, 0.9);
    const endLip = new THREE.Mesh(endLipGeo, mats.carbide);
    endLip.position.set(0, tipY + 0.4, SPINDLE_Z_OFFSET);
    group.add(endLip);

    return group;
  }

  // 輔助建立單支梯形螺紋導螺桿（中心光軸 + 螺旋螺紋管）
  function createLeadscrewMesh(length, axis) {
    const g = new THREE.Group();
    const coreGeo = new THREE.CylinderGeometry(3.2, 3.2, length, 32);
    if (axis === 'x') coreGeo.rotateZ(Math.PI / 2);
    else if (axis === 'z') coreGeo.rotateX(Math.PI / 2);
    const core = new THREE.Mesh(coreGeo, mats.leadscrew);
    g.add(core);

    const threadLen = length - 24;
    const pitch = 10;
    const turns = threadLen / pitch;
    const segs = Math.max(48, Math.round(turns * 8));
    const threadR = 3.75;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = t * turns * Math.PI * 2;
      const d = -threadLen / 2 + t * threadLen;
      const u = Math.cos(a) * threadR;
      const v = Math.sin(a) * threadR;
      if (axis === 'x') pts.push(new THREE.Vector3(d, u, v));
      else if (axis === 'y') pts.push(new THREE.Vector3(u, d, v));
      else pts.push(new THREE.Vector3(u, v, d));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const threadGeo = new THREE.TubeGeometry(curve, segs, 0.55, 4, false);
    const thread = new THREE.Mesh(threadGeo, mats.leadscrew);
    g.add(thread);

    return g;
  }

  // 9. 導螺桿（screws）：X、Y、Z 三軸梯形螺桿
  function buildScrews() {
    const group = new THREE.Group();
    group.name = 'screws';

    // Y 軸導螺桿（固定於底座內，沿 Z 延伸 -196 ~ +224）
    const yScrew = createLeadscrewMesh(420, 'z');
    yScrew.position.set(0, Y_SCREW_Y, 14);
    group.add(yScrew);

    // X 軸導螺桿（沿 X 跨越龍門架，隨龍門架前後移動）
    const xScrew = createLeadscrewMesh(344, 'x');
    xScrew.position.set(0, X_SCREW_Y, X_DRIVE_Z);
    xScrew.name = 'xScrew';
    group.add(xScrew);

    // Z 軸導螺桿（沿 Y 垂直裝於滑座內，隨 X/Y 軸移動）
    const zScrew = createLeadscrewMesh(202, 'y');
    zScrew.position.set(0, 253, Z_RAIL_Z_OFFSET);
    zScrew.name = 'zScrew';
    group.add(zScrew);

    return { group, xScrew, zScrew };
  }

  // 輔助建立 NEMA 17 步進馬達 + 梅花彈性聯軸器（本地原點為安裝端面，主體朝 -Z 延伸）
  function createNema17Motor(bodyLen) {
    const g = new THREE.Group();
    const w = 42;
    const chamfer = 4;
    const capH = 6;
    const coreH = bodyLen - capH * 2;
    const sqShape = createChamferRectShape(w, w, chamfer);

    // 前端鋁端蓋
    const frontCapGeo = new THREE.ExtrudeGeometry(sqShape, {
      depth: capH,
      bevelEnabled: false
    });
    const frontCap = new THREE.Mesh(frontCapGeo, mats.stepperCap);
    frontCap.position.z = -capH;
    g.add(frontCap);

    // 中段黑色矽鋼片定子
    const coreGeo = new THREE.ExtrudeGeometry(createChamferRectShape(w - 0.6, w - 0.6, chamfer), {
      depth: coreH,
      bevelEnabled: false
    });
    const core = new THREE.Mesh(coreGeo, mats.stepperBlack);
    core.position.z = -capH - coreH;
    g.add(core);

    // 後端鋁端蓋
    const rearCap = new THREE.Mesh(frontCapGeo, mats.stepperCap);
    rearCap.position.z = -bodyLen;
    g.add(rearCap);

    // 4 Pin 白色訊號接頭座
    const socketGeo = new THREE.BoxGeometry(12, 6, 8);
    const socket = new THREE.Mesh(socketGeo, mats.connector);
    socket.position.set(0, w / 2 - 2, -bodyLen + 10);
    g.add(socket);

    // 四顆端蓋角落固定螺絲
    for (const sx of [-15.5, 15.5]) {
      for (const sy of [-15.5, 15.5]) {
        const bolt = createSocketScrew(1.8, 2);
        bolt.rotation.x = -Math.PI / 2;
        bolt.position.set(sx, sy, -bodyLen);
        g.add(bolt);
      }
    }

    // 軸向延伸出安裝面的圓形定位凸台與聯軸器（朝 +Z 方向）
    const bossGeo = new THREE.CylinderGeometry(11, 11, 2, 32);
    bossGeo.rotateX(Math.PI / 2);
    const boss = new THREE.Mesh(bossGeo, mats.stepperCap);
    boss.position.z = 1;
    g.add(boss);

    const couplerHalvesGeo = new THREE.CylinderGeometry(9.5, 9.5, 8, 32);
    couplerHalvesGeo.rotateX(Math.PI / 2);
    const c1 = new THREE.Mesh(couplerHalvesGeo, mats.coupler);
    c1.position.z = 7;
    g.add(c1);

    const spiderGeo = new THREE.CylinderGeometry(9.2, 9.2, 4, 32);
    spiderGeo.rotateX(Math.PI / 2);
    const spider = new THREE.Mesh(spiderGeo, mats.spiderRed);
    spider.position.z = 13;
    g.add(spider);

    const c2 = new THREE.Mesh(couplerHalvesGeo, mats.coupler);
    c2.position.z = 19;
    g.add(c2);

    return g;
  }

  // 10. 步進馬達（steppers）：X、Y、Z 三顆 NEMA 17 步進馬達與聯軸器
  function buildSteppers() {
    const group = new THREE.Group();
    group.name = 'steppers';

    // Y 軸步進馬達（裝於後端板外側 z = -240 ~ -208，軸朝 +Z）
    const yStepper = createNema17Motor(REAR_STEPPER_LEN);
    yStepper.position.set(0, Y_SCREW_Y, REAR_WALL_Z0);
    yStepper.name = 'yStepper';
    group.add(yStepper);

    // X 軸步進馬達（裝於右側龍門立柱外側 x = +176 ~ +210，軸朝 -X）
    const xStepper = createNema17Motor(34);
    xStepper.rotation.y = -Math.PI / 2;
    xStepper.position.set(GANTRY_UPRIGHT_OUTER_X, X_SCREW_Y, X_DRIVE_Z);
    xStepper.name = 'xStepper';
    group.add(xStepper);

    // Z 軸步進馬達（立於滑座頂板上方 y = 360 ~ 400，軸朝 -Y）
    const zStepper = createNema17Motor(40);
    zStepper.rotation.x = Math.PI / 2;
    zStepper.position.set(0, 360, Z_RAIL_Z_OFFSET);
    zStepper.name = 'zStepper';
    group.add(zStepper);

    return { group, xStepper, zStepper };
  }

  const base = buildBase();
  const bed = buildBed();
  const stock = buildStock();
  const gantry = buildGantry();
  const { group: carriage, zSlide } = buildCarriage();
  const spindle = buildSpindle();
  const collet = buildCollet();
  const cutter = buildCutter();
  const { group: screws, xScrew, zScrew } = buildScrews();
  const { group: steppers, xStepper, zStepper } = buildSteppers();

  root.add(base, bed, stock, gantry, carriage, spindle, collet, cutter, screws, steppers);

  const parts = {
    base,
    bed,
    stock,
    gantry,
    carriage,
    spindle,
    collet,
    cutter,
    screws,
    steppers
  };

  // 記錄所有材質原始自發光狀態，供 highlight() 安全還原
  const originalEmissive = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of matList) {
      if (mat.emissive && !originalEmissive.has(mat)) {
        originalEmissive.set(mat, {
          hex: mat.emissive.getHex(),
          intensity: mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 1
        });
      }
    }
  });

  const state = {
    px: meta.controls[0].value,
    py: meta.controls[1].value,
    pz: meta.controls[2].value
  };

  // 依三軸控制值同步更新所有相關直接子物件與內部螺桿、馬達位置
  function updateKinematics() {
    const xPos = (state.px - 0.5) * X_TRAVEL;
    const cutterZ = (0.5 - state.py) * Y_TRAVEL;
    const gantryZ = cutterZ - SPINDLE_Z_OFFSET;
    const zDrop = state.pz * Z_TRAVEL;

    gantry.position.z = gantryZ;

    carriage.position.set(xPos, 0, gantryZ);
    zSlide.position.y = -zDrop;

    spindle.position.set(xPos, -zDrop, gantryZ);
    collet.position.set(xPos, -zDrop, gantryZ);
    cutter.position.set(xPos, -zDrop, gantryZ);

    xScrew.position.z = gantryZ + X_DRIVE_Z;
    zScrew.position.set(xPos, 253, gantryZ + Z_RAIL_Z_OFFSET);

    xStepper.position.z = gantryZ + X_DRIVE_Z;
    zStepper.position.set(xPos, 360, gantryZ + Z_RAIL_Z_OFFSET);
  }

  function set(key, value) {
    if (key !== 'px' && key !== 'py' && key !== 'pz') return;
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    state[key] = Math.min(1, Math.max(0, num));
    updateKinematics();
  }

  function highlight(key) {
    for (const [mat, orig] of originalEmissive.entries()) {
      mat.emissive.setHex(orig.hex);
      mat.emissiveIntensity = orig.intensity;
    }
    if (key == null || !parts[key]) return;

    // 由於共用材質，高亮時為目標零件複製獨立材質或直接加亮；此處為安全起見建立暫存對應或直接調整
    // 為確保僅加亮目標零件而不影響其他共用同材質的零件，先為每個零件複製獨立材質
    parts[key].traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of matList) {
        if (mat.emissive) {
          mat.emissive.setHex(COLORS.highlightEmissive);
          mat.emissiveIntensity = 0.65;
        }
      }
    });
  }

  // 為每個零件的 Mesh 建立各自獨立材質實例，避免 highlight() 連帶點亮其他零件
  for (const partKey of Object.keys(parts)) {
    const partCache = new Map();
    parts[partKey].traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (!partCache.has(obj.material)) {
        const cloned = obj.material.clone();
        partCache.set(obj.material, cloned);
        if (cloned.emissive) {
          originalEmissive.set(cloned, {
            hex: cloned.emissive.getHex(),
            intensity: cloned.emissiveIntensity !== undefined ? cloned.emissiveIntensity : 1
          });
        }
      }
      obj.material = partCache.get(obj.material);
    });
  }
  // 清除未被掛載的基礎材質範本並從 originalEmissive 移除
  for (const baseMat of Object.values(mats)) {
    originalEmissive.delete(baseMat);
    baseMat.dispose();
  }

  function dispose() {
    const geometries = new Set();
    const materials = new Set();
    root.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) materials.add(m);
        } else {
          materials.add(obj.material);
        }
      }
    });
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
    originalEmissive.clear();
  }

  // 套用預設控制參數
  set('px', meta.controls[0].value);
  set('py', meta.controls[1].value);
  set('pz', meta.controls[2].value);

  return {
    root,
    parts,
    set,
    highlight,
    dispose
  };
}
