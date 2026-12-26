// 曲柄滑塊機構教學 3D 模型（單位：mm，Y 朝上，正面朝 +Z，底面在 y = 0）

const COLORS = {
  frameMetal: 0x3b4754,
  railSteel: 0xa8b4c0,
  scaleBrass: 0xf0c44d,
  boltDark: 0x222830,
  crankBlue: 0x1e6bb8,
  crankAccent: 0x6ba8e5,
  sliderTeal: 0x2a9d8f,
  wearPadBrass: 0xd4a442,
  rodOrange: 0xd96b27,
  pinChrome: 0xd8dfe6,
  highlightEmissive: 0x3877b8
};

// 機構核心運動學與幾何常數（mm）
const CRANK_RADIUS = 30;
const ROD_LENGTH = 90;
const CRANK_X = -52; // 曲柄軸心 X 座標（使機架整體水平置中於 x = 0）
const AXIS_Y = 54;   // 曲柄軸心與滑塊中心同高

const FRAME_W = 204; // X 範圍 [-102, +102]
const FRAME_H = 74;  // Y 範圍 [0, 74]
const FRAME_D = 28;  // Z 範圍 [-14, +14]
const BASE_H = 10;
const BACKPLATE_Z_BACK = -14;
const BACKPLATE_Z_FRONT = -6;
const RAIL_Z_FRONT = 3;

const CRANK_DISC_R = 38;
const PIN_BORE_R = 3.0;
const SHAFT_R = 3.95;
const CRANK_BORE_R = 4.0;
const SLIDER_W = 30;
const SLIDER_H = 22;

const ROD_Z_BACK = 5.0;
const ROD_Z_FRONT = 9.0;

export const meta = {
  version: 2,
  id: 'crank-slider',
  name: '曲柄滑塊機構',
  units: 'mm',
  size: { x: 204, y: 74, z: 28 },
  sizeTolerance: 0.02,
  sizeSource: '教學示意模型（曲柄 30 mm、連桿 90 mm，尺寸為設計值）',
  sizeIgnores: ['crank', 'rod', 'slider', 'pins'],
  controls: [
    { key: 'angle', label: '曲柄轉角', min: 0, max: 360, step: 1, value: 40, unit: '°' }
  ],
  parts: [
    {
      key: 'frame',
      label: '機架與滑軌',
      desc: '支撐曲柄轉軸並引導滑塊沿水平方向直線往復移動的底座與軌道。',
      ex: [0, 0, 0], pin: [67.9, 36.4, 3.2]
    },
    {
      key: 'crank',
      label: '曲柄',
      desc: '繞固定軸心旋轉的圓盤，透過半徑 30 mm 處的曲柄銷帶動連桿。',
      ex: [0, 0, 26], pin: [31.1, -3.5, 5]
    },
    {
      key: 'slider',
      label: '滑塊',
      desc: '在滑軌內沿水平方向來回滑動的方塊，將旋轉運動轉為直線運動。',
      ex: [0, 0, 48]
    },
    {
      key: 'rod',
      label: '連桿',
      desc: '兩端孔距 90 mm 的桿件，負責連接曲柄與滑塊並傳遞推拉力。',
      ex: [0, 0, 62]
    },
    {
      key: 'pins',
      label: '插銷',
      desc: '分別固定於曲柄端與滑塊端的兩支圓柱銷，讓連桿能自由轉動。',
      ex: [0, 0, 88]
    }
  ]
};

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'crank-slider';

  // 建立圓角矩形輪廓（逆時針方向，供擠出本體使用）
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

  // 建立圓角矩形內孔路徑（順時針方向，供挖空槽孔使用）
  function createRoundedRectHole(cx, cy, width, height, radius) {
    const path = new THREE.Path();
    const x0 = cx - width / 2;
    const y0 = cy - height / 2;
    const r = Math.min(radius, width / 2, height / 2);
    path.moveTo(x0 + r, y0);
    path.quadraticCurveTo(x0, y0, x0, y0 + r);
    path.lineTo(x0, y0 + height - r);
    path.quadraticCurveTo(x0, y0 + height, x0 + r, y0 + height);
    path.lineTo(x0 + width - r, y0 + height);
    path.quadraticCurveTo(x0 + width, y0 + height, x0 + width, y0 + height - r);
    path.lineTo(x0 + width, y0 + r);
    path.quadraticCurveTo(x0 + width, y0, x0 + width - r, y0);
    path.lineTo(x0 + r, y0);
    return path;
  }

  // 建立中空圓環凸台（用於軸承座、曲柄銷座與滑塊銷座）
  function createHollowBossGeo(outerR, innerR, depth, segments) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: segments
    });
  }

  // 建立六角螺栓頭幾何體（避免低邊數圓柱）
  function createHexBoltGeo(radius, height) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const vx = radius * Math.cos(a);
      const vy = radius * Math.sin(a);
      if (i === 0) shape.moveTo(vx, vy);
      else shape.lineTo(vx, vy);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  // 1. 機架與滑軌（frame）：底座、立板、主軸軸承座、上下導軌、行程刻度線
  function buildFrame() {
    const group = new THREE.Group();
    group.name = 'frame';

    const frameMat = new THREE.MeshStandardMaterial({
      color: COLORS.frameMetal,
      roughness: 0.42,
      metalness: 0.72
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: COLORS.railSteel,
      roughness: 0.26,
      metalness: 0.88
    });
    const scaleMat = new THREE.MeshStandardMaterial({
      color: COLORS.scaleBrass,
      roughness: 0.35,
      metalness: 0.75
    });
    const boltMat = new THREE.MeshStandardMaterial({
      color: COLORS.boltDark,
      roughness: 0.38,
      metalness: 0.78
    });

    // 底座板（含小倒角，底面精確在 y = 0，頂面在 y = 10，X ∈ [-102, +102]，Z ∈ [-14, +14]）
    const bevel = 0.6;
    const baseShape = createRoundedRectShape(FRAME_W - bevel * 2, FRAME_D - bevel * 2, 2.4);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: BASE_H - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 32
    });
    baseGeo.rotateX(-Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, frameMat);
    baseMesh.position.y = bevel;
    group.add(baseMesh);

    // 底座四角六角固定螺栓
    const cornerBoltGeo = createHexBoltGeo(2.5, 2.4);
    const boltCoords = [
      [-94, -8],
      [94, -8],
      [-94, 8],
      [94, 8]
    ];
    for (const [bx, bz] of boltCoords) {
      const bolt = new THREE.Mesh(cornerBoltGeo, boltMat);
      bolt.position.set(bx, BASE_H, bz);
      group.add(bolt);
    }

    // 垂直立板（Z ∈ [-14, -6]，左側為曲柄軸承座支撐柱，右側承接滑軌組件）
    const backShape = new THREE.Shape();
    backShape.moveTo(-84, BASE_H);
    backShape.lineTo(92, BASE_H);
    backShape.lineTo(92, FRAME_H);
    backShape.lineTo(-12, FRAME_H);
    backShape.lineTo(-12, 36);
    backShape.lineTo(-28, 36);
    backShape.lineTo(-32, AXIS_Y);
    backShape.absarc(CRANK_X, AXIS_Y, 20, 0, Math.PI, false);
    backShape.lineTo(-84, BASE_H);

    // 立板下方兩個減重腰形槽孔
    backShape.holes.push(createRoundedRectHole(15, 22, 38, 12, 6));
    backShape.holes.push(createRoundedRectHole(63, 22, 38, 12, 6));

    const backGeo = new THREE.ExtrudeGeometry(backShape, {
      depth: BACKPLATE_Z_FRONT - BACKPLATE_Z_BACK,
      bevelEnabled: false,
      curveSegments: 36
    });
    const backMesh = new THREE.Mesh(backGeo, frameMat);
    backMesh.position.z = BACKPLATE_Z_BACK;
    group.add(backMesh);

    // 主軸軸承座法蘭與銅套（Z = -6 ~ -2，中心位於曲柄軸心）
    const bearingBossGeo = createHollowBossGeo(13.0, SHAFT_R, 4.0, 36);
    const bearingBoss = new THREE.Mesh(bearingBossGeo, steelMat);
    bearingBoss.position.set(CRANK_X, AXIS_Y, BACKPLATE_Z_FRONT);
    group.add(bearingBoss);

    // 軸承座四顆法蘭固定小螺絲
    const flangeBoltGeo = createHexBoltGeo(1.1, 0.8);
    flangeBoltGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const screw = new THREE.Mesh(flangeBoltGeo, boltMat);
      screw.position.set(
        CRANK_X + 9.2 * Math.cos(a),
        AXIS_Y + 9.2 * Math.sin(a),
        -2.0
      );
      group.add(screw);
    }

    // 曲柄固定主軸（Z = -6 ~ +4.2，前端帶導角方便曲柄對孔組裝）
    const shaftProfile = [
      new THREE.Vector2(0, -6.0),
      new THREE.Vector2(SHAFT_R, -6.0),
      new THREE.Vector2(SHAFT_R, 3.9),
      new THREE.Vector2(3.3, 4.2),
      new THREE.Vector2(0, 4.2)
    ];
    const shaftGeo = new THREE.LatheGeometry(shaftProfile, 36);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMesh = new THREE.Mesh(shaftGeo, steelMat);
    shaftMesh.position.set(CRANK_X, AXIS_Y, 0);
    group.add(shaftMesh);

    // 滑軌通道：上下兩條精密鋼軌 + 左右端擋塊（通道內長 92 mm，容納 30 mm 滑塊與 60 mm 行程）
    const railDepth = RAIL_Z_FRONT - BACKPLATE_Z_FRONT; // 9 mm
    const railCenterZ = (BACKPLATE_Z_FRONT + RAIL_Z_FRONT) / 2;

    const upperRailGeo = new THREE.BoxGeometry(104, 9, railDepth);
    const upperRail = new THREE.Mesh(upperRailGeo, steelMat);
    upperRail.position.set(40, AXIS_Y + SLIDER_H / 2 + 4.5, railCenterZ);
    group.add(upperRail);

    const lowerRailGeo = new THREE.BoxGeometry(104, 9, railDepth);
    const lowerRail = new THREE.Mesh(lowerRailGeo, steelMat);
    lowerRail.position.set(40, AXIS_Y - SLIDER_H / 2 - 4.5, railCenterZ);
    group.add(lowerRail);

    // 左右行程終點擋塊
    const leftStopGeo = new THREE.BoxGeometry(4, SLIDER_H, railDepth);
    const leftStop = new THREE.Mesh(leftStopGeo, frameMat);
    leftStop.position.set(-10, AXIS_Y, railCenterZ);
    group.add(leftStop);

    const rightStopGeo = new THREE.BoxGeometry(8, SLIDER_H, railDepth);
    const rightStop = new THREE.Mesh(rightStopGeo, frameMat);
    rightStop.position.set(88, AXIS_Y, railCenterZ);
    group.add(rightStop);

    // 下導軌正面 0 ~ 60 mm 行程刻度線（每 10 mm 一格，對應滑塊中心位移）
    const tickGeo = new THREE.BoxGeometry(0.6, 3.0, 0.3);
    const majorTickGeo = new THREE.BoxGeometry(0.8, 4.2, 0.3);
    const strokeMinX = CRANK_X + (ROD_LENGTH - CRANK_RADIUS); // +8 mm
    for (let i = 0; i <= 6; i++) {
      const isMajor = i === 0 || i === 3 || i === 6;
      const tick = new THREE.Mesh(isMajor ? majorTickGeo : tickGeo, scaleMat);
      tick.position.set(
        strokeMinX + i * 10,
        AXIS_Y - SLIDER_H / 2 - 4.5,
        RAIL_Z_FRONT + 0.15
      );
      group.add(tick);
    }

    return group;
  }

  // 2. 曲柄（crank）：中空軸孔圓盤、輕量化減重孔、曲柄半徑線、曲柄銷座
  function buildCrank() {
    const group = new THREE.Group();
    group.name = 'crank';
    group.position.set(CRANK_X, AXIS_Y, 0);

    const discMat = new THREE.MeshStandardMaterial({
      color: COLORS.crankBlue,
      roughness: 0.32,
      metalness: 0.72
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: COLORS.crankAccent,
      roughness: 0.3,
      metalness: 0.78
    });

    // 曲柄圓盤（Z = -2 ~ +3），含中心軸孔、偏心 30 mm 曲柄銷孔與兩處平衡減重孔
    const discShape = new THREE.Shape();
    discShape.absarc(0, 0, CRANK_DISC_R, 0, Math.PI * 2, false);

    const centerHole = new THREE.Path();
    centerHole.absarc(0, 0, CRANK_BORE_R, 0, Math.PI * 2, true);
    discShape.holes.push(centerHole);

    const pinHole = new THREE.Path();
    pinHole.absarc(CRANK_RADIUS, 0, PIN_BORE_R, 0, Math.PI * 2, true);
    discShape.holes.push(pinHole);

    const lightAngles = [(130 * Math.PI) / 180, (230 * Math.PI) / 180];
    for (const a of lightAngles) {
      const hole = new THREE.Path();
      hole.absarc(21 * Math.cos(a), 21 * Math.sin(a), 7.0, 0, Math.PI * 2, true);
      discShape.holes.push(hole);
    }

    const discGeo = new THREE.ExtrudeGeometry(discShape, {
      depth: 5.0,
      bevelEnabled: false,
      curveSegments: 48
    });
    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.position.z = -2.0;
    group.add(discMesh);

    // 中心軸轂凸台（Z = +3 ~ +4.2，與主軸前端齊平且不碰觸連桿）
    const hubBossGeo = createHollowBossGeo(9.0, CRANK_BORE_R, 1.2, 36);
    const hubBoss = new THREE.Mesh(hubBossGeo, accentMat);
    hubBoss.position.z = 3.0;
    group.add(hubBoss);

    // 曲柄銷座凸台（位於 r = 30 mm，Z = +3 ~ +5，前端與連桿背面貼合）
    const pinBossGeo = createHollowBossGeo(6.5, PIN_BORE_R, 2.0, 36);
    const pinBoss = new THREE.Mesh(pinBossGeo, accentMat);
    pinBoss.position.set(CRANK_RADIUS, 0, 3.0);
    group.add(pinBoss);

    // 曲柄半徑指示條（清楚標示軸心至曲柄銷的旋轉半徑）
    const armRibGeo = new THREE.BoxGeometry(14.5, 4.0, 0.5);
    const armRib = new THREE.Mesh(armRibGeo, accentMat);
    armRib.position.set(16.25, 0, 3.25);
    group.add(armRib);

    return group;
  }

  // 3. 滑塊（slider）：與滑軌貼合的滑塊本體、上下耐磨銅片、連桿銷座、行程指針
  function buildSlider() {
    const group = new THREE.Group();
    group.name = 'slider';

    const bodyMat = new THREE.MeshStandardMaterial({
      color: COLORS.sliderTeal,
      roughness: 0.36,
      metalness: 0.65
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: COLORS.wearPadBrass,
      roughness: 0.28,
      metalness: 0.85
    });

    // 滑塊主體（Z = -6 ~ +3.5，高度預留上下各 0.7 mm 給耐磨銅墊片，總高維持 22 mm）
    const bodyShape = createRoundedRectShape(SLIDER_W, SLIDER_H - 1.4, 1.2);
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, PIN_BORE_R, 0, Math.PI * 2, true);
    bodyShape.holes.push(boreHole);

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 9.5,
      bevelEnabled: false,
      curveSegments: 32
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.z = -6.0;
    group.add(bodyMesh);

    // 上下耐磨黃銅滑動墊片（Y = ±10.3 ~ ±11.0，直接貼合上下鋼軌）
    const padGeo = new THREE.BoxGeometry(SLIDER_W - 3.0, 0.7, 9.0);
    const topPad = new THREE.Mesh(padGeo, brassMat);
    topPad.position.set(0, SLIDER_H / 2 - 0.35, -1.25);
    group.add(topPad);

    const botPad = new THREE.Mesh(padGeo, brassMat);
    botPad.position.set(0, -SLIDER_H / 2 + 0.35, -1.25);
    group.add(botPad);

    // 前側滑塊銷座凸台（Z = +3.5 ~ +5.0，與連桿背面貼合）
    const bossGeo = createHollowBossGeo(6.5, PIN_BORE_R, 1.5, 36);
    const bossMesh = new THREE.Mesh(bossGeo, bodyMat);
    bossMesh.position.z = 3.5;
    group.add(bossMesh);

    // 向下指向下導軌刻度線的黃銅指針（Z = +3.5 ~ +4.3，位於鋼軌前側且在連桿後方）
    const ptrShape = new THREE.Shape();
    ptrShape.moveTo(-2.0, -6.5);
    ptrShape.lineTo(2.0, -6.5);
    ptrShape.lineTo(0, -12.6);
    ptrShape.closePath();
    const ptrGeo = new THREE.ExtrudeGeometry(ptrShape, {
      depth: 0.8,
      bevelEnabled: false
    });
    const ptrMesh = new THREE.Mesh(ptrGeo, brassMat);
    ptrMesh.position.z = 3.5;
    group.add(ptrMesh);

    return group;
  }

  // 4. 連桿（rod）：兩端孔距 90 mm、帶倒角與輕量化凹槽筋條的連桿
  function buildRod() {
    const group = new THREE.Group();
    group.name = 'rod';

    const rodMat = new THREE.MeshStandardMaterial({
      color: COLORS.rodOrange,
      roughness: 0.34,
      metalness: 0.68
    });

    const bevel = 0.25;
    const r1 = 7.5 - bevel;
    const r2 = 7.0 - bevel;
    const cosBeta = (r1 - r2) / ROD_LENGTH;
    const beta = Math.acos(cosBeta);

    // 兩端圓頭公切線外輪廓（中心分別在 (0, 0) 與 (90, 0)）
    const rodShape = new THREE.Shape();
    rodShape.absarc(0, 0, r1, beta, Math.PI * 2 - beta, false);
    rodShape.lineTo(
      ROD_LENGTH + r2 * Math.cos(-beta),
      r2 * Math.sin(-beta)
    );
    rodShape.absarc(ROD_LENGTH, 0, r2, -beta, beta, false);
    rodShape.closePath();

    // 兩端真正貫穿的插銷孔（考量倒角向內擴張，半徑設為 3.0 + bevel）
    const leftHole = new THREE.Path();
    leftHole.absarc(0, 0, PIN_BORE_R + bevel, 0, Math.PI * 2, true);
    rodShape.holes.push(leftHole);

    const rightHole = new THREE.Path();
    rightHole.absarc(ROD_LENGTH, 0, PIN_BORE_R + bevel, 0, Math.PI * 2, true);
    rodShape.holes.push(rightHole);

    const rodGeo = new THREE.ExtrudeGeometry(rodShape, {
      depth: ROD_Z_FRONT - ROD_Z_BACK - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 36
    });
    const rodMesh = new THREE.Mesh(rodGeo, rodMat);
    rodMesh.position.z = ROD_Z_BACK + bevel;
    group.add(rodMesh);

    return group;
  }

  // 5. 插銷（pins）：包含兩支獨立更新位置的插銷（曲柄端與滑塊端）
  function buildPins() {
    const group = new THREE.Group();
    group.name = 'pins';

    const pinMat = new THREE.MeshStandardMaterial({
      color: COLORS.pinChrome,
      roughness: 0.25,
      metalness: 0.92
    });

    function createPinGroup(name, zBack) {
      const pinGroup = new THREE.Group();
      pinGroup.name = name;

      // 階梯圓柱銷與帶內六角凹孔的凸緣帽頭（旋轉成型後轉向 +Z）
      const profile = [
        new THREE.Vector2(0, zBack),
        new THREE.Vector2(2.4, zBack),
        new THREE.Vector2(2.95, zBack + 0.5),
        new THREE.Vector2(2.95, ROD_Z_FRONT),
        new THREE.Vector2(5.0, ROD_Z_FRONT),
        new THREE.Vector2(5.0, 11.4),
        new THREE.Vector2(4.4, 12.0),
        new THREE.Vector2(1.8, 12.0),
        new THREE.Vector2(1.8, 11.2),
        new THREE.Vector2(0, 11.2)
      ];
      const pinGeo = new THREE.LatheGeometry(profile, 36);
      pinGeo.rotateX(Math.PI / 2);
      const pinMesh = new THREE.Mesh(pinGeo, pinMat);
      pinGroup.add(pinMesh);

      return pinGroup;
    }

    const crankPin = createPinGroup('crankPin', -2.5);
    const sliderPin = createPinGroup('sliderPin', -5.0);
    group.add(crankPin, sliderPin);

    return { group, crankPin, sliderPin };
  }

  const frame = buildFrame();
  const crank = buildCrank();
  const slider = buildSlider();
  const rod = buildRod();
  const { group: pins, crankPin, sliderPin } = buildPins();

  root.add(frame, crank, slider, rod, pins);

  const parts = {
    frame,
    crank,
    slider,
    rod,
    pins
  };

  // 記錄各材質原始自發光設定，供 highlight() 安全還原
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

  function updatePose(angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);

    // 曲柄銷中心座標
    const px = CRANK_X + CRANK_RADIUS * cosA;
    const py = AXIS_Y + CRANK_RADIUS * sinA;

    // 滑塊銷中心精確座標：x = r cosθ + sqrt(l² - r² sin²θ)
    const dx =
      CRANK_RADIUS * cosA +
      Math.sqrt(ROD_LENGTH * ROD_LENGTH - CRANK_RADIUS * CRANK_RADIUS * sinA * sinA);
    const sx = CRANK_X + dx;
    const sy = AXIS_Y;

    crank.rotation.z = rad;
    slider.position.set(sx, sy, 0);
    rod.position.set(px, py, 0);
    rod.rotation.z = Math.atan2(sy - py, sx - px);
    crankPin.position.set(px, py, 0);
    sliderPin.position.set(sx, sy, 0);
  }

  function set(key, value) {
    if (key !== 'angle') return;
    if (value === null || value === undefined || typeof value === 'boolean') return;
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    updatePose(num);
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

  // 套用預設曲柄轉角
  set('angle', meta.controls[0].value);

  return {
    root,
    parts,
    set,
    highlight,
    dispose
  };
}
