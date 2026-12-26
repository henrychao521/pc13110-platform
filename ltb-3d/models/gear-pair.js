// 正齒輪嚙合組 3D 模型（單位：mm，Y 朝上，正面朝 +Z，底面在 y = 0）

const COLORS = {
  basePlastic: 0x2b3340,
  boltSilver: 0xc2cad3,
  bushingBronze: 0xc68b45,
  pinionBrass: 0xd4a64a,
  gearSteel: 0x8fa0b2,
  shaftSteel: 0xc8d0d8,
  slotDark: 0x3b4452,
  highlightEmissive: 0x3877b8
};

// 齒輪與組裝幾何常數（mm）
const MODULE = 2;
const PRESSURE_ANGLE_DEG = 20;
const Z1 = 20;
const Z2 = 40;
const FACE_WIDTH = 10;
const CENTER_DISTANCE = (MODULE * (Z1 + Z2)) / 2; // 60 mm

const PINION_X = -40; // 左側主動輪軸心（-40 - 22 = -62）
const GEAR_X = PINION_X + CENTER_DISTANCE; // +20 mm（+20 + 42 = +62）
const AXIS_Y = 58; // 軸心高度，使大齒輪頂端位於 y = 58 + 42 = 100 mm

const BASE_W = 128;
const BASE_H = 10;
const BASE_D = 40;
const BASE_BEVEL = 0.6;

const BRACKET_Z_BACK = -13;
const BRACKET_Z_FRONT = 1;
const BRACKET_DEPTH = BRACKET_Z_FRONT - BRACKET_Z_BACK; // 14 mm

const SHAFT_RADIUS = 5.0;
const BORE_RADIUS = 5.0;
const BUSHING_BORE_RADIUS = 5.05;
const GEAR_Z_START = BRACKET_Z_FRONT + 1.5; // +2.5 mm，後方留 1.5 mm 輪轂貼合支架
const GEAR_Z_FRONT_HUB = GEAR_Z_START + FACE_WIDTH + 0.5; // +13.0 mm

export const meta = {
  version: 2,
  id: 'gear-pair',
  name: '正齒輪嚙合組',
  units: 'mm',
  size: { x: 128, y: 100, z: 40 },
  sizeTolerance: 0.02,
  sizeSource: '教學示意模型（模數 2、20 齒與 40 齒，尺寸為設計值）',
  sizeIgnores: [],
  controls: [
    { key: 'angle', label: '主動輪轉角', min: 0, max: 720, step: 1, value: 0, unit: '°' }
  ],
  parts: [
    {
      key: 'base',
      label: '底座支架',
      desc: '固定兩根轉軸並維持 60 mm 中心距的底座與軸承座。',
      ex: [0, 0, 0], pin: [54.9, 11, 12.1]
    },
    {
      key: 'pinion',
      label: '主動齒輪',
      desc: '20 齒小齒輪，帶動右方大齒輪以二分之一轉速反向旋轉。',
      ex: [0, 0, 24], pin: [-2.1, 4.5, 12.8]
    },
    {
      key: 'gear',
      label: '從動齒輪',
      desc: '40 齒大齒輪，與小齒輪嚙合，每轉一圈需主動輪轉兩圈。',
      ex: [0, 0, 42], pin: [6.9, 10.4, 13]
    },
    {
      key: 'shaft1',
      label: '主動軸',
      desc: '穿過左側軸承座與主動齒輪的鋼軸，用來傳遞輸入轉動。',
      ex: [0, 0, 74]
    },
    {
      key: 'shaft2',
      label: '從動軸',
      desc: '穿過右側軸承座與從動齒輪的鋼軸，負責輸出減速後的轉動。',
      ex: [0, 0, 74]
    }
  ]
};

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'gear-pair';

  // 建立置中圓角矩形路徑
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

  // 建立中空圓環路徑（供輪轂與軸承襯套使用）
  function createAnnulusShape(outerRadius, innerRadius) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    return shape;
  }

  // 依漸開線公式計算標準正齒輪外輪廓（含齒根圓、基圓以上漸開線齒腹與齒頂圓）
  function createInvoluteGearShape(teeth, moduleVal, pressureDeg) {
    const rPitch = (moduleVal * teeth) / 2;
    const alpha = (pressureDeg * Math.PI) / 180;
    const rBase = rPitch * Math.cos(alpha);
    const rAdd = rPitch + moduleVal;
    const rRoot = rPitch - 1.25 * moduleVal;

    const invAt = (rk) => {
      const cosAk = Math.min(1, rBase / rk);
      const ak = Math.acos(cosAk);
      return Math.tan(ak) - ak;
    };

    const invAlpha = Math.tan(alpha) - alpha;
    const thetaBaseHalf = Math.PI / (2 * teeth) + invAlpha;
    const pitchStep = (2 * Math.PI) / teeth;
    const invTip = invAt(rAdd);
    const involuteSteps = 8;
    const tipSegments = 4;
    const rootSegments = 3;

    const shape = new THREE.Shape();

    for (let i = 0; i < teeth; i++) {
      const thetaC = i * pitchStep;
      const thetaRightBase = thetaC - thetaBaseHalf;
      const thetaLeftBase = thetaC + thetaBaseHalf;
      const thetaRightTip = thetaRightBase + invTip;
      const thetaLeftTip = thetaLeftBase - invTip;

      const startX = rRoot * Math.cos(thetaRightBase);
      const startY = rRoot * Math.sin(thetaRightBase);
      if (i === 0) {
        shape.moveTo(startX, startY);
      } else {
        shape.lineTo(startX, startY);
      }

      // 右側漸開線齒腹（由基圓至齒頂圓）
      for (let k = 0; k <= involuteSteps; k++) {
        const rk = rBase + ((rAdd - rBase) * k) / involuteSteps;
        const ang = thetaRightBase + invAt(rk);
        shape.lineTo(rk * Math.cos(ang), rk * Math.sin(ang));
      }

      // 齒頂圓弧（含正中央頂點，確保垂直尺寸精確）
      for (let k = 1; k <= tipSegments; k++) {
        const ang = thetaRightTip + ((thetaLeftTip - thetaRightTip) * k) / tipSegments;
        shape.lineTo(rAdd * Math.cos(ang), rAdd * Math.sin(ang));
      }

      // 左側漸開線齒腹（由齒頂圓至基圓）
      for (let k = 1; k <= involuteSteps; k++) {
        const rk = rAdd - ((rAdd - rBase) * k) / involuteSteps;
        const ang = thetaLeftBase - invAt(rk);
        shape.lineTo(rk * Math.cos(ang), rk * Math.sin(ang));
      }

      // 齒根圓弧銜接下一齒
      const nextRightBase = (i + 1) * pitchStep - thetaBaseHalf;
      for (let k = 0; k <= rootSegments; k++) {
        const ang = thetaLeftBase + ((nextRightBase - thetaLeftBase) * k) / rootSegments;
        shape.lineTo(rRoot * Math.cos(ang), rRoot * Math.sin(ang));
      }
    }

    shape.closePath();
    return shape;
  }

  // 1. 底座支架（base）：底板、四角固定螺栓、兩座含孔軸承座、銅襯套與後方補強肋
  function buildBase() {
    const group = new THREE.Group();
    group.name = 'base';

    const baseMat = new THREE.MeshStandardMaterial({
      color: COLORS.basePlastic,
      roughness: 0.55,
      metalness: 0
    });
    const boltMat = new THREE.MeshStandardMaterial({
      color: COLORS.boltSilver,
      roughness: 0.3,
      metalness: 0.85
    });
    const bushingMat = new THREE.MeshStandardMaterial({
      color: COLORS.bushingBronze,
      roughness: 0.28,
      metalness: 0.88
    });

    // 底板（128 × 10 × 40 mm，底面貼齊 y = 0）
    const plateShape = createRoundedRectShape(
      BASE_W - 2 * BASE_BEVEL,
      BASE_D - 2 * BASE_BEVEL,
      4.0 - BASE_BEVEL
    );
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: BASE_H - 2 * BASE_BEVEL,
      bevelEnabled: true,
      bevelThickness: BASE_BEVEL,
      bevelSize: BASE_BEVEL,
      bevelSegments: 2,
      curveSegments: 32
    });
    plateGeo.rotateX(-Math.PI / 2);
    const plateMesh = new THREE.Mesh(plateGeo, baseMat);
    plateMesh.position.y = BASE_BEVEL;
    group.add(plateMesh);

    // 四角定位螺栓
    const boltGeo = new THREE.CylinderGeometry(2.2, 2.2, 1.0, 32);
    const boltCoords = [
      [-56, -13],
      [56, -13],
      [-56, 13],
      [56, 13]
    ];
    for (const [bx, bz] of boltCoords) {
      const bolt = new THREE.Mesh(boltGeo, boltMat);
      bolt.position.set(bx, BASE_H + 0.5, bz);
      group.add(bolt);
    }

    // 兩座直立軸承座支架、青銅襯套與後方三角形補強肋
    const bracketSpecs = [
      { x: PINION_X, footHalfW: 15, bossR: 11 },
      { x: GEAR_X, footHalfW: 16, bossR: 12 }
    ];

    const bushingShape = createAnnulusShape(6.8, BUSHING_BORE_RADIUS);
    const bushingGeo = new THREE.ExtrudeGeometry(bushingShape, {
      depth: BRACKET_DEPTH + 0.2,
      bevelEnabled: false,
      curveSegments: 32
    });

    const ribShape = new THREE.Shape();
    ribShape.moveTo(0, BASE_H - 0.2);
    ribShape.lineTo(7.0, BASE_H - 0.2);
    ribShape.lineTo(0, 44);
    ribShape.closePath();
    const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
      depth: 6,
      bevelEnabled: false
    });
    ribGeo.rotateY(Math.PI / 2);

    for (const spec of bracketSpecs) {
      const bracketShape = new THREE.Shape();
      bracketShape.moveTo(-spec.footHalfW, BASE_H - 0.5);
      bracketShape.lineTo(spec.footHalfW, BASE_H - 0.5);
      bracketShape.lineTo(spec.footHalfW, BASE_H + 6);
      bracketShape.lineTo(spec.bossR, AXIS_Y);
      bracketShape.absarc(0, AXIS_Y, spec.bossR, 0, Math.PI, false);
      bracketShape.lineTo(-spec.footHalfW, BASE_H + 6);
      bracketShape.closePath();

      const boreHole = new THREE.Path();
      boreHole.absarc(0, AXIS_Y, 6.8, 0, Math.PI * 2, true); // 孔徑等於襯套外徑，內壁與端面才不會和支架疊在同一面
      bracketShape.holes.push(boreHole);

      const bracketGeo = new THREE.ExtrudeGeometry(bracketShape, {
        depth: BRACKET_DEPTH,
        bevelEnabled: false,
        curveSegments: 32
      });
      const bracketMesh = new THREE.Mesh(bracketGeo, baseMat);
      bracketMesh.position.set(spec.x, 0, BRACKET_Z_BACK);
      group.add(bracketMesh);

      // 軸承孔內鑲青銅襯套（前端齊平 z = +1 mm，後端微凸 0.2 mm）
      const bushingMesh = new THREE.Mesh(bushingGeo, bushingMat);
      bushingMesh.position.set(spec.x, AXIS_Y, BRACKET_Z_BACK - 0.2);
      group.add(bushingMesh);

      // 支架後方補強肋（位於 z = -20 ~ -13 mm）
      const ribMesh = new THREE.Mesh(ribGeo, baseMat);
      ribMesh.position.set(spec.x - 3, 0, BRACKET_Z_BACK);
      group.add(ribMesh);
    }

    return group;
  }

  // 2. 主動齒輪（pinion）：20 齒黃銅漸開線小齒輪，含軸孔與前後輪轂
  function buildPinion() {
    const group = new THREE.Group();
    group.name = 'pinion';
    group.position.set(PINION_X, AXIS_Y, 0);

    const pinionMat = new THREE.MeshStandardMaterial({
      color: COLORS.pinionBrass,
      roughness: 0.28,
      metalness: 0.85
    });

    // 漸開線齒輪主體（齒寬 10 mm，z = +2.5 ~ +12.5 mm）
    const bodyShape = createInvoluteGearShape(Z1, MODULE, PRESSURE_ANGLE_DEG);
    const boreHole = new THREE.Path();
    boreHole.absarc(0, 0, BORE_RADIUS, 0, Math.PI * 2, true);
    bodyShape.holes.push(boreHole);

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: FACE_WIDTH,
      bevelEnabled: false,
      curveSegments: 32
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, pinionMat);
    bodyMesh.position.z = GEAR_Z_START;
    group.add(bodyMesh);

    // 後方輪轂凸台（z = +1.0 ~ +2.5 mm，貼齊軸承座前端面）
    const rearHubGeo = new THREE.ExtrudeGeometry(createAnnulusShape(10.5, BORE_RADIUS), {
      depth: 1.5,
      bevelEnabled: false,
      curveSegments: 32
    });
    const rearHub = new THREE.Mesh(rearHubGeo, pinionMat);
    rearHub.position.z = BRACKET_Z_FRONT;
    group.add(rearHub);

    // 前方輪轂凸台（z = +12.5 ~ +13.0 mm，貼齊軸端檔頭）
    const frontHubGeo = new THREE.ExtrudeGeometry(createAnnulusShape(9.5, BORE_RADIUS), {
      depth: 0.5,
      bevelEnabled: false,
      curveSegments: 32
    });
    const frontHub = new THREE.Mesh(frontHubGeo, pinionMat);
    frontHub.position.z = GEAR_Z_START + FACE_WIDTH;
    group.add(frontHub);

    return group;
  }

  // 3. 從動齒輪（gear）：40 齒鋼製漸開線大齒輪，含輪緣、減重孔幅板與輪轂
  function buildGear() {
    const group = new THREE.Group();
    group.name = 'gear';
    group.position.set(GEAR_X, AXIS_Y, 0);

    const gearMat = new THREE.MeshStandardMaterial({
      color: COLORS.gearSteel,
      roughness: 0.3,
      metalness: 0.85
    });

    // 外齒輪緣（齒寬 10 mm，內徑 32 mm）
    const rimShape = createInvoluteGearShape(Z2, MODULE, PRESSURE_ANGLE_DEG);
    const rimInnerHole = new THREE.Path();
    rimInnerHole.absarc(0, 0, 32.0, 0, Math.PI * 2, true);
    rimShape.holes.push(rimInnerHole);

    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: FACE_WIDTH,
      bevelEnabled: false,
      curveSegments: 32
    });
    const rimMesh = new THREE.Mesh(rimGeo, gearMat);
    rimMesh.position.z = GEAR_Z_START;
    group.add(rimMesh);

    // 中間減重幅板（厚度 6 mm，含 5 個圓形減重孔）
    const webShape = new THREE.Shape();
    webShape.absarc(0, 0, 32.1, 0, Math.PI * 2, false);
    const webBore = new THREE.Path();
    webBore.absarc(0, 0, BORE_RADIUS, 0, Math.PI * 2, true);
    webShape.holes.push(webBore);

    const lighteningCount = 5;
    const lighteningOrbitR = 22.5;
    const lighteningHoleR = 5.5;
    for (let i = 0; i < lighteningCount; i++) {
      const ang = (i * Math.PI * 2) / lighteningCount;
      const hole = new THREE.Path();
      hole.absarc(
        lighteningOrbitR * Math.cos(ang),
        lighteningOrbitR * Math.sin(ang),
        lighteningHoleR,
        0,
        Math.PI * 2,
        true
      );
      webShape.holes.push(hole);
    }

    const webGeo = new THREE.ExtrudeGeometry(webShape, {
      depth: 6.0,
      bevelEnabled: false,
      curveSegments: 32
    });
    const webMesh = new THREE.Mesh(webGeo, gearMat);
    webMesh.position.z = GEAR_Z_START + (FACE_WIDTH - 6.0) / 2;
    group.add(webMesh);

    // 中央輪轂（z = +1.0 ~ +13.0 mm，後方貼齊支架、前方貼齊軸端檔頭）
    const hubGeo = new THREE.ExtrudeGeometry(createAnnulusShape(12.5, BORE_RADIUS), {
      depth: GEAR_Z_FRONT_HUB - BRACKET_Z_FRONT,
      bevelEnabled: false,
      curveSegments: 32
    });
    const hubMesh = new THREE.Mesh(hubGeo, gearMat);
    hubMesh.position.z = BRACKET_Z_FRONT;
    group.add(hubMesh);

    return group;
  }

  // 4 & 5. 轉軸共用建構器（含倒角軸端、階梯檔頭與轉動指示槽）
  function buildShaft(name, xPos, capRadius) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(xPos, AXIS_Y, 0);

    const shaftMat = new THREE.MeshStandardMaterial({
      color: COLORS.shaftSteel,
      roughness: 0.25,
      metalness: 0.9
    });
    const slotMat = new THREE.MeshStandardMaterial({
      color: COLORS.slotDark,
      roughness: 0.42,
      metalness: 0.72
    });

    // 迴轉成型軸體（繞 Y 軸生成後轉為朝向 +Z）
    const profile = [
      new THREE.Vector2(0.0, -14.0),
      new THREE.Vector2(4.3, -14.0),
      new THREE.Vector2(SHAFT_RADIUS, -13.3),
      new THREE.Vector2(SHAFT_RADIUS, GEAR_Z_FRONT_HUB),
      new THREE.Vector2(capRadius, GEAR_Z_FRONT_HUB),
      new THREE.Vector2(capRadius, GEAR_Z_FRONT_HUB + 3.0),
      new THREE.Vector2(capRadius - 0.5, GEAR_Z_FRONT_HUB + 3.5),
      new THREE.Vector2(0.0, GEAR_Z_FRONT_HUB + 3.5)
    ];
    const shaftGeo = new THREE.LatheGeometry(profile, 40);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
    group.add(shaftMesh);

    // 軸端一字指示條（方便觀察兩軸轉速與轉向差異）
    const indicatorGeo = new THREE.BoxGeometry(capRadius * 1.3, 1.4, 0.4);
    const indicatorMesh = new THREE.Mesh(indicatorGeo, slotMat);
    indicatorMesh.position.z = GEAR_Z_FRONT_HUB + 3.7;
    group.add(indicatorMesh);

    return group;
  }

  const base = buildBase();
  const pinion = buildPinion();
  const gear = buildGear();
  const shaft1 = buildShaft('shaft1', PINION_X, 7.5);
  const shaft2 = buildShaft('shaft2', GEAR_X, 8.0);

  root.add(base, pinion, gear, shaft1, shaft2);

  const parts = {
    base,
    pinion,
    gear,
    shaft1,
    shaft2
  };

  // 記錄所有材質原始自發光屬性，供 highlight() 安全還原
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

  function set(key, value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return;

    if (key === 'angle') {
      const rad = (num * Math.PI) / 180;
      const ratio = Z1 / Z2; // 0.5
      // 主動輪初始偏移半齒距，使齒槽正對從動輪之齒，旋轉時保持零穿透嚙合
      pinion.rotation.z = rad - Math.PI / Z1;
      gear.rotation.z = -rad * ratio;
      shaft1.rotation.z = rad;
      shaft2.rotation.z = -rad * ratio;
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

  // 套用預設控制值
  set('angle', meta.controls[0].value);

  return {
    root,
    parts,
    set,
    highlight,
    dispose
  };
}
