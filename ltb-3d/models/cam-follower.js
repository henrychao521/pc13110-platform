// 盤形凸輪與直動從動件教學 3D 模型（單位：mm，Y 朝上，正面朝 +Z，底面在 y = 0）

const COLORS = {
  frameBase: 0x2b3440,
  frameGuide: 0x3a4656,
  bushingBronze: 0xc8963e,
  camMetal: 0xd8dde4,
  camAccent: 0x2c6eb5,
  shaftSteel: 0xaeb6bf,
  knobPlastic: 0x1f242b,
  knobCap: 0xd9534f,
  followerSteel: 0xc4ccd4,
  followerTip: 0xe08e26,
  rollerSteel: 0xe2e6eb,
  rollerCore: 0xd4a048,
  springSteel: 0x8c96a3,
  boltSilver: 0xbcc4ce,
  highlightEmissive: 0x3877b8
};

// 運動與幾何設計常數（mm）
const BASE_W = 116;
const BASE_D = 64;
const BASE_H = 12;

const CAM_CENTER_Y = 60;
const CAM_BASE_R = 25;
const CAM_LIFT = 16;
const ROLLER_R = 6;
const PRIME_R = CAM_BASE_R + ROLLER_R; // 31 mm（節圓半徑）

const CAM_BODY_DEPTH = 9.3;
const CAM_BEVEL = 0.35; // 總厚度 = 9.3 + 2 * 0.35 = 10.0 mm
const CAM_SEGMENTS = 360;

const SHAFT_R = 6;
const ROLLER_PIN_R = 2.48;
const ROLLER_BORE_R = 2.52;
const ROLLER_W = 8.6;

const GUIDE_Y_BOT = 152;
const GUIDE_Y_TOP = 182; // 機架總高度 182 mm
const FOLLOWER_FLANGE_TOP_Y = 107.5; // s = 0 時彈簧下緣所在高度
const SPRING_COIL_R = 8.6;
const SPRING_WIRE_R = 0.85;
const SPRING_TURNS = 7.5;
const SPRING_PATH_STEPS = 140;
const SPRING_RADIAL_STEPS = 32;

const RISE_RAD = (120 * Math.PI) / 180;
const HIGH_DWELL_END_RAD = (180 * Math.PI) / 180;
const RETURN_END_RAD = (300 * Math.PI) / 180;

export const meta = {
  version: 2,
  id: 'cam-follower',
  name: '盤形凸輪與直動從動件',
  units: 'mm',
  size: { x: BASE_W, y: GUIDE_Y_TOP, z: BASE_D },
  sizeTolerance: 0.02,
  sizeSource: '教學示意模型（基圓半徑 25 mm、升程 16 mm，尺寸為設計值）',
  sizeIgnores: ['cam', 'shaft', 'follower', 'roller', 'spring'],
  controls: [
    { key: 'angle', label: '凸輪轉角', min: 0, max: 360, step: 1, value: 0, unit: '°' }
  ],
  parts: [
    {
      key: 'frame',
      label: '機架與導槽',
      desc: '固定底座與上方中空導槽，支撐凸輪軸並引導從動桿只能上下直線移動。',
      ex: [0, 0, 0]
    },
    {
      key: 'cam',
      label: '凸輪',
      desc: '基圓半徑 25 mm、升程 16 mm 的盤形凸輪，旋轉時推動滾子上下升降。',
      ex: [0, 0, 46]
    },
    {
      key: 'shaft',
      label: '凸輪軸',
      desc: '穿過機架軸承座與凸輪中心的鋼軸，後方附有旋鈕帶動凸輪旋轉。',
      ex: [0, 0, -48], pin: [14.5, 2.6, -25.4]
    },
    {
      key: 'follower',
      label: '從動桿',
      desc: '在導槽內垂直往復滑動的方桿，下端軸銷安裝滾子並承接回復彈簧。',
      ex: [0, 158, 0]
    },
    {
      key: 'roller',
      label: '滾子',
      desc: '半徑 6 mm 的圓柱滾輪，緊貼凸輪表面滾動以減少滑動摩擦阻力。',
      ex: [0, 158, 34]
    },
    {
      key: 'spring',
      label: '回復彈簧',
      desc: '套在從動桿上的螺旋彈簧，受壓縮後提供彈力讓滾子隨時貼緊凸輪。',
      ex: [0, 82, 0], pin: [3, 38.9, 8.6]
    }
  ]
};

// 簡諧運動升程 s(theta) 與一階導數 ds/dtheta（theta 單位：弧度，[0, 2π)）
function evalShmMotion(theta) {
  const twoPi = Math.PI * 2;
  const a = ((theta % twoPi) + twoPi) % twoPi;

  if (a < RISE_RAD) {
    const u = (Math.PI * a) / RISE_RAD;
    return {
      s: (CAM_LIFT * 0.5) * (1 - Math.cos(u)),
      ds: ((CAM_LIFT * 0.5) * Math.PI / RISE_RAD) * Math.sin(u)
    };
  }
  if (a < HIGH_DWELL_END_RAD) {
    return { s: CAM_LIFT, ds: 0 };
  }
  if (a < RETURN_END_RAD) {
    const u = (Math.PI * (a - HIGH_DWELL_END_RAD)) / RISE_RAD;
    return {
      s: (CAM_LIFT * 0.5) * (1 + Math.cos(u)),
      ds: -((CAM_LIFT * 0.5) * Math.PI / RISE_RAD) * Math.sin(u)
    };
  }
  return { s: 0, ds: 0 };
}

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'cam-follower';

  // 建立圓角矩形路徑（置中於原點）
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

  // 1. 機架與導槽（frame）：底座、後方立柱、加強肋、中空軸承座、附視窗中空導槽
  function buildFrame() {
    const group = new THREE.Group();
    group.name = 'frame';

    const baseMat = new THREE.MeshStandardMaterial({
      color: COLORS.frameBase,
      roughness: 0.42,
      metalness: 0.72
    });
    const guideMat = new THREE.MeshStandardMaterial({
      color: COLORS.frameGuide,
      roughness: 0.36,
      metalness: 0.75
    });
    const bushingMat = new THREE.MeshStandardMaterial({
      color: COLORS.bushingBronze,
      roughness: 0.28,
      metalness: 0.85
    });
    const boltMat = new THREE.MeshStandardMaterial({
      color: COLORS.boltSilver,
      roughness: 0.28,
      metalness: 0.88
    });

    // 底座板（y = 0 ~ 12 mm，倒角補償後外框精確為 116 × 12 × 64 mm）
    const baseBevel = 0.4;
    const baseShape = createRoundedRectShape(BASE_W - baseBevel * 2, BASE_D - baseBevel * 2, 4);
    const cornerOffsets = [
      [-49, -23],
      [49, -23],
      [-49, 23],
      [49, 23]
    ];
    for (const [hx, hy] of cornerOffsets) {
      const hole = new THREE.Path();
      hole.absarc(hx, hy, 3.0, 0, Math.PI * 2, true);
      baseShape.holes.push(hole);
    }
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: BASE_H - baseBevel * 2,
      bevelEnabled: true,
      bevelThickness: baseBevel,
      bevelSize: baseBevel,
      bevelSegments: 2,
      curveSegments: 32
    });
    baseGeo.rotateX(-Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = baseBevel;
    group.add(baseMesh);

    // 後方立柱（z = -24 ~ -14 mm，y = 12 ~ 182 mm，附輕量化長圓視窗）
    const colShape = new THREE.Shape();
    colShape.moveTo(-42, 12);
    colShape.lineTo(42, 12);
    colShape.lineTo(42, 18);
    colShape.quadraticCurveTo(25, 34, 24, 56);
    colShape.lineTo(24, GUIDE_Y_TOP - 0.5); // 比導槽座頂面低 0.5，兩個頂面不重疊
    colShape.lineTo(-24, GUIDE_Y_TOP - 0.5);
    colShape.lineTo(-24, 56);
    colShape.quadraticCurveTo(-25, 34, -42, 18);
    colShape.closePath();

    // 立柱上方長圓鏤空視窗（避開下方軸承座與上方導槽座）
    const winHole = new THREE.Path();
    const wx = 9;
    const wyBot = 104;
    const wyTop = 136;
    winHole.moveTo(-wx, wyBot);
    winHole.absarc(0, wyBot, wx, Math.PI, 0, false);
    winHole.lineTo(wx, wyTop);
    winHole.absarc(0, wyTop, wx, 0, Math.PI, false);
    winHole.closePath();
    colShape.holes.push(winHole);
    // 凸輪軸要穿過立柱，留一個比軸承座外徑小、比銅套大的孔
    const shaftHole = new THREE.Path();
    shaftHole.absarc(0, CAM_CENTER_Y, 10, 0, Math.PI * 2, true);
    colShape.holes.push(shaftHole);

    const colGeo = new THREE.ExtrudeGeometry(colShape, {
      depth: 10,
      bevelEnabled: false,
      curveSegments: 36
    });
    const colMesh = new THREE.Mesh(colGeo, baseMat);
    colMesh.position.z = -24;
    group.add(colMesh);

    // 後側左右三角加強肋（避開中央凸輪軸手輪區域 x ∈ [-16, 16]）
    const gussetShape = new THREE.Shape();
    gussetShape.moveTo(0, 12);
    gussetShape.lineTo(6.5, 12);
    gussetShape.lineTo(6.5, 45);
    gussetShape.closePath();
    const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
      depth: 4,
      bevelEnabled: false
    });
    gussetGeo.rotateY(-Math.PI / 2); // 讓 +X 指向 -Z（從 -24 往 -30.5 延伸）
    for (const gx of [-21, 17]) {
      const gusset = new THREE.Mesh(gussetGeo, baseMat);
      gusset.position.set(gx + 4, 0, -24);
      group.add(gusset);
    }

    // 中空凸輪軸承座（z = -25 ~ -8 mm，內孔半徑 7.5 mm 鑲嵌銅套）
    const housingShape = new THREE.Shape();
    housingShape.absarc(0, 0, 13, 0, Math.PI * 2, false);
    const housingHole = new THREE.Path();
    housingHole.absarc(0, 0, 7.5, 0, Math.PI * 2, true);
    housingShape.holes.push(housingHole);

    const housingGeo = new THREE.ExtrudeGeometry(housingShape, {
      depth: 17,
      bevelEnabled: false,
      curveSegments: 40
    });
    const housingMesh = new THREE.Mesh(housingGeo, guideMat);
    housingMesh.position.set(0, CAM_CENTER_Y, -25);
    group.add(housingMesh);

    // 軸承座內側青銅襯套（真實中空內徑 6.04 mm，凸輪軸抽出後可見中空孔）
    const bushingShape = new THREE.Shape();
    bushingShape.absarc(0, 0, 7.5, 0, Math.PI * 2, false);
    const bushingHole = new THREE.Path();
    bushingHole.absarc(0, 0, SHAFT_R + 0.04, 0, Math.PI * 2, true);
    bushingShape.holes.push(bushingHole);

    const bushingGeo = new THREE.ExtrudeGeometry(bushingShape, {
      depth: 17.8,
      bevelEnabled: false,
      curveSegments: 40
    });
    const bushingMesh = new THREE.Mesh(bushingGeo, bushingMat);
    bushingMesh.position.set(0, CAM_CENTER_Y, -25.4);
    group.add(bushingMesh);

    // 軸承座前後襯套端面凸緣（外徑 9.2 mm，中空內徑 6.04 mm）
    const lipShape = new THREE.Shape();
    lipShape.absarc(0, 0, 9.2, 0, Math.PI * 2, false);
    const lipHole = new THREE.Path();
    lipHole.absarc(0, 0, SHAFT_R + 0.04, 0, Math.PI * 2, true);
    lipShape.holes.push(lipHole);
    const lipGeo = new THREE.ExtrudeGeometry(lipShape, {
      depth: 0.8,
      bevelEnabled: false,
      curveSegments: 40
    });
    for (const lz of [-25.4, -8.4]) {
      const lip = new THREE.Mesh(lipGeo, bushingMat);
      lip.position.set(0, CAM_CENTER_Y, lz);
      group.add(lip);
    }

    // 上方導槽座（y = 152 ~ 182 mm，z = -16 ~ +12 mm，內藏 10.4 × 10.9 mm 中空方槽）
    // XZ 平面中先以形狀座標 (x, y2d) 繪製，rotateX(-π/2) 後 z_world = -y2d
    const guideW = 32;
    const zBack2d = 16;   // 對應 z_world = -16
    const zFront2d = -12; // 對應 z_world = +12
    const boreHalfX = 5.2;
    const boreZBack2d = 7.2;  // 對應 z_world = -7.2
    const boreZFront2d = -3.7; // 對應 z_world = +3.7

    function makeClosedGuideFlange(height) {
      const s = new THREE.Shape();
      s.moveTo(-guideW / 2, zFront2d);
      s.lineTo(guideW / 2, zFront2d);
      s.lineTo(guideW / 2, zBack2d);
      s.lineTo(-guideW / 2, zBack2d);
      s.closePath();

      const bore = new THREE.Path();
      bore.moveTo(-boreHalfX, boreZFront2d);
      bore.lineTo(-boreHalfX, boreZBack2d);
      bore.lineTo(boreHalfX, boreZBack2d);
      bore.lineTo(boreHalfX, boreZFront2d);
      bore.closePath();
      s.holes.push(bore);

      const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return g;
    }

    // 導槽中段：前方開 6 mm 觀察槽（導槽視窗），方便學生看到內部從動桿升降
    const slotHalfX = 3.0;
    const midGuideShape = new THREE.Shape();
    midGuideShape.moveTo(-slotHalfX, zFront2d);
    midGuideShape.lineTo(-guideW / 2, zFront2d);
    midGuideShape.lineTo(-guideW / 2, zBack2d);
    midGuideShape.lineTo(guideW / 2, zBack2d);
    midGuideShape.lineTo(guideW / 2, zFront2d);
    midGuideShape.lineTo(slotHalfX, zFront2d);
    midGuideShape.lineTo(slotHalfX, boreZFront2d);
    midGuideShape.lineTo(boreHalfX, boreZFront2d);
    midGuideShape.lineTo(boreHalfX, boreZBack2d);
    midGuideShape.lineTo(-boreHalfX, boreZBack2d);
    midGuideShape.lineTo(-boreHalfX, boreZFront2d);
    midGuideShape.lineTo(-slotHalfX, boreZFront2d);
    midGuideShape.closePath();

    const midGuideGeo = new THREE.ExtrudeGeometry(midGuideShape, {
      depth: 20,
      bevelEnabled: false
    });
    midGuideGeo.rotateX(-Math.PI / 2);

    const botFlangeGeo = makeClosedGuideFlange(5);
    const botFlange = new THREE.Mesh(botFlangeGeo, guideMat);
    botFlange.position.y = GUIDE_Y_BOT;
    group.add(botFlange);

    const midGuide = new THREE.Mesh(midGuideGeo, guideMat);
    midGuide.position.y = GUIDE_Y_BOT + 5;
    group.add(midGuide);

    const topFlangeGeo = makeClosedGuideFlange(5);
    const topFlange = new THREE.Mesh(topFlangeGeo, guideMat);
    topFlange.position.y = GUIDE_Y_TOP - 5;
    group.add(topFlange);

    // 導槽前方裝飾固定內六角螺絲頭
    const boltGeo = new THREE.CylinderGeometry(1.6, 1.6, 1.2, 32);
    boltGeo.rotateX(Math.PI / 2);
    for (const bx of [-10.5, 10.5]) {
      for (const by of [GUIDE_Y_BOT + 2.5, GUIDE_Y_TOP - 2.5]) {
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(bx, by, 12.6);
        group.add(bolt);
      }
    }

    return group;
  }

  // 2. 凸輪（cam）：由滾子中心軌跡逐點求法線往內偏移滾子半徑，外緣加 0.35 mm 倒角並內縮補償
  function buildCam() {
    const group = new THREE.Group();
    group.name = 'cam';
    group.position.set(0, CAM_CENTER_Y, 0);

    const camMat = new THREE.MeshStandardMaterial({
      color: COLORS.camMetal,
      roughness: 0.26,
      metalness: 0.88
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: COLORS.camAccent,
      roughness: 0.32,
      metalness: 0.72
    });

    // 計算 360 點凸輪實際輪廓（逆時針繞行：local angle = π/2 + φ）
    const totalOffset = ROLLER_R + CAM_BEVEL; // 補償 ExtrudeGeometry bevelSize 外擴
    const camShape = new THREE.Shape();

    for (let i = 0; i < CAM_SEGMENTS; i++) {
      const phi = (i / CAM_SEGMENTS) * Math.PI * 2;
      const { s, ds } = evalShmMotion(phi);
      const rp = PRIME_R + s;
      const drp = ds;

      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);

      // 滾子中心軌跡 p(phi) 及其切向量 p'(phi)
      const px = -rp * sinPhi;
      const py = rp * cosPhi;
      const dpx = -drp * sinPhi - rp * cosPhi;
      const dpy = drp * cosPhi - rp * sinPhi;
      const len = Math.hypot(dpx, dpy);

      // 指向凸輪內部的單位法向量 (-dpy, dpx) / len
      const nx = -dpy / len;
      const ny = dpx / len;

      const cx = px + totalOffset * nx;
      const cy = py + totalOffset * ny;

      if (i === 0) {
        camShape.moveTo(cx, cy);
      } else {
        camShape.lineTo(cx, cy);
      }
    }
    camShape.closePath();

    // 中央軸孔（圓孔在 bevel 運算時會內縮 bevelSize，故半徑加上 CAM_BEVEL 補償）
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, SHAFT_R + CAM_BEVEL, 0, Math.PI * 2, true);
    camShape.holes.push(boreHole);

    const camGeo = new THREE.ExtrudeGeometry(camShape, {
      depth: CAM_BODY_DEPTH,
      bevelEnabled: true,
      bevelThickness: CAM_BEVEL,
      bevelSize: CAM_BEVEL,
      bevelSegments: 2,
      curveSegments: 64
    });
    const camMesh = new THREE.Mesh(camGeo, camMat);
    camMesh.position.z = -CAM_BODY_DEPTH / 2;
    group.add(camMesh);

    // 前側陽極藍色凸緣輪轂（中空套在凸輪軸外圍）
    const hubShape = new THREE.Shape();
    hubShape.absarc(0, 0, 11.2, 0, Math.PI * 2, false);
    const hubHole = new THREE.Path();
    hubHole.absarc(0, 0, SHAFT_R + 0.03, 0, Math.PI * 2, true);
    hubShape.holes.push(hubHole);

    const hubGeo = new THREE.ExtrudeGeometry(hubShape, {
      depth: 1.2,
      bevelEnabled: false,
      curveSegments: 40
    });
    const hubMesh = new THREE.Mesh(hubGeo, accentMat);
    hubMesh.position.z = 5.0;
    group.add(hubMesh);

    // 正面基圓（R = 25 mm）教學標示環與 0° 零點刻線
    const baseCircleGeo = new THREE.RingGeometry(CAM_BASE_R - 0.35, CAM_BASE_R, 64);
    const baseCircleMesh = new THREE.Mesh(baseCircleGeo, accentMat);
    baseCircleMesh.position.z = 5.08;
    group.add(baseCircleMesh);

    const zeroMarkGeo = new THREE.BoxGeometry(1.2, 11.0, 0.25);
    const zeroMark = new THREE.Mesh(zeroMarkGeo, accentMat);
    zeroMark.position.set(0, 17.5, 5.12);
    group.add(zeroMark);

    return group;
  }

  // 3. 凸輪軸（shaft）：鋼軸本體 + 後方止推壓花手輪 + 旋轉指示銷
  function buildShaft() {
    const group = new THREE.Group();
    group.name = 'shaft';
    group.position.set(0, CAM_CENTER_Y, 0);

    const steelMat = new THREE.MeshStandardMaterial({
      color: COLORS.shaftSteel,
      roughness: 0.25,
      metalness: 0.9
    });
    const knobMat = new THREE.MeshStandardMaterial({
      color: COLORS.knobPlastic,
      roughness: 0.65,
      metalness: 0.0
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: COLORS.knobCap,
      roughness: 0.45,
      metalness: 0.0
    });

    // 凸輪軸主軸心（旋轉成型含前端導角，z = -25 ~ +8.2 mm）
    const shaftProfile = [
      new THREE.Vector2(0, -25.0),
      new THREE.Vector2(SHAFT_R, -25.0),
      new THREE.Vector2(SHAFT_R, 7.5),
      new THREE.Vector2(SHAFT_R - 0.8, 8.2),
      new THREE.Vector2(0, 8.2)
    ];
    const shaftGeo = new THREE.LatheGeometry(shaftProfile, 48);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMesh = new THREE.Mesh(shaftGeo, steelMat);
    group.add(shaftMesh);

    // 後方滾花旋鈕（z = -31.8 ~ -25.0 mm，完全位於底座 Z 範圍 [-32, +32] 內）
    const knobProfile = [
      new THREE.Vector2(0, -31.8),
      new THREE.Vector2(14.0, -31.8),
      new THREE.Vector2(15.0, -31.0),
      new THREE.Vector2(15.0, -25.6),
      new THREE.Vector2(14.2, -25.0),
      new THREE.Vector2(0, -25.0)
    ];
    const knobGeo = new THREE.LatheGeometry(knobProfile, 48);
    knobGeo.rotateX(Math.PI / 2);
    const knobMesh = new THREE.Mesh(knobGeo, knobMat);
    group.add(knobMesh);

    // 旋鈕外圈 18 條防滑壓花肋條
    const ribGeo = new THREE.BoxGeometry(1.1, 1.1, 5.2);
    const ribCount = 18;
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, knobMat);
      rib.position.set(Math.cos(a) * 14.9, Math.sin(a) * 14.9, -28.3);
      rib.rotation.z = a;
      group.add(rib);
    }

    // 後方紅色轉角指示點（位於 12 點鐘方向，隨軸轉動方便辨識）
    const dotGeo = new THREE.CylinderGeometry(1.8, 1.8, 0.8, 32);
    dotGeo.rotateX(Math.PI / 2);
    const dotMesh = new THREE.Mesh(dotGeo, capMat);
    dotMesh.position.set(0, 10.5, -31.9);
    group.add(dotMesh);

    return group;
  }

  // 4. 從動桿（follower）：方桿本體 + 彈簧座凸緣 + 後側叉耳與懸臂滾子軸銷 + 頂端指示帽
  function buildFollower() {
    const group = new THREE.Group();
    group.name = 'follower';

    const stemMat = new THREE.MeshStandardMaterial({
      color: COLORS.followerSteel,
      roughness: 0.28,
      metalness: 0.88
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: COLORS.followerTip,
      roughness: 0.32,
      metalness: 0.75
    });

    const rollerY0 = CAM_CENTER_Y + PRIME_R; // 91 mm
    const zBack = -7.0;
    const zFront = 3.5;
    const zCenter = (zBack + zFront) / 2; // -1.75 mm（對應導槽孔中心）

    // 導槽內方桿本體（10 × 10.5 mm 倒角方桿，y = 107.5 ~ 188 mm）
    const stemBevel = 0.25;
    const stemShape = createRoundedRectShape(10 - stemBevel * 2, 10.5 - stemBevel * 2, 0.8);
    const stemGeo = new THREE.ExtrudeGeometry(stemShape, {
      depth: 80.5 - stemBevel * 2,
      bevelEnabled: true,
      bevelThickness: stemBevel,
      bevelSize: stemBevel,
      bevelSegments: 2,
      curveSegments: 32
    });
    stemGeo.rotateX(-Math.PI / 2);
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.position.set(0, FOLLOWER_FLANGE_TOP_Y + stemBevel, zCenter);
    group.add(stemMesh);

    // 彈簧承座凸緣（外徑 20 mm，y = 104 ~ 107.5 mm，倒角圓盤）
    const flangeProfile = [
      new THREE.Vector2(0, 104.0),
      new THREE.Vector2(9.6, 104.0),
      new THREE.Vector2(10.0, 104.5),
      new THREE.Vector2(10.0, 107.0),
      new THREE.Vector2(9.6, FOLLOWER_FLANGE_TOP_Y),
      new THREE.Vector2(0, FOLLOWER_FLANGE_TOP_Y)
    ];
    const flangeGeo = new THREE.LatheGeometry(flangeProfile, 40);
    const flangeMesh = new THREE.Mesh(flangeGeo, stemMat);
    group.add(flangeMesh);

    // 下端後側滾子支架耳（y = 86 ~ 104 mm，z = -7.0 ~ -4.5 mm，避開滾子空間）
    const earShape = new THREE.Shape();
    earShape.moveTo(-5, rollerY0);
    earShape.absarc(0, rollerY0, 5, Math.PI, 0, false);
    earShape.lineTo(5, 104);
    earShape.lineTo(-5, 104);
    earShape.closePath();

    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 2.5,
      bevelEnabled: false,
      curveSegments: 32
    });
    const earMesh = new THREE.Mesh(earGeo, stemMat);
    earMesh.position.z = -7.0;
    group.add(earMesh);

    // 懸臂滾子軸銷（z = -4.5 ~ +4.5 mm，穿過滾子中空軸孔）
    const pinProfile = [
      new THREE.Vector2(0, -4.5),
      new THREE.Vector2(ROLLER_PIN_R, -4.5),
      new THREE.Vector2(ROLLER_PIN_R, 4.35),
      new THREE.Vector2(ROLLER_PIN_R - 0.35, 4.65),
      new THREE.Vector2(0, 4.65)
    ];
    const pinGeo = new THREE.LatheGeometry(pinProfile, 36);
    pinGeo.rotateX(Math.PI / 2);
    const pinMesh = new THREE.Mesh(pinGeo, stemMat);
    pinMesh.position.set(0, rollerY0, 0);
    group.add(pinMesh);

    // 頂端行程指示帽（陽極橘，y = 188 ~ 192 mm）
    const capGeo = new THREE.BoxGeometry(11.6, 4.0, 11.6);
    const capMesh = new THREE.Mesh(capGeo, tipMat);
    capMesh.position.set(0, 190.0, zCenter);
    group.add(capMesh);

    return group;
  }

  // 5. 滾子（roller）：半徑 6 mm 中空鋼製滾輪 + 內側青銅襯套 + 轉動標示點
  function buildRoller() {
    const group = new THREE.Group();
    group.name = 'roller';

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, CAM_CENTER_Y + PRIME_R, 0);
    group.add(wheelGroup);

    const outerMat = new THREE.MeshStandardMaterial({
      color: COLORS.rollerSteel,
      roughness: 0.25,
      metalness: 0.92
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: COLORS.rollerCore,
      roughness: 0.3,
      metalness: 0.86
    });

    const halfW = ROLLER_W / 2;

    // 外圈軸承鋼滾輪（外徑 6.0 mm，內徑 4.0 mm，兩端微倒角，中空不遮擋）
    const tireProfile = [
      new THREE.Vector2(4.0, -halfW),
      new THREE.Vector2(ROLLER_R - 0.25, -halfW),
      new THREE.Vector2(ROLLER_R, -halfW + 0.25),
      new THREE.Vector2(ROLLER_R, halfW - 0.25),
      new THREE.Vector2(ROLLER_R - 0.25, halfW),
      new THREE.Vector2(4.0, halfW),
      new THREE.Vector2(4.0, -halfW)
    ];
    const tireGeo = new THREE.LatheGeometry(tireProfile, 48);
    tireGeo.rotateX(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeo, outerMat);
    wheelGroup.add(tireMesh);

    // 內圈青銅軸襯（外徑 4.0 mm，中空內徑 2.52 mm 配合滾子軸銷）
    const sleeveShape = new THREE.Shape();
    sleeveShape.absarc(0, 0, 4.0, 0, Math.PI * 2, false);
    const sleeveHole = new THREE.Path();
    sleeveHole.absarc(0, 0, ROLLER_BORE_R, 0, Math.PI * 2, true);
    sleeveShape.holes.push(sleeveHole);

    const sleeveGeo = new THREE.ExtrudeGeometry(sleeveShape, {
      depth: ROLLER_W - 0.2,
      bevelEnabled: false,
      curveSegments: 36
    });
    const sleeveMesh = new THREE.Mesh(sleeveGeo, innerMat);
    sleeveMesh.position.z = -(ROLLER_W - 0.2) / 2;
    wheelGroup.add(sleeveMesh);

    // 前側面 4 顆轉動視覺標記（方便觀察滾子自轉）
    const markerGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.2, 32);
    markerGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const marker = new THREE.Mesh(markerGeo, innerMat);
      marker.position.set(Math.cos(a) * 5.0, Math.sin(a) * 5.0, halfW + 0.05);
      wheelGroup.add(marker);
    }

    return { group, wheelGroup };
  }

  // 6. 回復彈簧（spring）：單一預先配置之螺旋管 BufferGeometry，隨長度即時重算頂點而不壓扁線徑
  function buildSpring() {
    const group = new THREE.Group();
    group.name = 'spring';

    const springMat = new THREE.MeshStandardMaterial({
      color: COLORS.springSteel,
      roughness: 0.3,
      metalness: 0.85
    });

    const pSteps = SPRING_PATH_STEPS;
    const sSteps = SPRING_RADIAL_STEPS;
    const ringVerts = sSteps + 1;
    const tubeVerts = (pSteps + 1) * ringVerts;
    const totalVerts = tubeVerts + 2; // 含起終端面中心頂點

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const indices = [];

    for (let i = 0; i < pSteps; i++) {
      for (let j = 0; j < sSteps; j++) {
        const a = i * ringVerts + j;
        const b = a + 1;
        const c = (i + 1) * ringVerts + j + 1;
        const d = (i + 1) * ringVerts + j;
        indices.push(a, b, c, a, c, d);
      }
    }

    const startCenterIdx = tubeVerts;
    const endCenterIdx = tubeVerts + 1;
    for (let j = 0; j < sSteps; j++) {
      indices.push(startCenterIdx, j + 1, j);
      const lastBase = pSteps * ringVerts;
      indices.push(endCenterIdx, lastBase + j, lastBase + j + 1);
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    const normAttr = new THREE.BufferAttribute(normals, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('normal', normAttr);
    geo.setIndex(indices);

    const mesh = new THREE.Mesh(geo, springMat);
    group.add(mesh);

    // 依目標壓縮長度（mm）原地更新螺旋線頂點與法向量（維持圓形線徑）
    function updateLength(length) {
      const safeLen = Math.max(SPRING_WIRE_R * 4, length);
      const flatU = 0.5 / SPRING_TURNS; // 首尾各半圈貼平座面
      const activeSpan = 1 - 2 * flatU;
      const totalAngle = Math.PI * 2 * SPRING_TURNS;
      const riseSpan = safeLen - SPRING_WIRE_R * 2;

      for (let i = 0; i <= pSteps; i++) {
        const u = i / pSteps;
        const psi = totalAngle * u;
        const cosPsi = Math.cos(psi);
        const sinPsi = Math.sin(psi);

        let yc;
        let dycDu;
        if (u <= flatU) {
          yc = SPRING_WIRE_R;
          dycDu = 0;
        } else if (u >= 1 - flatU) {
          yc = safeLen - SPRING_WIRE_R;
          dycDu = 0;
        } else {
          const frac = (u - flatU) / activeSpan;
          yc = SPRING_WIRE_R + riseSpan * frac;
          dycDu = riseSpan / activeSpan;
        }

        const cx = SPRING_COIL_R * cosPsi;
        const cy = yc;
        const cz = SPRING_COIL_R * sinPsi;

        // 切向量 T = d(center)/du
        let tx = -SPRING_COIL_R * totalAngle * sinPsi;
        let ty = dycDu;
        let tz = SPRING_COIL_R * totalAngle * cosPsi;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tx /= tLen;
        ty /= tLen;
        tz /= tLen;

        // 朝內徑向輔助向量 R = (-cosPsi, 0, -sinPsi)，與 T 正交化求出 (N, B)
        const rx = -cosPsi;
        const rz = -sinPsi;

        // B = normalize(T × R)
        let bx = -ty * rz;
        let by = tz * rx - tx * rz;
        let bz = ty * rx;
        const bLen = Math.hypot(bx, by, bz) || 1;
        bx /= bLen;
        by /= bLen;
        bz /= bLen;

        // N = B × T（確保 (N, B, T) 為右手正交基底）
        const nx = by * tz - bz * ty;
        const ny = bz * tx - bx * tz;
        const nz = bx * ty - by * tx;

        for (let j = 0; j <= sSteps; j++) {
          const theta = (j / sSteps) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          const outX = cosT * nx + sinT * bx;
          const outY = cosT * ny + sinT * by;
          const outZ = cosT * nz + sinT * bz;

          const vIdx = (i * ringVerts + j) * 3;
          positions[vIdx] = cx + SPRING_WIRE_R * outX;
          positions[vIdx + 1] = cy + SPRING_WIRE_R * outY;
          positions[vIdx + 2] = cz + SPRING_WIRE_R * outZ;

          normals[vIdx] = outX;
          normals[vIdx + 1] = outY;
          normals[vIdx + 2] = outZ;
        }

        // 更新端蓋中心點
        if (i === 0 || i === pSteps) {
          const capIdx = (i === 0 ? startCenterIdx : endCenterIdx) * 3;
          const sign = i === 0 ? -1 : 1;
          positions[capIdx] = cx;
          positions[capIdx + 1] = cy;
          positions[capIdx + 2] = cz;
          normals[capIdx] = sign * tx;
          normals[capIdx + 1] = sign * ty;
          normals[capIdx + 2] = sign * tz;
        }
      }

      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    }

    updateLength(GUIDE_Y_BOT - FOLLOWER_FLANGE_TOP_Y);
    return { group, updateLength };
  }

  const frame = buildFrame();
  const cam = buildCam();
  const shaft = buildShaft();
  const follower = buildFollower();
  const { group: roller, wheelGroup: rollerWheel } = buildRoller();
  const { group: spring, updateLength: updateSpringLength } = buildSpring();

  root.add(frame, cam, shaft, follower, roller, spring);

  const parts = {
    frame,
    cam,
    shaft,
    follower,
    roller,
    spring
  };

  // 記錄各材質原始自發光參數，供 highlight() 安全還原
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

  function applyCamAngle(deg) {
    const theta = (deg * Math.PI) / 180;
    const { s } = evalShmMotion(theta);

    // 凸輪與凸輪軸繞 +Z 軸順時針旋轉，對應從動件沿 +Y 方向往復運動
    cam.rotation.z = -theta;
    shaft.rotation.z = -theta;

    follower.position.y = s;
    roller.position.y = s;
    rollerWheel.rotation.z = (theta * CAM_BASE_R) / ROLLER_R;

    const springBottomY = FOLLOWER_FLANGE_TOP_Y + s;
    spring.position.y = springBottomY;
    updateSpringLength(GUIDE_Y_BOT - springBottomY);
  }

  function set(key, value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    if (key === 'angle') {
      applyCamAngle(num);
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

  // 套用預設凸輪轉角
  set('angle', meta.controls[0].value);

  return {
    root,
    parts,
    set,
    highlight,
    dispose
  };
}
