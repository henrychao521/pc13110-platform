// 5 mm 紅光發光二極體 (LED) 3D 拆解模型（單位：mm，Y 朝上，正面朝 +Z，底面在 y = 0）

const COLORS = {
  lensRed: 0xd91820,
  lensEmissive: 0xb81018,
  chipBase: 0x3b2c2a,
  chipBody: 0xe62e25,
  chipEmissive: 0xff3b28,
  goldWire: 0xf0c24b,
  leadSilver: 0xcfd6de,
  cupReflector: 0xe4eaef,
  highlightEmissive: 0x3877b8
};

// 器材主要尺寸與幾何常數（mm）
const LENS_BASE_Y = 27.0;
const LENS_H = 8.6;
const TOTAL_H = LENS_BASE_Y + LENS_H; // 35.6 mm

const FLANGE_H = 1.0;
const FLANGE_BEVEL = 0.03;
const FLANGE_SHAPE_R = 2.88;     // 含倒角後外半徑 2.91 mm（寬 5.82 mm）
const FLANGE_SHAPE_FLAT = -2.77; // 含倒角後負極切平處 x = -2.80 mm
const FLANGE_SHAPE_HOLE = 1.98;  // 含倒角後內孔半徑 1.95 mm

const BODY_OUTER_R = 2.5;        // 圓柱主體直徑 5.0 mm
const BODY_INNER_R = 1.95;       // 中空內壁半徑
const DOME_CENTER_Y = 33.1;      // 33.1 + 2.5 = 35.6 mm
const INNER_DOME_CENTER_Y = 32.75;

const PIN_W = 0.5;
const PIN_PITCH = 2.54;
const PIN_TIP_H = 0.4;
const CATHODE_X = -PIN_PITCH / 2; // -1.27 mm
const ANODE_X = PIN_PITCH / 2;    // +1.27 mm
const CATHODE_LEN = 25.4;
const CATHODE_BOTTOM_Y = LENS_BASE_Y - CATHODE_LEN; // 1.6 mm
const ANODE_BOTTOM_Y = 0.0;

const CUP_BASE_Y = 29.75;
const CUP_FLOOR_Y = 30.25;
const CUP_RIM_Y = 30.85;
const ANODE_TOP_Y = 30.55;
const ANODE_PAD_X = 1.22;

const CHIP_W = 0.5;
const CHIP_PAD_Y = 30.49;

export const meta = {
  id: 'led-5mm',
  version: 2,
  name: '5 mm 紅光發光二極體 (LED)',
  units: 'mm',
  size: { x: 5.8, y: 35.6, z: 5.8 },
  sizeTolerance: 0.02,
  sizeSource: '5 mm LED 常見規格書尺寸（直徑 5.0、殼高 8.6、腳距 2.54 mm）；晶片放大示意',
  sizeIgnores: [],
  controls: [
    { key: 'on', label: '通電發光', min: 0, max: 1, step: 1, value: 1, unit: '' }
  ],
  parts: [
    {
      key: 'lens',
      label: '透明外殼',
      desc: '紅色透明環氧樹脂圓頂外殼，能聚光並保護內部結構，底部平邊標示負極。',
      ex: [0, 14, 0]
    },
    {
      key: 'wire',
      label: '金線',
      desc: '極細的黃金導線，將發光晶片上表面與正極支架連接，負責導入電流。',
      ex: [0, 7.5, 0]
    },
    {
      key: 'chip',
      label: '發光晶片',
      desc: '位於反射杯中央的半導體晶片，通電後會發出紅光（本模型略為放大示意）。',
      ex: [0, 4.5, 0]
    },
    {
      key: 'cathode',
      label: '負極支架與接腳',
      desc: '左側較短的金屬接腳，頂端帶有碗狀反射杯用來承載發光晶片並集中光線。',
      ex: [0, 0, 0]
    },
    {
      key: 'anode',
      label: '正極支架與接腳',
      desc: '右側較長的金屬接腳，頂端支架較小，透過金線把正極電流送到晶片上方。',
      ex: [4.5, 0, 0]
    }
  ]
};

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'led-5mm';

  // 共用金屬接腳建構函式（方形截面 0.5 × 0.5 mm 接腳本體與底部四稜錐尖端）
  function createPinGroup(xPos, bottomY, topY, material) {
    const pinGroup = new THREE.Group();
    const shaftLen = topY - (bottomY + PIN_TIP_H);

    const shaftGeo = new THREE.BoxGeometry(PIN_W, shaftLen, PIN_W);
    const shaftMesh = new THREE.Mesh(shaftGeo, material);
    shaftMesh.position.set(xPos, bottomY + PIN_TIP_H + shaftLen / 2, 0);
    pinGroup.add(shaftMesh);

    const tipGeo = new THREE.ConeGeometry(PIN_W * 0.5 * Math.SQRT2, PIN_TIP_H, 4);
    tipGeo.rotateY(Math.PI / 4);
    tipGeo.rotateX(Math.PI);
    const tipMesh = new THREE.Mesh(tipGeo, material);
    tipMesh.position.set(xPos, bottomY + PIN_TIP_H / 2, 0);
    pinGroup.add(tipMesh);

    return pinGroup;
  }

  // 1. 透明外殼（lens）：中空底部切平凸緣 + 中空圓柱體與聚光半球頂蓋
  function buildLens() {
    const group = new THREE.Group();
    group.name = 'lens';

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: COLORS.lensRed,
      roughness: 0.12,
      metalness: 0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.FrontSide
    });

    // 底部凸緣（負極 -X 側切平，中央開孔使外殼真正中空）
    const theta = Math.acos(FLANGE_SHAPE_FLAT / FLANGE_SHAPE_R);
    const flatZ = FLANGE_SHAPE_R * Math.sin(theta);
    const flangeShape = new THREE.Shape();
    flangeShape.moveTo(FLANGE_SHAPE_FLAT, -flatZ);
    flangeShape.absarc(0, 0, FLANGE_SHAPE_R, -theta, theta, false);
    flangeShape.lineTo(FLANGE_SHAPE_FLAT, -flatZ);

    const flangeHole = new THREE.Path();
    flangeHole.absarc(0, 0, FLANGE_SHAPE_HOLE, 0, Math.PI * 2, true);
    flangeShape.holes.push(flangeHole);

    const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
      depth: FLANGE_H - 2 * FLANGE_BEVEL,
      bevelEnabled: true,
      bevelThickness: FLANGE_BEVEL,
      bevelSize: FLANGE_BEVEL,
      bevelSegments: 3,
      curveSegments: 64
    });
    flangeGeo.rotateX(-Math.PI / 2);
    const flangeMesh = new THREE.Mesh(flangeGeo, lensMat);
    flangeMesh.position.y = LENS_BASE_Y + FLANGE_BEVEL;
    group.add(flangeMesh);

    // 圓柱主體與頂部半球形透鏡（由下往上畫外壁、再由上往下畫內腔壁，法線皆朝向殼體外側）
    const domeSegs = 32;
    const profile = [
      new THREE.Vector2(BODY_INNER_R, LENS_BASE_Y + FLANGE_H),
      new THREE.Vector2(BODY_OUTER_R, LENS_BASE_Y + FLANGE_H)
    ];

    for (let i = 0; i <= domeSegs; i++) {
      const a = (i / domeSegs) * (Math.PI / 2);
      profile.push(
        new THREE.Vector2(
          BODY_OUTER_R * Math.cos(a),
          DOME_CENTER_Y + BODY_OUTER_R * Math.sin(a)
        )
      );
    }

    for (let i = domeSegs; i >= 0; i--) {
      const a = (i / domeSegs) * (Math.PI / 2);
      profile.push(
        new THREE.Vector2(
          BODY_INNER_R * Math.cos(a),
          INNER_DOME_CENTER_Y + BODY_INNER_R * Math.sin(a)
        )
      );
    }

    profile.push(new THREE.Vector2(BODY_INNER_R, LENS_BASE_Y + FLANGE_H));

    const bodyGeo = new THREE.LatheGeometry(profile, 64);
    const bodyMesh = new THREE.Mesh(bodyGeo, lensMat);
    group.add(bodyMesh);

    return { group, lensMat };
  }

  // 2. 金線（wire）：連接晶片上表面金墊與正極支架頂端的小弧形金線
  function buildWire() {
    const group = new THREE.Group();
    group.name = 'wire';

    const wireMat = new THREE.MeshStandardMaterial({
      color: COLORS.goldWire,
      roughness: 0.25,
      metalness: 0.92
    });

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, CHIP_PAD_Y, 0.0),
      new THREE.Vector3(0.02, 30.95, 0.0),
      new THREE.Vector3(0.45, 31.35, 0.0),
      new THREE.Vector3(1.04, 31.05, 0.0),
      new THREE.Vector3(ANODE_PAD_X, ANODE_TOP_Y, 0.0)
    ]);

    const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.04, 32, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, wireMat);
    group.add(tubeMesh);

    // 晶片端金球銲點與正極端楔形銲點
    const ballGeo = new THREE.SphereGeometry(0.055, 32, 16);
    const ballMesh = new THREE.Mesh(ballGeo, wireMat);
    ballMesh.position.set(0.0, CHIP_PAD_Y + 0.01, 0.0);
    group.add(ballMesh);

    const wedgeGeo = new THREE.SphereGeometry(0.055, 32, 16);
    wedgeGeo.scale(1.3, 0.65, 1.0);
    const wedgeMesh = new THREE.Mesh(wedgeGeo, wireMat);
    wedgeMesh.position.set(ANODE_PAD_X, ANODE_TOP_Y + 0.015, 0.0);
    group.add(wedgeMesh);

    return group;
  }

  // 3. 發光晶片（chip）：放置於反射杯底部的半導體發光晶片（略為放大至 0.5 mm 示意）
  function buildChip() {
    const group = new THREE.Group();
    group.name = 'chip';

    const chipBaseMat = new THREE.MeshStandardMaterial({
      color: COLORS.chipBase,
      roughness: 0.55,
      metalness: 0
    });
    const chipEmitMat = new THREE.MeshStandardMaterial({
      color: COLORS.chipBody,
      roughness: 0.32,
      metalness: 0
    });
    const chipPadMat = new THREE.MeshStandardMaterial({
      color: COLORS.goldWire,
      roughness: 0.25,
      metalness: 0.92
    });

    // 底部晶粒基底
    const baseH = 0.05;
    const baseGeo = new THREE.BoxGeometry(CHIP_W, baseH, CHIP_W);
    const baseMesh = new THREE.Mesh(baseGeo, chipBaseMat);
    baseMesh.position.set(0, CUP_FLOOR_Y + baseH / 2, 0);
    group.add(baseMesh);

    // 上層主動發光區
    const bodyH = 0.17;
    const bodyGeo = new THREE.BoxGeometry(CHIP_W, bodyH, CHIP_W);
    const bodyMesh = new THREE.Mesh(bodyGeo, chipEmitMat);
    bodyMesh.position.set(0, CUP_FLOOR_Y + baseH + bodyH / 2, 0);
    group.add(bodyMesh);

    // 晶片頂面中央金線接合電極墊
    const padH = 0.025;
    const padGeo = new THREE.CylinderGeometry(0.085, 0.085, padH, 32);
    const padMesh = new THREE.Mesh(padGeo, chipPadMat);
    padMesh.position.set(0, CUP_FLOOR_Y + baseH + bodyH + padH / 2, 0);
    group.add(padMesh);

    return { group, chipEmitMat };
  }

  // 4. 負極支架與接腳（cathode）：較短接腳 + 內折支架臂 + 碗狀聚光反射杯
  function buildCathode() {
    const group = new THREE.Group();
    group.name = 'cathode';

    const leadMat = new THREE.MeshStandardMaterial({
      color: COLORS.leadSilver,
      roughness: 0.28,
      metalness: 0.88
    });
    const cupMat = new THREE.MeshStandardMaterial({
      color: COLORS.cupReflector,
      roughness: 0.25,
      metalness: 0.92
    });

    // 下方較短接腳（25.4 mm）
    const pin = createPinGroup(CATHODE_X, CATHODE_BOTTOM_Y, LENS_BASE_Y, leadMat);
    group.add(pin);

    // 殼內斜向支架臂（與接腳無縫銜接並支撐中央反射杯）
    const stemShape = new THREE.Shape();
    stemShape.moveTo(-1.49, LENS_BASE_Y - 0.17);
    stemShape.lineTo(-1.05, LENS_BASE_Y - 0.17);
    stemShape.lineTo(-0.88, 28.0);
    stemShape.lineTo(0.26, 29.15);
    stemShape.lineTo(0.42, 29.82);
    stemShape.lineTo(-0.42, 29.82);
    stemShape.lineTo(-0.72, 29.15);
    stemShape.lineTo(-1.49, 28.0);
    stemShape.closePath();

    const stemGeo = new THREE.ExtrudeGeometry(stemShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 32
    });
    const stemMesh = new THREE.Mesh(stemGeo, leadMat);
    stemMesh.position.z = -0.22;
    group.add(stemMesh);

    // 中央碗狀反射杯（真正凹入的錐面杯腔）
    const cupProfile = [
      new THREE.Vector2(0.0, CUP_BASE_Y),
      new THREE.Vector2(0.45, CUP_BASE_Y),
      new THREE.Vector2(0.85, CUP_RIM_Y),
      new THREE.Vector2(0.72, CUP_RIM_Y),
      new THREE.Vector2(0.38, CUP_FLOOR_Y),
      new THREE.Vector2(0.0, CUP_FLOOR_Y)
    ];
    const cupGeo = new THREE.LatheGeometry(cupProfile, 48);
    const cupMesh = new THREE.Mesh(cupGeo, cupMat);
    group.add(cupMesh);

    return group;
  }

  // 5. 正極支架與接腳（anode）：較長接腳 + 殼內小尺寸銲線柱
  function buildAnode() {
    const group = new THREE.Group();
    group.name = 'anode';

    const leadMat = new THREE.MeshStandardMaterial({
      color: COLORS.leadSilver,
      roughness: 0.28,
      metalness: 0.88
    });

    // 下方較長接腳（27.0 mm，底面位於 y = 0）
    const pin = createPinGroup(ANODE_X, ANODE_BOTTOM_Y, LENS_BASE_Y, leadMat);
    group.add(pin);

    // 殼內正極金屬支架柱（尺寸小於反射杯，頂端供金線接合）
    const postShape = new THREE.Shape();
    postShape.moveTo(1.05, LENS_BASE_Y - 0.17);
    postShape.lineTo(1.49, LENS_BASE_Y - 0.17);
    postShape.lineTo(1.47, 28.0);
    postShape.lineTo(1.44, ANODE_TOP_Y - 0.03);
    postShape.lineTo(1.0, ANODE_TOP_Y - 0.03);
    postShape.lineTo(1.03, 28.0);
    postShape.closePath();

    const postGeo = new THREE.ExtrudeGeometry(postShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 32
    });
    const postMesh = new THREE.Mesh(postGeo, leadMat);
    postMesh.position.z = -0.22;
    group.add(postMesh);

    return group;
  }

  const { group: lens, lensMat } = buildLens();
  const wire = buildWire();
  const { group: chip, chipEmitMat } = buildChip();
  const cathode = buildCathode();
  const anode = buildAnode();

  root.add(lens, wire, chip, cathode, anode);

  const parts = {
    lens,
    wire,
    chip,
    cathode,
    anode
  };

  // 記錄各材質初始發光參數，避免通電狀態與高亮顯示互相干擾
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

  let isLit = true;
  let highlightedKey = null;

  function applyEmissiveState() {
    for (const [mat, orig] of originalEmissive.entries()) {
      mat.emissive.setHex(orig.hex);
      mat.emissiveIntensity = orig.intensity;
    }

    if (isLit) {
      chipEmitMat.emissive.setHex(COLORS.chipEmissive);
      chipEmitMat.emissiveIntensity = 1.6;
      lensMat.emissive.setHex(COLORS.lensEmissive);
      lensMat.emissiveIntensity = 0.55;
    } else {
      chipEmitMat.emissive.setHex(0x000000);
      chipEmitMat.emissiveIntensity = 0;
      lensMat.emissive.setHex(0x000000);
      lensMat.emissiveIntensity = 0;
    }

    if (highlightedKey && parts[highlightedKey]) {
      parts[highlightedKey].traverse((obj) => {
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
  }

  function set(key, value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return;

    if (key === 'on') {
      isLit = num >= 0.5;
      applyEmissiveState();
    }
  }

  function highlight(key) {
    highlightedKey = key != null && parts[key] ? key : null;
    applyEmissiveState();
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

  // 套用預設通電發光狀態
  set('on', meta.controls[0].value);

  return {
    root,
    parts,
    set,
    highlight,
    dispose
  };
}
