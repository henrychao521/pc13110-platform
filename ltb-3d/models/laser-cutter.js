// 桌上型 CO2 雷射切割機 3D 教學模型（單位：mm，Y 朝上，正面朝 +Z，底面在 y = 0）

const COLORS = {
  chassisCream: 0xe6e8ec,
  chassisDark: 0x2b3038,
  chassisAccent: 0x3b6e8c,
  rubberBlack: 0x1b1e23,
  metalSteel: 0x8b939e,
  railSilver: 0xcbd2da,
  brassGold: 0xcfa44a,
  lidFrame: 0x22272e,
  lidAcrylic: 0xc86416,
  bedFrame: 0x9aa2ad,
  bedSlat: 0x353b44,
  workpieceWood: 0xcfa978,
  glassClear: 0xcce8f4,
  plasmaCore: 0xff77aa,
  tubeCap: 0x30353d,
  mirrorMount: 0x1f242b,
  mirrorSurface: 0xf4d58d,
  gantryBeam: 0x5c6470,
  headBody: 0x242930,
  headRed: 0xb83232,
  lensAmber: 0xe8a838,
  beamRed: 0xff1e1e,
  beamGlow: 0xff5555,
  panelFace: 0x232830,
  lcdScreen: 0x154d5e,
  lcdText: 0x6ce5ff,
  buttonGray: 0x68707a,
  buttonGreen: 0x2e9e5b,
  estopRed: 0xd92626,
  estopCollar: 0xe6b800,
  psuBlue: 0x2d5373,
  highlightEmissive: 0x3877b8
};

// 機身整體外框常數（900 × 380 × 700 mm）
const BODY_W = 900;
const BODY_H = 290;
const BODY_D = 700;
const HALF_W = BODY_W / 2; // 450
const HALF_D = BODY_D / 2; // 350

const FOOT_H = 16;
const BASE_T = 10;
const WALL_T = 20;
const REAR_WALL_T = 16;
const FRONT_WALL_T = 18;
const DIVIDER_T = 14;

const SLOPE_Z0 = 220; // 上緣斜坡起點 Z
const SLOPE_Y0 = 290; // 上緣斜坡起點 Y
const SLOPE_Y1 = 165; // 正面斜坡終點 Y

const DECK_T = 12;             // 後方與右側上蓋板的厚度
const DECK_Y = BODY_H - DECK_T; // 278：後牆與隔牆做到這個高度，蓋板平放在上面

const BAY_DIV_X = 290;  // 加工區與右側電控區隔牆中心 X
const REAR_DIV_Z = -187; // 後方雷射管室與加工區隔牆中心 Z

// 加工區與移動行程常數（加工區約 600 × 400 mm）
const WORK_CX = -70;
const WORK_CZ = 76;
const BED_W = 600;
const BED_D = 400;
const BED_FRAME_MARGIN = 18;
const BED_H = 24;
const BED_TOP_Y = 128;
const BED_BOT_Y = BED_TOP_Y - BED_H; // 104

// 光路與移動極限座標
const BEAM_Y = 238;
const LENS_Y = 174; // 聚焦鏡片中心高度，光束過了這裡才開始收細
const BEAM_PASS_R = 4; // 光束（半徑 1.6）垂直穿過的中孔半徑，四周各留 2.4 mm
const TUBE_Z = -262;
const TUBE_OUT_X = -350;
const TUBE_END_X = 270;
const BEAM_X_LEFT = -388; // 第 1 與第 2 反射鏡中心 X

const HEAD_X_MIN = WORK_CX - 280; // -350
const HEAD_X_MAX = WORK_CX + 280; // +210
const HEAD_Z_MIN = WORK_CZ - 190; // -114
const HEAD_Z_MAX = WORK_CZ + 190; // +266

const EXHAUST_X = -120;
const EXHAUST_Y = 140;
const EXHAUST_R = 46;

export const meta = {
  id: 'laser-cutter',
  name: '桌上型 CO2 雷射切割機',
  version: 2,
  units: 'mm',
  size: { x: 900, y: 380, z: 700 },
  sizeTolerance: 0.02,
  sizeSource: '桌上型 CO2 雷射切割機常見規格（加工區約 600 × 400 mm）；外形為估計',
  sizeIgnores: ['exhaust', 'beam'],
  controls: [
    { key: 'px', label: '雷射頭左右', min: 0, max: 1, step: 0.01, value: 0.5, unit: '' },
    { key: 'pz', label: '橫梁前後', min: 0, max: 1, step: 0.01, value: 0.5, unit: '' }
  ],
  parts: [
    {
      key: 'body',
      label: '機身',
      desc: '中空金屬外殼與底座，支撐內部機構並隔絕雷射與煙塵。',
      ex: [0, 0, 0], pin: [269.7, 181.2, 315.9]
    },
    {
      key: 'lid',
      label: '防護蓋',
      desc: '上掀式橘棕色透明安全蓋，可觀察加工並阻隔散射雷射光。',
      ex: [0, 840, 0]         // 抬得比反射鏡和光路高很多，不然它們看起來像裝在防護蓋裡
    },
    {
      key: 'bed',
      label: '蜂巢平台',
      desc: '約 600 × 400 mm 格子狀切割台面，支撐板材並幫助排煙。',
      ex: [0, 210, 0]
    },
    {
      key: 'tube',
      label: '雷射管',
      desc: '機身後方的玻璃放電管，內部充氣通電後產生高能量雷射光。',
      ex: [0, 330, -180]
    },
    {
      key: 'mirrors',
      label: '反射鏡',
      desc: '三片 45 度反光鏡，將雷射管發出的光束依序轉向雷射頭。',
      ex: [0, 500, 0], pin: [-383.3, 223.3, -248]         // 和光路抬一樣高，光束才對得到鏡面
    },
    {
      key: 'gantry',
      label: '橫梁',
      desc: '可沿機身前後移動的金屬軌道梁，帶動雷射頭完成 Y 軸定位。',
      ex: [0, 260, 0]
    },
    {
      key: 'head',
      label: '雷射頭',
      desc: '沿橫梁左右滑動，內有聚焦鏡將光束聚成細點並從噴嘴吹氣。',
      ex: [0, 380, 0]
    },
    {
      key: 'beam',
      label: '雷射光路',
      desc: '顯示雷射從管口經三片反射鏡，最後垂直聚焦到板材的路徑。',
      ex: [0, 500, 0]
    },
    {
      key: 'panel',
      label: '控制面板',
      desc: '含螢幕、方向鍵與紅色緊急停止鈕，用來操作機器與急停斷電。',
      ex: [0, 191, 184]      // 沿著斜面的法線方向取下，不會碰到機身
    },
    {
      key: 'exhaust',
      label: '排煙口',
      desc: '位於機身後方，連接抽風管把切割時產生的煙霧與氣味排出。',
      ex: [0, 0, -240], pin: [38.9, 45, 0]
    },
    {
      key: 'tubecover',
      label: '雷射管蓋板',
      desc: '蓋住後方的雷射管，擋住漏光，也避免手碰到高壓接頭，維修時才打開。',
      ex: [0, 460, -400],
      pin: [250, 290, -300]  // 圖號指右端：中間那一段拆到一半時會被防護蓋擋住
    }
  ]
};

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'laser-cutter';

  function createRoundedRectShape(width, height, radius) {
    const shape = new THREE.Shape();
    const x0 = -width / 2;
    const y0 = -height / 2;
    const r = Math.min(radius, width / 2, height / 2);
    shape.moveTo(x0 + r, y0);
    shape.lineTo(x0 + width - r, y0);
    shape.quadraticCurveTo(x0 + width, y0, x0 + width, y0 + r);
    shape.lineTo(x0 + width, y0 + height - r);
    shape.quadraticCurveTo(x0 + width, y0 + height, x0 + width - r, y0 + height);
    shape.lineTo(x0 + r, y0 + height);
    shape.quadraticCurveTo(x0, y0 + height, x0, y0 + height - r);
    shape.lineTo(x0, y0 + r);
    shape.quadraticCurveTo(x0, y0, x0 + r, y0);
    return shape;
  }

  // 建立 2D 側視輪廓並沿 X 軸擠出（旋轉後 +X2D 對應 +Z，+Y2D 對應 +Y，擠出厚度往 -X 延伸）
  function createSideProfileGeo(points, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], points[i][1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 32
    });
    geo.rotateY(-Math.PI / 2);
    return geo;
  }

  // 1. 機身（body）：中空外殼、減震腳座、內部隔板、Y 軸滑軌與電源模組
  function buildBody() {
    const group = new THREE.Group();
    group.name = 'body';

    const shellMat = new THREE.MeshStandardMaterial({
      color: COLORS.chassisCream,
      metalness: 0.65,
      roughness: 0.36
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: COLORS.chassisDark,
      metalness: 0.72,
      roughness: 0.34
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: COLORS.chassisAccent,
      metalness: 0.68,
      roughness: 0.32
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSilver,
      metalness: 0.88,
      roughness: 0.25
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: COLORS.rubberBlack,
      metalness: 0,
      roughness: 0.82
    });
    const psuMat = new THREE.MeshStandardMaterial({
      color: COLORS.psuBlue,
      metalness: 0.7,
      roughness: 0.38
    });

    // 四角橡膠減震腳座（底面貼齊 y = 0）
    const footGeo = new THREE.CylinderGeometry(24, 28, FOOT_H, 36);
    const washerGeo = new THREE.CylinderGeometry(16, 16, 2, 32);
    const footCoords = [
      [-HALF_W + 44, -HALF_D + 44],
      [HALF_W - 44, -HALF_D + 44],
      [-HALF_W + 44, HALF_D - 44],
      [HALF_W - 44, HALF_D - 44]
    ];
    for (const [fx, fz] of footCoords) {
      const foot = new THREE.Mesh(footGeo, rubberMat);
      foot.position.set(fx, FOOT_H / 2, fz);
      group.add(foot);

      const washer = new THREE.Mesh(washerGeo, railMat);
      washer.position.set(fx, 1.5, fz);
      group.add(washer);
    }

    // 底部底板與深色下圍裙邊框
    const baseGeo = new THREE.BoxGeometry(BODY_W, BASE_T, BODY_D);
    const baseMesh = new THREE.Mesh(baseGeo, darkMetalMat);
    baseMesh.position.set(0, FOOT_H + BASE_T / 2, 0);
    group.add(baseMesh);

    // 左右外側壁板（含前緣斜切造型）
    const sideWallPts = [
      [-HALF_D, FOOT_H + BASE_T],
      [HALF_D, FOOT_H + BASE_T],
      [HALF_D, SLOPE_Y1],
      [SLOPE_Z0, SLOPE_Y0],
      [-HALF_D, SLOPE_Y0]
    ];
    const sideWallGeo = createSideProfileGeo(sideWallPts, WALL_T);

    const leftWall = new THREE.Mesh(sideWallGeo, shellMat);
    leftWall.position.set(-HALF_W + WALL_T, 0, 0);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, shellMat);
    rightWall.position.set(HALF_W, 0, 0);
    group.add(rightWall);

    // 左側散熱百葉裝飾條
    const louverGeo = new THREE.BoxGeometry(3, 5, 92);
    for (let i = 0; i < 6; i++) {
      const louver = new THREE.Mesh(louverGeo, darkMetalMat);
      louver.position.set(-HALF_W + 0.5, 105 + i * 16, -40); // 比側板凸出 1 mm，兩面不重疊
      group.add(louver);
    }

    // 右側電源插座與開關模組裝飾
    const powerPlateGeo = new THREE.BoxGeometry(4, 48, 76);
    const powerPlate = new THREE.Mesh(powerPlateGeo, darkMetalMat);
    powerPlate.position.set(HALF_W - 1, 105, -240);
    group.add(powerPlate);

    // 後方外牆（挖出排煙口圓孔，讓排煙口拆開後看得到中空通道）
    const rearWallShape = createRoundedRectShape(BODY_W - WALL_T * 2, DECK_Y - FOOT_H - BASE_T, 1);
    const rearHole = new THREE.Path();
    const rearCenterY = (FOOT_H + BASE_T + DECK_Y) / 2; // 152
    rearHole.absarc(EXHAUST_X, EXHAUST_Y - rearCenterY, EXHAUST_R, 0, Math.PI * 2, true);
    rearWallShape.holes.push(rearHole);

    const rearWallGeo = new THREE.ExtrudeGeometry(rearWallShape, {
      depth: REAR_WALL_T,
      bevelEnabled: false,
      curveSegments: 36
    });
    const rearWall = new THREE.Mesh(rearWallGeo, darkMetalMat);
    rearWall.position.set(0, rearCenterY, -HALF_D);
    group.add(rearWall);

    // 正面下方擋板與藍色識別飾條
    const frontH = SLOPE_Y1 - (FOOT_H + BASE_T); // 139
    const frontWallGeo = new THREE.BoxGeometry(BODY_W - WALL_T * 2, frontH, FRONT_WALL_T);
    const frontWall = new THREE.Mesh(frontWallGeo, shellMat);
    frontWall.position.set(0, FOOT_H + BASE_T + frontH / 2, HALF_D - FRONT_WALL_T / 2);
    group.add(frontWall);

    const trimGeo = new THREE.BoxGeometry(BODY_W - WALL_T * 2, 18, 3);
    const frontTrim = new THREE.Mesh(trimGeo, accentMat);
    frontTrim.position.set(0, FOOT_H + BASE_T + 14, HALF_D - 0.5); // 飾條貼在板面外，凸出 1 mm；切齊的話兩個面會互相閃爍
    group.add(frontTrim);

    // 加工區與右側電控室的內部隔牆
    const innerDividerPts = [
      [REAR_DIV_Z + DIVIDER_T / 2, FOOT_H + BASE_T],
      [HALF_D - FRONT_WALL_T, FOOT_H + BASE_T],
      [HALF_D - FRONT_WALL_T, SLOPE_Y1 + 10],
      [SLOPE_Z0, SLOPE_Y0 - 6],
      [REAR_DIV_Z + DIVIDER_T / 2, SLOPE_Y0 - 6]
    ];
    const innerDivGeo = createSideProfileGeo(innerDividerPts, DIVIDER_T);
    const innerDiv = new THREE.Mesh(innerDivGeo, darkMetalMat);
    innerDiv.position.set(BAY_DIV_X + DIVIDER_T / 2, 0, 0);
    group.add(innerDiv);

    // 右側電控區上方蓋板（控制面板後方）
    const rightDeckW = HALF_W - WALL_T - (BAY_DIV_X + DIVIDER_T / 2);
    const rightDeckD = SLOPE_Z0 + HALF_D;
    const rightDeckGeo = new THREE.BoxGeometry(rightDeckW, DECK_T, rightDeckD);
    const rightDeck = new THREE.Mesh(rightDeckGeo, shellMat);
    rightDeck.position.set(
      BAY_DIV_X + DIVIDER_T / 2 + rightDeckW / 2,
      DECK_Y + DECK_T / 2,
      (SLOPE_Z0 - HALF_D) / 2
    );
    group.add(rightDeck);

    // 後方雷射管室隔牆（左側挖出第 1 反射鏡光束穿過孔）
    const tubeDivW = BAY_DIV_X - DIVIDER_T / 2 - (-HALF_W + WALL_T); // 713
    const tubeDivCX = (-HALF_W + WALL_T + BAY_DIV_X - DIVIDER_T / 2) / 2; // -73.5
    const tubeDivH = DECK_Y - (FOOT_H + BASE_T); // 252
    const tubeDivCY = (FOOT_H + BASE_T + DECK_Y) / 2; // 152
    const tubeDivShape = createRoundedRectShape(tubeDivW, tubeDivH, 1);
    const beamPassHole = new THREE.Path();
    beamPassHole.absarc(BEAM_X_LEFT - tubeDivCX, BEAM_Y - tubeDivCY, 15, 0, Math.PI * 2, true);
    tubeDivShape.holes.push(beamPassHole);

    const tubeDivGeo = new THREE.ExtrudeGeometry(tubeDivShape, {
      depth: DIVIDER_T,
      bevelEnabled: false,
      curveSegments: 32
    });
    const tubeDiv = new THREE.Mesh(tubeDivGeo, darkMetalMat);
    tubeDiv.position.set(tubeDivCX, tubeDivCY, REAR_DIV_Z - DIVIDER_T / 2);
    group.add(tubeDiv);

    // 雷射管室內部兩座管座支撐柱 + 第 1 反射鏡立柱
    const tubeStandGeo = new THREE.BoxGeometry(24, 184, 34);
    for (const sx of [-240, 120]) {
      const stand = new THREE.Mesh(tubeStandGeo, darkMetalMat);
      stand.position.set(sx, FOOT_H + BASE_T + 92, TUBE_Z);
      group.add(stand);
    }

    const m1PillarGeo = new THREE.BoxGeometry(36, 196, 36);
    const m1Pillar = new THREE.Mesh(m1PillarGeo, darkMetalMat);
    m1Pillar.position.set(BEAM_X_LEFT, FOOT_H + BASE_T + 98, TUBE_Z);
    group.add(m1Pillar);

    // 右側電控室內部高壓雷射電源供應器與步進馬達驅動器
    const hvPsuGeo = new THREE.BoxGeometry(92, 74, 185);
    const hvPsu = new THREE.Mesh(hvPsuGeo, psuMat);
    hvPsu.position.set(362, FOOT_H + BASE_T + 37, -20);
    group.add(hvPsu);

    const driverGeo = new THREE.BoxGeometry(74, 58, 96);
    const driver = new THREE.Mesh(driverGeo, darkMetalMat);
    driver.position.set(362, FOOT_H + BASE_T + 29, 145);
    group.add(driver);

    // 加工區蜂巢平台四支支撐柱
    const bedSupportGeo = new THREE.BoxGeometry(28, BED_BOT_Y - (FOOT_H + BASE_T), 28);
    const supportCoords = [
      [WORK_CX - 280, WORK_CZ - 180],
      [WORK_CX + 280, WORK_CZ - 180],
      [WORK_CX - 280, WORK_CZ + 180],
      [WORK_CX + 280, WORK_CZ + 180]
    ];
    for (const [bx, bz] of supportCoords) {
      const sup = new THREE.Mesh(bedSupportGeo, darkMetalMat);
      sup.position.set(bx, (FOOT_H + BASE_T + BED_BOT_Y) / 2, bz);
      group.add(sup);
    }

    // 加工區左右 Y 軸線性滑軌與傳動皮帶（固定在機身內側壁）
    const railLen = 470;
    const railCenterZ = WORK_CZ;
    const yRailGeo = new THREE.BoxGeometry(14, 14, railLen - 4); // 兩端各短 2 mm，端面不和底座切齊
    const yBaseGeo = new THREE.BoxGeometry(22, 16, railLen);
    for (const rx of [-414, 268]) {
      const rBase = new THREE.Mesh(yBaseGeo, darkMetalMat);
      rBase.position.set(rx, 178, railCenterZ);
      group.add(rBase);

      const rail = new THREE.Mesh(yRailGeo, railMat);
      rail.position.set(rx, 192, railCenterZ);
      group.add(rail);
    }

    // Y 軸步進馬達裝在隔牆的電控室那一側（不占加工區，平台才拿得出來），出力軸穿過隔牆接到同步輪
    const yMotorGeo = new THREE.BoxGeometry(42, 42, 42);
    const yMotor = new THREE.Mesh(yMotorGeo, darkMetalMat);
    yMotor.position.set(BAY_DIV_X + DIVIDER_T / 2 + 21, 182, -152);
    group.add(yMotor);
    const yShaftGeo = new THREE.CylinderGeometry(3, 3, 34, 24);
    yShaftGeo.rotateZ(Math.PI / 2);
    const yShaft = new THREE.Mesh(yShaftGeo, railMat);
    yShaft.position.set(284, 182, -152);
    group.add(yShaft);

    const pulleyGeo = new THREE.CylinderGeometry(12, 12, 10, 32);
    pulleyGeo.rotateZ(Math.PI / 2);
    for (const pz of [-152, 304]) {
      for (const px of [-414, 268]) {
        const pulley = new THREE.Mesh(pulleyGeo, railMat);
        pulley.position.set(px, 182, pz);
        group.add(pulley);
      }
    }

    const yBeltGeo = new THREE.BoxGeometry(4, 6, railLen - 16);
    for (const bx of [-414, 268]) {
      const belt = new THREE.Mesh(yBeltGeo, rubberMat);
      belt.position.set(bx, 182, railCenterZ);
      group.add(belt);
    }

    return group;
  }

  // 11. 雷射管蓋板（tubecover）：平放在後牆與隔牆上緣，拿開才碰得到雷射管
  function buildTubeCover() {
    const group = new THREE.Group();
    group.name = 'tubecover';
    const mat = new THREE.MeshStandardMaterial({ color: COLORS.chassisCream, metalness: 0.65, roughness: 0.36 });
    const x0 = -HALF_W + WALL_T, x1 = BAY_DIV_X + DIVIDER_T / 2, z1 = REAR_DIV_Z + DIVIDER_T / 2;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, DECK_T, z1 + HALF_D), mat);
    plate.position.set((x0 + x1) / 2, DECK_Y + DECK_T / 2, (z1 - HALF_D) / 2);
    group.add(plate);
    return group;
  }

  // 2. 防護蓋（lid）：中空金屬邊框、後方絞鏈、前握把與透明橘棕色安全視窗
  function buildLid() {
    const group = new THREE.Group();
    group.name = 'lid';

    const frameMat = new THREE.MeshStandardMaterial({
      color: COLORS.lidFrame,
      metalness: 0.75,
      roughness: 0.32
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSilver,
      metalness: 0.88,
      roughness: 0.25
    });
    const acrylicMat = new THREE.MeshStandardMaterial({
      color: COLORS.lidAcrylic,
      metalness: 0,
      roughness: 0.14,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const lidLeftX = -HALF_W + WALL_T;         // -430
    const lidRightX = BAY_DIV_X - DIVIDER_T / 2; // 283
    const lidW = lidRightX - lidLeftX;         // 713
    const lidCX = (lidLeftX + lidRightX) / 2;  // -73.5

    const zBack = REAR_DIV_Z + DIVIDER_T / 2;  // -180
    const zBackTop = -168;
    const zSlopeStart = 230;
    const zFront = 342;
    const yBottom = 290;
    const yTop = 380;
    const yFrontLip = 165;
    const frameThick = 12;

    // 左右金屬框架側翼（中央挖空鑲入透明橘棕色壓克力側窗）
    const sideOuterPts = [
      [zBack, yBottom],
      [zBackTop, yTop],
      [zSlopeStart, yTop],
      [zFront, yFrontLip + 14],
      [zFront, yFrontLip],
      [zFront - 16, yFrontLip],
      [SLOPE_Z0, yBottom]
    ];
    const sideShape = new THREE.Shape();
    sideShape.moveTo(sideOuterPts[0][0], sideOuterPts[0][1]);
    for (let i = 1; i < sideOuterPts.length; i++) {
      sideShape.lineTo(sideOuterPts[i][0], sideOuterPts[i][1]);
    }
    sideShape.closePath();

    const sideHole = new THREE.Path();
    sideHole.moveTo(zBack + 16, yBottom + 10);
    sideHole.lineTo(zBackTop + 14, yTop - 12);
    sideHole.lineTo(zSlopeStart - 6, yTop - 12);
    sideHole.lineTo(SLOPE_Z0 - 8, yBottom + 10);
    sideHole.closePath();
    sideShape.holes.push(sideHole);

    const sideFrameGeo = new THREE.ExtrudeGeometry(sideShape, {
      depth: frameThick,
      bevelEnabled: false,
      curveSegments: 32
    });
    sideFrameGeo.rotateY(-Math.PI / 2);

    const leftFrame = new THREE.Mesh(sideFrameGeo, frameMat);
    leftFrame.position.set(lidLeftX + frameThick, 0, 0);
    group.add(leftFrame);

    const rightFrame = new THREE.Mesh(sideFrameGeo, frameMat);
    rightFrame.position.set(lidRightX, 0, 0);
    group.add(rightFrame);

    // 側窗透明橘棕色壓克力板
    const sideWinShape = new THREE.Shape();
    sideWinShape.moveTo(zBack + 15, yBottom + 9);
    sideWinShape.lineTo(zBackTop + 13, yTop - 11);
    sideWinShape.lineTo(zSlopeStart - 5, yTop - 11);
    sideWinShape.lineTo(SLOPE_Z0 - 7, yBottom + 9);
    sideWinShape.closePath();
    const sideWinGeo = new THREE.ExtrudeGeometry(sideWinShape, {
      depth: 4,
      bevelEnabled: false,
      curveSegments: 32
    });
    sideWinGeo.rotateY(-Math.PI / 2);

    const leftWin = new THREE.Mesh(sideWinGeo, acrylicMat);
    leftWin.position.set(lidLeftX + 8, 0, 0);
    group.add(leftWin);

    const rightWin = new THREE.Mesh(sideWinGeo, acrylicMat);
    rightWin.position.set(lidRightX - 4, 0, 0);
    group.add(rightWin);

    // 頂面與前斜邊金屬橫樑框條
    const innerW = lidW - frameThick * 2;
    const barGeo = new THREE.BoxGeometry(innerW, 12, 16);

    const backBar = new THREE.Mesh(barGeo, frameMat);
    backBar.position.set(lidCX, yTop - 6, zBackTop + 8);
    group.add(backBar);

    const midBar = new THREE.Mesh(barGeo, frameMat);
    midBar.position.set(lidCX, yTop - 6, zSlopeStart - 4);
    group.add(midBar);

    const frontLipGeo = new THREE.BoxGeometry(innerW, 16, 14);
    const frontLip = new THREE.Mesh(frontLipGeo, frameMat);
    frontLip.position.set(lidCX, yFrontLip + 8, zFront - 7);
    group.add(frontLip);

    // 頂面透明橘棕色大視窗（上表面在 y = 380）
    // 視窗四邊比框內縮 0.5 mm，端面和黑框內側不搶同一個平面
    const glassW = innerW - 1;
    const topGlassD = zSlopeStart - 12 - (zBackTop + 16) - 1;
    const topGlassGeo = new THREE.BoxGeometry(glassW, 4, topGlassD);
    const topGlass = new THREE.Mesh(topGlassGeo, acrylicMat);
    topGlass.position.set(lidCX, yTop - 2, (zBackTop + 16 + zSlopeStart - 12) / 2);
    group.add(topGlass);

    // 前斜坡透明橘棕色大視窗
    const slopeDZ = zFront - 6 - (zSlopeStart + 2);
    const slopeDY = yTop - 4 - (yFrontLip + 15);
    const slopeLen = Math.hypot(slopeDZ, slopeDY);
    const slopeAngle = Math.atan2(slopeDY, slopeDZ);
    const frontGlassGeo = new THREE.BoxGeometry(glassW, 4, slopeLen);
    const frontGlass = new THREE.Mesh(frontGlassGeo, acrylicMat);
    frontGlass.position.set(
      lidCX,
      (yTop - 4 + yFrontLip + 15) / 2,
      (zSlopeStart + 2 + zFront - 6) / 2
    );
    frontGlass.rotation.x = slopeAngle;
    group.add(frontGlass);

    // 後方上掀金屬絞鏈
    const hingeGeo = new THREE.CylinderGeometry(7, 7, 46, 32);
    hingeGeo.rotateZ(Math.PI / 2);
    for (const hx of [lidCX - 230, lidCX + 230]) {
      const hinge = new THREE.Mesh(hingeGeo, handleMat);
      hinge.position.set(hx, yBottom + 5, zBack + 3);
      group.add(hinge);
    }

    // 正面拉絲鋁門把（維持於 z <= 350）
    const handleBarGeo = new THREE.BoxGeometry(190, 8, 6);
    const handleBar = new THREE.Mesh(handleBarGeo, handleMat);
    handleBar.position.set(lidCX, yFrontLip + 8, zFront + 5);
    group.add(handleBar);

    const handleStandGeo = new THREE.BoxGeometry(12, 8, 6);
    for (const sx of [-80, 80]) {
      const stand = new THREE.Mesh(handleStandGeo, handleMat);
      stand.position.set(lidCX + sx, yFrontLip + 8, zFront + 1);
      group.add(stand);
    }

    return group;
  }

  // 3. 蜂巢平台（bed）：外框 + 600 × 400 mm 格子條 + 範例待加工木板
  function buildBed() {
    const group = new THREE.Group();
    group.name = 'bed';

    const frameMat = new THREE.MeshStandardMaterial({
      color: COLORS.bedFrame,
      metalness: 0.82,
      roughness: 0.32
    });
    const slatMat = new THREE.MeshStandardMaterial({
      color: COLORS.bedSlat,
      metalness: 0.72,
      roughness: 0.42
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: COLORS.workpieceWood,
      metalness: 0,
      roughness: 0.76
    });

    const outerW = BED_W + BED_FRAME_MARGIN * 2; // 636
    const outerD = BED_D + BED_FRAME_MARGIN * 2; // 436
    const frameShape = createRoundedRectShape(outerW, outerD, 4);
    const innerHole = new THREE.Path();
    innerHole.moveTo(-BED_W / 2, -BED_D / 2);
    innerHole.lineTo(BED_W / 2, -BED_D / 2);
    innerHole.lineTo(BED_W / 2, BED_D / 2);
    innerHole.lineTo(-BED_W / 2, BED_D / 2);
    innerHole.closePath();
    frameShape.holes.push(innerHole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: BED_H,
      bevelEnabled: false,
      curveSegments: 32
    });
    frameGeo.rotateX(-Math.PI / 2);
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.set(WORK_CX, BED_BOT_Y, WORK_CZ);
    group.add(frameMesh);

    // 蜂巢格子條（X 與 Z 雙向垂直薄鋼片交織）
    const slatH = 18;
    const slatY = BED_BOT_Y + 3 + slatH / 2; // 上緣位於 y = 125
    const xBarGeo = new THREE.BoxGeometry(BED_W, slatH, 1.4);
    for (let z = -BED_D / 2 + 25; z < BED_D / 2; z += 25) {
      const bar = new THREE.Mesh(xBarGeo, slatMat);
      bar.position.set(WORK_CX, slatY, WORK_CZ + z);
      group.add(bar);
    }

    const zBarGeo = new THREE.BoxGeometry(1.4, slatH, BED_D);
    for (let x = -BED_W / 2 + 25; x < BED_W / 2; x += 25) {
      const bar = new THREE.Mesh(zBarGeo, slatMat);
      bar.position.set(WORK_CX + x, slatY, WORK_CZ);
      group.add(bar);
    }

    // 放置於平台上的薄木板工件（頂面在 y = BED_TOP_Y = 128 mm）
    const boardGeo = new THREE.BoxGeometry(180, 3, 120);
    const board = new THREE.Mesh(boardGeo, woodMat);
    board.position.set(WORK_CX, BED_TOP_Y - 1.5, WORK_CZ);
    group.add(board);

    return group;
  }

  // 4. 雷射管（tube）：CO2 玻璃水冷套管、電漿放電內管、前後電極端蓋與管夾
  function buildTube() {
    const group = new THREE.Group();
    group.name = 'tube';

    const glassMat = new THREE.MeshStandardMaterial({
      color: COLORS.glassClear,
      metalness: 0,
      roughness: 0.12,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: COLORS.plasmaCore,
      emissive: COLORS.plasmaCore,
      emissiveIntensity: 0.45,
      metalness: 0,
      roughness: 0.25
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: COLORS.tubeCap,
      metalness: 0,
      roughness: 0.58
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: COLORS.brassGold,
      metalness: 0.88,
      roughness: 0.26
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: COLORS.chassisAccent,
      metalness: 0.72,
      roughness: 0.34
    });

    const tubeLen = TUBE_END_X - TUBE_OUT_X; // 620
    const tubeCX = (TUBE_OUT_X + TUBE_END_X) / 2; // -40

    // 外層玻璃水冷套管
    const jacketGeo = new THREE.CylinderGeometry(25, 25, tubeLen - 36, 40);
    jacketGeo.rotateZ(Math.PI / 2);
    const jacket = new THREE.Mesh(jacketGeo, glassMat);
    jacket.position.set(tubeCX, BEAM_Y, TUBE_Z);
    group.add(jacket);

    // 內層電漿發光放電管
    const coreGeo = new THREE.CylinderGeometry(5, 5, tubeLen - 24, 32);
    coreGeo.rotateZ(Math.PI / 2);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(tubeCX, BEAM_Y, TUBE_Z);
    group.add(core);

    // 兩座固定環箍
    const ringGeo = new THREE.CylinderGeometry(28, 28, 16, 40);
    ringGeo.rotateZ(Math.PI / 2);
    for (const rx of [-240, 120]) {
      const ring = new THREE.Mesh(ringGeo, collarMat);
      ring.position.set(rx, BEAM_Y, TUBE_Z);
      group.add(ring);
    }

    // 出光口端蓋與黃銅出光鏡座（左側，朝 -X 射出）
    const outCapGeo = new THREE.CylinderGeometry(26, 26, 18, 40);
    outCapGeo.rotateZ(Math.PI / 2);
    const outCap = new THREE.Mesh(outCapGeo, capMat);
    outCap.position.set(TUBE_OUT_X + 18, BEAM_Y, TUBE_Z);
    group.add(outCap);

    const nozzleRingGeo = new THREE.CylinderGeometry(12, 12, 10, 36);
    nozzleRingGeo.rotateZ(Math.PI / 2);
    const outNozzle = new THREE.Mesh(nozzleRingGeo, brassMat);
    outNozzle.position.set(TUBE_OUT_X + 5, BEAM_Y, TUBE_Z);
    group.add(outNozzle);

    // 高壓電極端蓋（右側）
    const hvCap = new THREE.Mesh(outCapGeo, capMat);
    hvCap.position.set(TUBE_END_X - 18, BEAM_Y, TUBE_Z);
    group.add(hvCap);

    const hvPostGeo = new THREE.CylinderGeometry(7, 7, 16, 32);
    hvPostGeo.rotateZ(Math.PI / 2);
    const hvPost = new THREE.Mesh(hvPostGeo, brassMat);
    hvPost.position.set(TUBE_END_X - 4, BEAM_Y, TUBE_Z);
    group.add(hvPost);

    // 冷卻水進出水口接頭
    const nippleGeo = new THREE.CylinderGeometry(4, 4, 18, 32);
    for (const nx of [TUBE_OUT_X + 56, TUBE_END_X - 56]) {
      const nipple = new THREE.Mesh(nippleGeo, brassMat);
      nipple.position.set(nx, BEAM_Y + 26, TUBE_Z);
      group.add(nipple);
    }

    return group;
  }

  // 讓光束穿過的環：中間是 BEAM_PASS_R 的通孔，轉角的點重複一次才不會被磨成圓邊
  function createBeamRingGeo(outerR, height) {
    const h = height / 2;
    const corners = [[BEAM_PASS_R, -h], [outerR, -h], [outerR, h], [BEAM_PASS_R, h], [BEAM_PASS_R, -h]];
    const pts = corners.flatMap(([r, y], i) =>
      (i === 0 || i === corners.length - 1 ? [0] : [0, 1]).map(() => new THREE.Vector2(r, y))
    );
    return new THREE.LatheGeometry(pts, 36);
  }

  // 建立單組反射鏡機構（含底座、鏡框、微調螺絲與金色高反射鏡面）
  function createMirrorAssembly(mountMat, ringMat, mirrorMat, screwMat) {
    const unit = new THREE.Group();

    const baseGeo = new THREE.BoxGeometry(28, 4, 28);
    const base = new THREE.Mesh(baseGeo, mountMat);
    base.position.set(0, -14, 0);
    unit.add(base);

    const rotor = new THREE.Group();
    const plateGeo = new THREE.BoxGeometry(26, 28, 5);
    const plate = new THREE.Mesh(plateGeo, mountMat);
    plate.position.set(0, 0, -3.5);
    rotor.add(plate);

    const bezelGeo = new THREE.CylinderGeometry(12.5, 12.5, 3, 36);
    bezelGeo.rotateX(Math.PI / 2);
    const bezel = new THREE.Mesh(bezelGeo, ringMat);
    bezel.position.set(0, 0, -0.5);
    rotor.add(bezel);

    const glassGeo = new THREE.CylinderGeometry(10.5, 10.5, 1.5, 36);
    glassGeo.rotateX(Math.PI / 2);
    const glass = new THREE.Mesh(glassGeo, mirrorMat);
    glass.position.set(0, 0, 0.8);
    rotor.add(glass);

    const screwGeo = new THREE.CylinderGeometry(2.2, 2.2, 6, 32);
    screwGeo.rotateX(Math.PI / 2);
    for (const [sx, sy] of [[-8, 9], [8, 9], [0, -9]]) {
      const screw = new THREE.Mesh(screwGeo, screwMat);
      screw.position.set(sx, sy, -7.5);
      rotor.add(screw);
    }

    unit.add(rotor);
    return { unit, rotor };
  }

  // 5. 反射鏡（mirrors）：第 1 鏡（管口）、第 2 鏡（橫樑端）、第 3 鏡（雷射頭上方）
  function buildMirrors() {
    const group = new THREE.Group();
    group.name = 'mirrors';

    const mountMat = new THREE.MeshStandardMaterial({
      color: COLORS.mirrorMount,
      metalness: 0.78,
      roughness: 0.34
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: COLORS.brassGold,
      metalness: 0.88,
      roughness: 0.25
    });
    const mirrorMat = new THREE.MeshStandardMaterial({
      color: COLORS.mirrorSurface,
      metalness: 0.96,
      roughness: 0.25
    });
    const screwMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSilver,
      metalness: 0.85,
      roughness: 0.28
    });

    // 第 1 反射鏡：接管口 -X 光束並轉為 +Z（法線朝 +X/+Z，rotation.y = +45°）
    const m1 = createMirrorAssembly(mountMat, ringMat, mirrorMat, screwMat);
    m1.unit.position.set(BEAM_X_LEFT, BEAM_Y, TUBE_Z);
    m1.rotor.rotation.y = Math.PI / 4;
    group.add(m1.unit);

    // 第 2 反射鏡：接 +Z 光束並轉為 +X（法線朝 +X/-Z，rotation.y = +135°）
    const m2 = createMirrorAssembly(mountMat, ringMat, mirrorMat, screwMat);
    m2.unit.position.set(BEAM_X_LEFT, BEAM_Y, WORK_CZ);
    m2.rotor.rotation.y = (3 * Math.PI) / 4;
    group.add(m2.unit);

    // 第 3 反射鏡：位於雷射頭上方，接 +X 光束並垂直往下轉為 -Y
    const m3 = new THREE.Group();
    m3.position.set(WORK_CX, BEAM_Y, WORK_CZ);

    // 鏡座是有中孔的環，光束從孔裡往下走；底面 y = 224，正好坐在雷射頭的承托環上
    const m3RingGeo = createBeamRingGeo(13, 4);
    const m3Ring = new THREE.Mesh(m3RingGeo, mountMat);
    m3Ring.position.set(0, -12, 0);
    m3.add(m3Ring);

    const m3Holder = new THREE.Group();
    m3Holder.rotation.z = (3 * Math.PI) / 4; // 鏡面法線指向 (-0.707, -0.707, 0)

    const m3BackGeo = new THREE.CylinderGeometry(11.5, 11.5, 4, 36);
    const m3Back = new THREE.Mesh(m3BackGeo, mountMat);
    m3Back.position.set(0, -2.5, 0);
    m3Holder.add(m3Back);

    const m3GlassGeo = new THREE.CylinderGeometry(10, 10, 1.4, 36);
    const m3Glass = new THREE.Mesh(m3GlassGeo, mirrorMat);
    m3Glass.position.set(0, 0.2, 0);
    m3Holder.add(m3Glass);

    m3.add(m3Holder);
    group.add(m3);

    return { group, m2Unit: m2.unit, m3Unit: m3 };
  }

  // 6. 橫樑（gantry）：沿 Z 前後移動的 X 軸鋁擠型橫樑、線性滑軌與傳動馬達
  function buildGantry() {
    const group = new THREE.Group();
    group.name = 'gantry';

    const beamMat = new THREE.MeshStandardMaterial({
      color: COLORS.gantryBeam,
      metalness: 0.78,
      roughness: 0.34
    });
    const carriageMat = new THREE.MeshStandardMaterial({
      color: COLORS.chassisDark,
      metalness: 0.74,
      roughness: 0.36
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSilver,
      metalness: 0.88,
      roughness: 0.25
    });
    const beltMat = new THREE.MeshStandardMaterial({
      color: COLORS.rubberBlack,
      metalness: 0,
      roughness: 0.82
    });

    const beamLeft = -374; // 兩端剛好頂到左右滑座
    const beamRight = 244;
    const beamLen = beamRight - beamLeft; // 618
    const beamCX = (beamLeft + beamRight) / 2; // -65

    // 主鋁擠型橫樑（位於光路後方 z_local = -50 .. -22）
    const mainBeamGeo = new THREE.BoxGeometry(beamLen, 32, 28);
    const mainBeam = new THREE.Mesh(mainBeamGeo, beamMat);
    mainBeam.position.set(beamCX, 206, -36);
    group.add(mainBeam);

    // 前側 X 軸線性導軌（z_local = -22 .. -16）
    const xRailGeo = new THREE.BoxGeometry(beamLen - 12, 12, 6);
    const xRail = new THREE.Mesh(xRailGeo, railMat);
    xRail.position.set(beamCX, 206, -19);
    group.add(xRail);

    // 左側 Y 軸滑座平台（向前延伸支撐第 2 反射鏡底座）
    // 底面開槽騎在導軌上（導軌 14 mm 寬、頂面 y = 199），往上就能拿起來
    const saddle = (x0, x1, depth) => {
      const s = new THREE.Shape(), top = 222, bot = 186, slot = 199.5;
      s.moveTo(x0, top);
      for (const [a, b] of [[-421.5, -406.5], [260.5, 275.5]]) {
        if (b < x0 || a > x1) continue;
        if (a > x0) { s.lineTo(x0, bot); s.lineTo(a, bot); s.lineTo(a, slot); } else s.lineTo(x0, slot);
        if (b < x1) { s.lineTo(b, slot); s.lineTo(b, bot); s.lineTo(x1, bot); } else s.lineTo(x1, slot);
      }
      s.lineTo(x1, top); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    };
    const leftCarriage = new THREE.Mesh(saddle(-414, -374, 70), carriageMat);
    leftCarriage.position.set(0, 0, -56);
    group.add(leftCarriage);

    // 右側 Y 軸滑座與 X 軸步進馬達
    const rightCarriage = new THREE.Mesh(saddle(244, 279, 62), carriageMat);
    rightCarriage.position.set(0, 0, -56);
    group.add(rightCarriage);

    // X 軸左右同步輪與皮帶
    const xPulleyGeo = new THREE.CylinderGeometry(9, 9, 8, 32);
    for (const px of [-368, 240]) {
      const pulley = new THREE.Mesh(xPulleyGeo, railMat);
      pulley.position.set(px, 214, -14);
      group.add(pulley);
    }

    const xBeltGeo = new THREE.BoxGeometry(beamLen - 18, 6, 3);
    const xBelt = new THREE.Mesh(xBeltGeo, beltMat);
    xBelt.position.set(beamCX, 214, -14);
    group.add(xBelt);

    return group;
  }

  // 7. 雷射頭（head）：X 軸滑塊、中空鏡筒、聚焦鏡片與氣吹噴嘴
  function buildHead() {
    const group = new THREE.Group();
    group.name = 'head';

    const bodyMat = new THREE.MeshStandardMaterial({
      color: COLORS.headBody,
      metalness: 0.78,
      roughness: 0.32
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: COLORS.headRed,
      metalness: 0.72,
      roughness: 0.32
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: COLORS.brassGold,
      metalness: 0.88,
      roughness: 0.25
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: COLORS.lensAmber,
      metalness: 0,
      roughness: 0.1,
      transparent: true,
      opacity: 0.78
    });

    // 後側 X 軸滑座（夾持橫樑導軌 z = -19）
    const sliderGeo = new THREE.BoxGeometry(40, 26, 9);
    const slider = new THREE.Mesh(sliderGeo, bodyMat);
    slider.position.set(0, 206, -11.5); // 背面 z = -16，貼著導軌正面
    group.add(slider);

    // 連接臂（前緣停在 z = -4，讓光束從它前面通過）與上方第 3 反射鏡承托環
    const neckGeo = new THREE.BoxGeometry(28, 20, 8);
    const neck = new THREE.Mesh(neckGeo, redMat);
    neck.position.set(0, 212, -8);
    group.add(neck);

    // 承托環中間要留孔，第 3 鏡轉下來的光束才進得了鏡筒
    const topCollarGeo = createBeamRingGeo(14, 4);
    const topCollar = new THREE.Mesh(topCollarGeo, bodyMat);
    topCollar.position.set(0, 222, 0);
    group.add(topCollar);

    // 開窗中空鏡筒（前方留出 60° 缺口讓學生清楚看見內部的聚焦鏡）
    const barrelPts = [
      new THREE.Vector2(10.5, 162),
      new THREE.Vector2(14.0, 162),
      new THREE.Vector2(14.0, 220),
      new THREE.Vector2(10.5, 220),
      new THREE.Vector2(10.5, 162)
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 36, Math.PI / 6, (5 * Math.PI) / 3);
    const barrel = new THREE.Mesh(barrelGeo, bodyMat);
    group.add(barrel);

    // 內部 ZnSe 聚焦鏡片與金屬壓環
    const lensPts = [
      new THREE.Vector2(0, 171),
      new THREE.Vector2(10.2, 172.5),
      new THREE.Vector2(10.2, 175.5),
      new THREE.Vector2(0, 177)
    ];
    const lensGeo = new THREE.LatheGeometry(lensPts, 36);
    const lens = new THREE.Mesh(lensGeo, lensMat);
    group.add(lens);

    const retainerGeo = new THREE.TorusGeometry(9.6, 1.1, 16, 36);
    retainerGeo.rotateX(Math.PI / 2);
    const retainer = new THREE.Mesh(retainerGeo, brassMat);
    retainer.position.set(0, 176.5, 0);
    group.add(retainer);

    // 下方錐形噴嘴（最底端位於 y = 136 mm）
    const nozzlePts = [
      new THREE.Vector2(2.2, 136),
      new THREE.Vector2(3.6, 136),
      new THREE.Vector2(13.0, 158),
      new THREE.Vector2(13.0, 162),
      new THREE.Vector2(10.0, 162),
      new THREE.Vector2(2.2, 136)
    ];
    const nozzleGeo = new THREE.LatheGeometry(nozzlePts, 36);
    const nozzle = new THREE.Mesh(nozzleGeo, redMat);
    group.add(nozzle);

    // 噴嘴側面助吹氣嘴接頭
    const airFittingGeo = new THREE.CylinderGeometry(3.2, 3.2, 14, 32);
    airFittingGeo.rotateZ(Math.PI / 3);
    const airFitting = new THREE.Mesh(airFittingGeo, brassMat);
    airFitting.position.set(13, 154, 0);
    group.add(airFitting);

    return group;
  }

  // 8. 雷射光路（beam）：由水平與垂直線段組成，準確打在三面鏡心與加工板材
  function buildBeam() {
    const group = new THREE.Group();
    group.name = 'beam';

    const beamMat = new THREE.MeshStandardMaterial({
      color: COLORS.beamRed,
      emissive: COLORS.beamRed,
      emissiveIntensity: 0.95,
      metalness: 0,
      roughness: 0.2
    });
    const spotMat = new THREE.MeshStandardMaterial({
      color: COLORS.beamGlow,
      emissive: COLORS.beamRed,
      emissiveIntensity: 1.0,
      metalness: 0,
      roughness: 0.2
    });

    const unitCylGeo = new THREE.CylinderGeometry(1.6, 1.6, 1, 32);

    // 第 1 段：雷射管出光口 (-350) -> 第 1 反射鏡 (-388)
    const seg1Len = Math.abs(BEAM_X_LEFT - TUBE_OUT_X);
    const seg1 = new THREE.Mesh(unitCylGeo, beamMat);
    seg1.rotation.z = Math.PI / 2;
    seg1.scale.y = seg1Len;
    seg1.position.set((TUBE_OUT_X + BEAM_X_LEFT) / 2, BEAM_Y, TUBE_Z);
    group.add(seg1);

    // 第 2 段：第 1 反射鏡 -> 第 2 反射鏡（沿 +Z 依橫樑位置伸縮）
    const seg2 = new THREE.Mesh(unitCylGeo, beamMat);
    seg2.rotation.x = Math.PI / 2;
    group.add(seg2);

    // 第 3 段：第 2 反射鏡 -> 第 3 反射鏡（沿 +X 依雷射頭位置伸縮）
    const seg3 = new THREE.Mesh(unitCylGeo, beamMat);
    seg3.rotation.z = -Math.PI / 2;
    group.add(seg3);

    // 第 4 段：第 3 反射鏡 (y=238) -> 聚焦鏡 (y=174) 一樣粗；過了聚焦鏡收成細點，落在平台工件表面 (y=128)
    const seg4 = new THREE.Group();
    const toLens = new THREE.Mesh(unitCylGeo, beamMat);
    toLens.scale.y = BEAM_Y - LENS_Y;
    toLens.position.y = (BEAM_Y + LENS_Y) / 2;
    const focusGeo = new THREE.CylinderGeometry(1.6, 0.4, LENS_Y - BED_TOP_Y, 32);
    const toFocus = new THREE.Mesh(focusGeo, beamMat);
    toFocus.position.y = (LENS_Y + BED_TOP_Y) / 2;
    seg4.add(toLens, toFocus);
    seg4.position.set(WORK_CX, 0, WORK_CZ);
    group.add(seg4);

    // 工件表面雷射聚焦光點（實際約 0.1 mm，放大到看得見，但仍比鏡前的光束細）
    const spotGeo = new THREE.CylinderGeometry(1.0, 1.0, 1.2, 32);
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.position.set(WORK_CX, BED_TOP_Y + 0.4, WORK_CZ);
    group.add(spot);

    return { group, seg2, seg3, seg4, spot };
  }

  // 9. 控制面板（panel）：傾斜控制台、液晶螢幕、操作按鍵、鑰匙開關與急停按鈕
  function buildPanel() {
    const group = new THREE.Group();
    group.name = 'panel';

    const bezelMat = new THREE.MeshStandardMaterial({
      color: COLORS.panelFace,
      metalness: 0.72,
      roughness: 0.34
    });
    const screenMat = new THREE.MeshStandardMaterial({
      color: COLORS.lcdScreen,
      emissive: COLORS.lcdScreen,
      emissiveIntensity: 0.35,
      metalness: 0,
      roughness: 0.22
    });
    const lcdBarMat = new THREE.MeshStandardMaterial({
      color: COLORS.lcdText,
      emissive: COLORS.lcdText,
      emissiveIntensity: 0.6,
      metalness: 0,
      roughness: 0.25
    });
    const btnGrayMat = new THREE.MeshStandardMaterial({
      color: COLORS.buttonGray,
      metalness: 0,
      roughness: 0.55
    });
    const btnGreenMat = new THREE.MeshStandardMaterial({
      color: COLORS.buttonGreen,
      metalness: 0,
      roughness: 0.5
    });
    const estopCollarMat = new THREE.MeshStandardMaterial({
      color: COLORS.estopCollar,
      metalness: 0,
      roughness: 0.45
    });
    const estopRedMat = new THREE.MeshStandardMaterial({
      color: COLORS.estopRed,
      metalness: 0,
      roughness: 0.38
    });
    const keyMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSilver,
      metalness: 0.88,
      roughness: 0.25
    });

    // 對齊機身右側斜坡平面（(z=220, y=290) -> (z=350, y=165)）
    const panelX = (BAY_DIV_X + DIVIDER_T / 2 + HALF_W - WALL_T) / 2; // 363.5
    const slopeAngle = Math.atan2(SLOPE_Y0 - SLOPE_Y1, HALF_D - SLOPE_Z0); // ~43.88°
    const mount = new THREE.Group();
    mount.position.set(panelX, (SLOPE_Y0 + SLOPE_Y1) / 2 - 4, (SLOPE_Z0 + HALF_D) / 2 - 4);
    mount.rotation.x = slopeAngle;

    // 面板主框體
    const bezelGeo = new THREE.BoxGeometry(122, 10, 160);
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.position.set(0, -5, 0);
    mount.add(bezel);

    // 液晶螢幕與狀態列
    const screenGeo = new THREE.BoxGeometry(58, 3, 38);
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(-22, 1.5, -42);
    mount.add(screen);

    const barGeo = new THREE.BoxGeometry(44, 1, 4);
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(barGeo, lcdBarMat);
      bar.position.set(-22, 3.2, -52 + i * 10);
      mount.add(bar);
    }

    // 方向與功能操作按鍵陣列
    const btnGeo = new THREE.BoxGeometry(12, 3, 12);
    const arrowOffsets = [
      [-22, 6],
      [-22, 34],
      [-36, 20],
      [-8, 20]
    ];
    for (const [bx, bz] of arrowOffsets) {
      const btn = new THREE.Mesh(btnGeo, btnGrayMat);
      btn.position.set(bx, 1.5, bz);
      mount.add(btn);
    }

    // 啟動鍵與復歸鍵
    const startBtnGeo = new THREE.BoxGeometry(18, 3.5, 14);
    const startBtn = new THREE.Mesh(startBtnGeo, btnGreenMat);
    startBtn.position.set(28, 1.75, 18);
    mount.add(startBtn);

    const resetBtn = new THREE.Mesh(startBtnGeo, btnGrayMat);
    resetBtn.position.set(28, 1.75, 42);
    mount.add(resetBtn);

    // 鑰匙開關鎖頭
    const keyLockGeo = new THREE.CylinderGeometry(8, 8, 6, 32);
    const keyLock = new THREE.Mesh(keyLockGeo, keyMat);
    keyLock.position.set(-24, 3, 60);
    mount.add(keyLock);

    // 紅色蘑菇頭緊急停止鈕與黃色警示底座
    const collarGeo = new THREE.CylinderGeometry(16, 17, 4, 36);
    const collar = new THREE.Mesh(collarGeo, estopCollarMat);
    collar.position.set(30, 2, -40);
    mount.add(collar);

    const stemGeo = new THREE.CylinderGeometry(6, 6, 10, 32);
    const stem = new THREE.Mesh(stemGeo, estopRedMat);
    stem.position.set(30, 9, -40);
    mount.add(stem);

    const capPts = [
      new THREE.Vector2(0, 12),
      new THREE.Vector2(13, 12),
      new THREE.Vector2(13, 17),
      new THREE.Vector2(10, 20),
      new THREE.Vector2(0, 21)
    ];
    const capGeo = new THREE.LatheGeometry(capPts, 36);
    const cap = new THREE.Mesh(capGeo, estopRedMat);
    cap.position.set(30, 0, -40);
    mount.add(cap);

    group.add(mount);
    return group;
  }

  // 10. 排煙口（exhaust）：後方方型法蘭、中空圓形排風管口與抽風扇葉
  function buildExhaust() {
    const group = new THREE.Group();
    group.name = 'exhaust';
    group.position.set(EXHAUST_X, EXHAUST_Y, -HALF_D);

    const ductMat = new THREE.MeshStandardMaterial({
      color: COLORS.metalSteel,
      metalness: 0.84,
      roughness: 0.3
    });
    const fanMat = new THREE.MeshStandardMaterial({
      color: COLORS.chassisDark,
      metalness: 0.72,
      roughness: 0.38
    });
    const boltMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSilver,
      metalness: 0.9,
      roughness: 0.25
    });

    // 貼合機背的方形安裝法蘭（中央挖出與排風管一致的圓孔）
    const flangeShape = createRoundedRectShape(126, 126, 6);
    const flangeHole = new THREE.Path();
    flangeHole.absarc(0, 0, EXHAUST_R, 0, Math.PI * 2, true);
    flangeShape.holes.push(flangeHole);

    const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
      depth: 6,
      bevelEnabled: false,
      curveSegments: 36
    });
    const flange = new THREE.Mesh(flangeGeo, ductMat);
    flange.position.z = -6;
    group.add(flange);

    // 四角固定螺絲
    const boltGeo = new THREE.CylinderGeometry(3.8, 3.8, 5, 32);
    boltGeo.rotateX(Math.PI / 2);
    for (const [bx, by] of [[-50, -50], [50, -50], [-50, 50], [50, 50]]) {
      const bolt = new THREE.Mesh(boltGeo, boltMat);
      bolt.position.set(bx, by, -8);
      group.add(bolt);
    }

    // 中空圓形排風管口（含尾端接管束環凸緣；管口比法蘭正面縮 1 mm，不搶同一個平面）
    const collarPts = [
      new THREE.Vector2(EXHAUST_R, 1),
      new THREE.Vector2(50, 1),
      new THREE.Vector2(50, 50),
      new THREE.Vector2(53, 53),
      new THREE.Vector2(53, 57),
      new THREE.Vector2(50, 60),
      new THREE.Vector2(EXHAUST_R, 60),
      new THREE.Vector2(EXHAUST_R, 1)
    ];
    const collarGeo = new THREE.LatheGeometry(collarPts, 40);
    collarGeo.rotateX(-Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, ductMat);
    group.add(collar);

    // 管內抽風扇輪轂與 5 片斜角扇葉
    const hubGeo = new THREE.CylinderGeometry(13, 13, 12, 32);
    hubGeo.rotateX(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, fanMat);
    hub.position.z = -12;
    group.add(hub);

    const bladeGeo = new THREE.BoxGeometry(30, 10, 2);
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const pivot = new THREE.Group();
      pivot.position.z = -12;
      pivot.rotation.z = angle;

      const blade = new THREE.Mesh(bladeGeo, fanMat);
      blade.position.x = 27;
      blade.rotation.x = Math.PI / 6;
      pivot.add(blade);
      group.add(pivot);
    }

    return group;
  }

  const body = buildBody();
  const lid = buildLid();
  const bed = buildBed();
  const tube = buildTube();
  const { group: mirrors, m2Unit, m3Unit } = buildMirrors();
  const gantry = buildGantry();
  const head = buildHead();
  const { group: beam, seg2, seg3, seg4, spot } = buildBeam();
  const panel = buildPanel();
  const exhaust = buildExhaust();
  const tubecover = buildTubeCover();

  root.add(body, lid, bed, tube, mirrors, gantry, head, beam, panel, exhaust, tubecover);

  const parts = {
    body,
    lid,
    bed,
    tube,
    mirrors,
    gantry,
    head,
    beam,
    panel,
    exhaust,
    tubecover
  };

  // 記錄各材質原始自發光值，供 highlight() 安全還原
  const originalEmissive = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (mat.emissive && !originalEmissive.has(mat)) {
        originalEmissive.set(mat, {
          hex: mat.emissive.getHex(),
          intensity: mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 1
        });
      }
    }
  });

  let currentPx = meta.controls[0].value;
  let currentPz = meta.controls[1].value;

  function updateMotion() {
    const headX = HEAD_X_MIN + currentPx * (HEAD_X_MAX - HEAD_X_MIN);
    const headZ = HEAD_Z_MIN + currentPz * (HEAD_Z_MAX - HEAD_Z_MIN);

    // 同步移動橫樑、雷射頭與對應反射鏡
    gantry.position.z = headZ;
    head.position.set(headX, 0, headZ);
    m2Unit.position.z = headZ;
    m3Unit.position.set(headX, BEAM_Y, headZ);

    // 更新第 2、3、4 段光路與工件焦點位置
    const len2 = Math.max(0.1, headZ - TUBE_Z);
    seg2.scale.y = len2;
    seg2.position.set(BEAM_X_LEFT, BEAM_Y, (TUBE_Z + headZ) / 2);

    const len3 = Math.max(0.1, headX - BEAM_X_LEFT);
    seg3.scale.y = len3;
    seg3.position.set((BEAM_X_LEFT + headX) / 2, BEAM_Y, headZ);

    seg4.position.set(headX, 0, headZ);
    spot.position.set(headX, BED_TOP_Y + 0.4, headZ);
  }

  function set(key, value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    const clamped = Math.min(1, Math.max(0, num));

    if (key === 'px') {
      currentPx = clamped;
      updateMotion();
    } else if (key === 'pz') {
      currentPz = clamped;
      updateMotion();
    }
  }

  function highlight(key) {
    for (const [mat, orig] of originalEmissive.entries()) {
      mat.emissive.setHex(orig.hex);
      mat.emissiveIntensity = orig.intensity;
    }
    if (key == null || !parts[key]) return;

    parts[key].traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat.emissive) {
          mat.emissive.setHex(COLORS.highlightEmissive);
          mat.emissiveIntensity = 0.65;
        }
      }
    });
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

  updateMotion();

  return {
    root,
    parts,
    set,
    highlight,
    dispose
  };
}
