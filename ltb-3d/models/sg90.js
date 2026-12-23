/**
 * TowerPro SG90 9g 微型伺服馬達 3D 模型模組
 * 單位：mm，座標系：Y 軸朝上、底面位於 y = 0、X/Z 置中、正面朝 +Z
 */

const COLORS = {
  housingFront: 0x0b42b8,
  housingBack: 0x093596,
  housingSeam: 0x082c7d,
  housingEmissive: 0x031138,
  nylonWhite: 0xf4f6f9,
  gearNylon: 0xe6ecf5,
  steel: 0xc2cbd6,
  motorCan: 0x7b8899,
  darkMetal: 0x2c3440,
  pcbGreen: 0x16523e,
  icBlack: 0x1b1d22,
  wireBrown: 0x5c3018,
  wireRed: 0xcf2626,
  wireOrange: 0xf06d18,
  connectorBlack: 0x1b1d22,
  socketDark: 0x07080a,
  crimpContact: 0xc9bfa3,
  highlightEmissive: 0x38bdf8
};

export const meta = {
  id: 'sg90',
  name: 'SG90 微型伺服馬達',
  units: 'mm',
  size: { x: 22.2, y: 31, z: 11.8 },
  sizeTolerance: 0.02,
  sizeSource: 'TowerPro SG90 規格書轉載（約 22.2 × 11.8 × 31 mm）；固定耳與排線為估計',
  sizeIgnores: ['tabs', 'cable', 'connector', 'horn'],
  controls: [
    { key: 'angle', label: '擺臂角度', min: 0, max: 180, step: 1, value: 90, unit: '°' }
  ],
  parts: [
    { key: 'housing', ex: [0, 0, 0], label: '外殼', desc: '半透明藍色塑膠上下殼與齒輪箱蓋，保護內部齒輪與電路。' },
    { key: 'tabs', ex: [0, 0, 0], label: '固定耳', desc: '兩側帶螺絲孔的安裝凸耳，用於將伺服馬達鎖固在機構上。' },
    { key: 'gears', ex: [0, 30, 0], label: '內部齒輪與馬達', desc: '直流馬達、多級減速齒輪組、電位器與控制電路板。' },
    { key: 'shaft', ex: [0, 40, 0], label: '輸出軸', desc: '帶細齒紋的白色輸出軸心，將扭力傳遞給擺臂。' },
    { key: 'horn', ex: [0, 54, 0], label: '擺臂', desc: '可拆卸的白色單臂轉盤，帶多孔位以便連接連桿。' },
    { key: 'cable', ex: [0, 0, 0], label: '三色排線', desc: '棕（地線）、紅（電源）、橙（訊號）三芯扁平控制線。' },
    { key: 'connector', ex: [10, 0, 0], label: '杜邦接頭', desc: '標準 2.54 mm 間距的三針黑色母頭，用來連接控制板。' }
  ]
};

// ---------------------------------------------------------------------------
// 幾何建立輔助函式
// ---------------------------------------------------------------------------

/** 建立圓角矩形 2D 輪廓（置於 XY 平面並以原點為中心） */
function createRoundedRectShape(THREE, width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** 建立正齒輪幾何（擠出後旋轉至 Y 軸朝上，底面位於 y = 0） */
function createSpurGearGeometry(THREE, teeth, outerR, rootR, thickness, boreR = 0) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.64;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  if (boreR > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 4
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** 建立頂部齒輪箱鎖孔狀凸頂輪廓 */
function createGearDomeShape(THREE, shaftX) {
  const x1 = shaftX;
  const r1 = 5.55;
  const x2 = -0.15;
  const r2 = 2.85;
  const d = x2 - x1;
  const cosAlpha = (r1 - r2) / d;
  const theta = Math.acos(cosAlpha);

  const shape = new THREE.Shape();
  shape.absarc(x1, 0, r1, theta, Math.PI * 2 - theta, false);
  shape.lineTo(x2 + r2 * Math.cos(theta), -r2 * Math.sin(theta));
  shape.absarc(x2, 0, r2, -theta, theta, false);
  shape.closePath();
  return shape;
}

/** 建立單側安裝固定耳（包含中央 U 型槽與兩側螺絲孔） */
function createMountingTabGeometry(THREE, bodyW, sideSign) {
  const len = 5.0;
  const halfW = bodyW / 2;
  const rCorner = 0.75;
  const slotR = 1.05;
  const slotCenter = 3.0;

  const s = new THREE.Shape();
  s.moveTo(0, -halfW);
  s.lineTo(len - rCorner, -halfW);
  s.quadraticCurveTo(len, -halfW, len, -halfW + rCorner);
  s.lineTo(len, -slotR);
  s.lineTo(slotCenter, -slotR);
  s.absarc(slotCenter, 0, slotR, -Math.PI / 2, Math.PI / 2, true);
  s.lineTo(len, slotR);
  s.lineTo(len, halfW - rCorner);
  s.quadraticCurveTo(len, halfW, len - rCorner, halfW);
  s.lineTo(0, halfW);
  s.closePath();

  for (const hz of [-3.55, 3.55]) {
    const hole = new THREE.Path();
    hole.absarc(2.55, hz, 0.82, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.5,
    bevelEnabled: false,
    curveSegments: 12
  });
  geo.rotateX(-Math.PI / 2);
  if (sideSign < 0) {
    geo.rotateY(Math.PI);
  }
  return geo;
}

/** 建立單臂漸縮擺臂（含 5 個連桿孔，沿 +X 延伸） */
function createHornArmGeometry(THREE) {
  const rBase = 3.1;
  const rTip = 1.85;
  const tipX = 14.5;
  const theta = Math.asin((rBase - rTip) / tipX);

  const armShape = new THREE.Shape();
  armShape.absarc(0, 0, rBase, Math.PI / 2 - theta, (Math.PI * 3) / 2 + theta, false);
  armShape.lineTo(tipX + rTip * Math.sin(theta), -rTip * Math.cos(theta));
  armShape.absarc(tipX, 0, rTip, -Math.PI / 2 + theta, Math.PI / 2 - theta, false);
  armShape.closePath();

  for (const hx of [5.4, 7.6, 9.8, 12.0, 14.2]) {
    const hole = new THREE.Path();
    hole.absarc(hx, 0, 0.48, 0, Math.PI * 2, true);
    armShape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(armShape, {
    depth: 1.36,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 16
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** 平滑過渡函數（用於排線進接頭前的間距展開） */
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// 主建構函式
// ---------------------------------------------------------------------------

export function build(THREE) {
  const root = new THREE.Group();
  root.name = 'SG90_Micro_Servo';

  // 追蹤所有幾何與材質以便正確高亮與釋放資源
  const geometries = [];
  const materials = [];
  const materialDefaults = new Map();
  const partMaterials = {
    housing: [],
    tabs: [],
    gears: [],
    shaft: [],
    horn: [],
    cable: [],
    connector: []
  };

  function trackGeo(geo) {
    geometries.push(geo);
    return geo;
  }

  function createMat(partKey, MatClass, params) {
    const mat = new MatClass(params);
    materials.push(mat);
    partMaterials[partKey].push(mat);
    materialDefaults.set(mat, {
      emissiveHex: mat.emissive ? mat.emissive.getHex() : 0x000000,
      emissiveIntensity: typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 1
    });
    return mat;
  }

  // 主要規格尺寸（單位：mm）
  const BODY_L = 22.2;
  const BODY_W = 11.8;
  const SHAFT_X = -5.2; // 距離 -X 端面約 5.9 mm（-11.1 + 5.9 = -5.2）

  // -------------------------------------------------------------------------
  // 各零件專屬材質（不跨零件共用，確保 highlight 只加亮單一零件）
  // -------------------------------------------------------------------------
  function createTranslucentBluePair(partKey) {
    const front = createMat(partKey, THREE.MeshPhysicalMaterial, {
      color: COLORS.housingFront,
      emissive: COLORS.housingEmissive,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
      ior: 1.49,
      transparent: true,
      opacity: 0.62,
      side: THREE.FrontSide,
      depthWrite: true
    });
    const back = createMat(partKey, THREE.MeshPhysicalMaterial, {
      color: COLORS.housingBack,
      roughness: 0.24,
      metalness: 0.04,
      transparent: true,
      opacity: 0.28,
      side: THREE.BackSide,
      depthWrite: false
    });
    return { front, back };
  }

  function buildTranslucentShell(geo, matPair, name, pos = [0, 0, 0]) {
    const grp = new THREE.Group();
    grp.name = name;
    grp.position.set(pos[0], pos[1], pos[2]);

    const backMesh = new THREE.Mesh(geo, matPair.back);
    backMesh.renderOrder = 0;
    grp.add(backMesh);

    const frontMesh = new THREE.Mesh(geo, matPair.front);
    frontMesh.renderOrder = 2;
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    grp.add(frontMesh);

    return grp;
  }

  // -------------------------------------------------------------------------
  // 1. housing：半透明藍色外殼（下蓋、中段、上蓋、齒輪凸頂與鎖固螺絲）
  // -------------------------------------------------------------------------
  const housingGroup = new THREE.Group();
  housingGroup.name = 'Part_Housing';
  root.add(housingGroup);

  const housingBlueMats = createTranslucentBluePair('housing');
  const housingSeamMat = createMat('housing', THREE.MeshPhysicalMaterial, {
    color: COLORS.housingSeam,
    roughness: 0.26,
    metalness: 0.04,
    transparent: true,
    opacity: 0.78,
    depthWrite: true
  });
  const housingScrewMat = createMat('housing', THREE.MeshStandardMaterial, {
    color: COLORS.steel,
    roughness: 0.28,
    metalness: 0.85
  });

  // 扣除 bevelSize 使外殼長寬精確貼合 22.2 × 11.8 mm
  const bevelOuter = 0.1;
  const beveledProfile = createRoundedRectShape(
    THREE,
    BODY_L - bevelOuter * 2,
    BODY_W - bevelOuter * 2,
    0.68
  );
  const straightProfile = createRoundedRectShape(THREE, BODY_L, BODY_W, 0.72);

  // 下蓋：底面留 0.15 mm 給底部螺絲頭貼齊 y = 0（y = 0.15 .. 4.15）
  const lowerCapGeo = trackGeo(new THREE.ExtrudeGeometry(beveledProfile, {
    depth: 3.76,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: bevelOuter,
    bevelSegments: 2,
    curveSegments: 8
  }));
  lowerCapGeo.rotateX(-Math.PI / 2);
  housingGroup.add(buildTranslucentShell(lowerCapGeo, housingBlueMats, 'Housing_LowerCap', [0, 0.27, 0]));

  // 下結合縫
  const seamGeo = trackGeo(new THREE.BoxGeometry(BODY_L - 0.35, 0.18, BODY_W - 0.35));
  const lowerSeam = new THREE.Mesh(seamGeo, housingSeamMat);
  lowerSeam.position.set(0, 4.18, 0);
  lowerSeam.renderOrder = 2;
  housingGroup.add(lowerSeam);

  // 中段主體（y = 4.22 .. 15.45）
  const midBodyGeo = trackGeo(new THREE.ExtrudeGeometry(straightProfile, {
    depth: 11.23,
    bevelEnabled: false,
    curveSegments: 8
  }));
  midBodyGeo.rotateX(-Math.PI / 2);
  housingGroup.add(buildTranslucentShell(midBodyGeo, housingBlueMats, 'Housing_MiddleBody', [0, 4.22, 0]));

  // 上結合縫（對齊固定耳底面 y = 15.5）
  const upperSeam = new THREE.Mesh(seamGeo, housingSeamMat);
  upperSeam.position.set(0, 15.48, 0);
  upperSeam.renderOrder = 2;
  housingGroup.add(upperSeam);

  // 上蓋齒輪箱本體（y = 15.5 .. 23.5）
  const upperCaseGeo = trackGeo(new THREE.ExtrudeGeometry(beveledProfile, {
    depth: 7.8,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: bevelOuter,
    bevelSegments: 2,
    curveSegments: 8
  }));
  upperCaseGeo.rotateX(-Math.PI / 2);
  housingGroup.add(buildTranslucentShell(upperCaseGeo, housingBlueMats, 'Housing_UpperCase', [0, 15.6, 0]));

  // 頂部 +X 側模壓凹框與頂針圓環痕
  const topRecessShape = createRoundedRectShape(THREE, 8.6, 9.2, 0.4);
  topRecessShape.holes.push(createRoundedRectShape(THREE, 7.7, 8.3, 0.3));
  const topRecessGeo = trackGeo(new THREE.ExtrudeGeometry(topRecessShape, {
    depth: 0.12,
    bevelEnabled: false
  }));
  topRecessGeo.rotateX(-Math.PI / 2);
  const topRecess = new THREE.Mesh(topRecessGeo, housingSeamMat);
  topRecess.position.set(5.6, 23.46, 0);
  topRecess.renderOrder = 2;
  housingGroup.add(topRecess);

  const pinRingGeo = trackGeo(new THREE.RingGeometry(0.45, 0.72, 16));
  const topPinMark = new THREE.Mesh(pinRingGeo, housingSeamMat);
  topPinMark.rotation.x = -Math.PI / 2;
  topPinMark.position.set(5.5, 23.53, 0);
  topPinMark.renderOrder = 2;
  housingGroup.add(topPinMark);

  // 齒輪箱鎖孔狀凸頂（y = 23.5 .. 27.4）
  const domeGeo = trackGeo(new THREE.ExtrudeGeometry(createGearDomeShape(THREE, SHAFT_X), {
    depth: 3.55,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.16,
    bevelSegments: 2,
    curveSegments: 24
  }));
  domeGeo.rotateX(-Math.PI / 2);
  housingGroup.add(buildTranslucentShell(domeGeo, housingBlueMats, 'Housing_GearDome', [0, 23.68, 0]));

  // 輸出軸承領圈（y = 27.3 .. 28.45）
  const collarShape = new THREE.Shape();
  collarShape.absarc(0, 0, 3.05, 0, Math.PI * 2, false);
  const collarHole = new THREE.Path();
  collarHole.absarc(0, 0, 2.42, 0, Math.PI * 2, true);
  collarShape.holes.push(collarHole);

  const collarGeo = trackGeo(new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 24
  }));
  collarGeo.rotateX(-Math.PI / 2);
  housingGroup.add(buildTranslucentShell(collarGeo, housingBlueMats, 'Housing_OutputCollar', [SHAFT_X, 27.42, 0]));

  const lobePin = new THREE.Mesh(pinRingGeo, housingSeamMat);
  lobePin.rotation.x = -Math.PI / 2;
  lobePin.position.set(-0.15, 27.43, 0);
  lobePin.renderOrder = 2;
  housingGroup.add(lobePin);

  // 四角長穿心螺絲與底部半球頭（底部螺絲頭貼齊 y = 0）
  const cornerCoords = [
    [-9.8, -4.6],
    [-9.8, 4.6],
    [9.8, -4.6],
    [9.8, 4.6]
  ];
  const tieRodGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 17.6, 10));
  const screwHeadGeo = trackGeo(new THREE.SphereGeometry(0.9, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));

  for (const [cx, cz] of cornerCoords) {
    const rod = new THREE.Mesh(tieRodGeo, housingScrewMat);
    rod.position.set(cx, 9.2, cz);
    rod.renderOrder = 1;
    housingGroup.add(rod);

    const head = new THREE.Mesh(screwHeadGeo, housingScrewMat);
    head.rotation.x = Math.PI;
    head.scale.set(1, 0.55, 1);
    head.position.set(cx, 0.495, cz); // 0.495 - 0.9 * 0.55 = 0.0
    head.castShadow = true;
    housingGroup.add(head);
  }

  // +X 端面底部出線護套槽（遠離輸出軸的一端，齊平端面維持 22.2 mm 外框）
  const grommetGeo = trackGeo(new THREE.BoxGeometry(0.6, 1.8, 4.4));
  const grommet = new THREE.Mesh(grommetGeo, housingSeamMat);
  grommet.position.set(BODY_L / 2 - 0.3, 1.8, 0);
  grommet.renderOrder = 2;
  housingGroup.add(grommet);

  // -------------------------------------------------------------------------
  // 2. tabs：兩側固定耳（總長 32.2 mm，厚 2.5 mm，頂面位於 y = 18.0 mm）
  // -------------------------------------------------------------------------
  const tabsGroup = new THREE.Group();
  tabsGroup.name = 'Part_Tabs';
  root.add(tabsGroup);

  const tabsBlueMats = createTranslucentBluePair('tabs');
  const tabYBottom = 15.5; // 上表面位於 15.5 + 2.5 = 18.0 mm

  const leftTabGeo = trackGeo(createMountingTabGeometry(THREE, BODY_W, -1));
  tabsGroup.add(buildTranslucentShell(leftTabGeo, tabsBlueMats, 'Tab_Left', [-BODY_L / 2, tabYBottom, 0]));

  const rightTabGeo = trackGeo(createMountingTabGeometry(THREE, BODY_W, 1));
  tabsGroup.add(buildTranslucentShell(rightTabGeo, tabsBlueMats, 'Tab_Right', [BODY_L / 2, tabYBottom, 0]));

  // -------------------------------------------------------------------------
  // 3. gears：內部齒輪、直流馬達、電位器與控制電路板
  // -------------------------------------------------------------------------
  const gearsGroup = new THREE.Group();
  gearsGroup.name = 'Part_Gears';
  root.add(gearsGroup);

  const gearNylonMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.gearNylon,
    roughness: 0.48,
    metalness: 0.02
  });
  const motorCanMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.motorCan,
    roughness: 0.36,
    metalness: 0.78
  });
  const darkMetalMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.darkMetal,
    roughness: 0.45,
    metalness: 0.6
  });
  const gearSteelMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.steel,
    roughness: 0.28,
    metalness: 0.85
  });
  const pcbMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.pcbGreen,
    roughness: 0.65,
    metalness: 0.1
  });
  const icMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.icBlack,
    roughness: 0.56,
    metalness: 0.06
  });

  // 輸出端上下主齒輪（透過藍色凸頂隱約可見齒紋）
  const outGearTop = new THREE.Mesh(
    trackGeo(createSpurGearGeometry(THREE, 28, 4.75, 4.2, 3.1, 1.4)),
    gearNylonMat
  );
  outGearTop.position.set(SHAFT_X, 23.8, 0);
  outGearTop.renderOrder = 1;
  gearsGroup.add(outGearTop);

  const outGearBot = new THREE.Mesh(
    trackGeo(createSpurGearGeometry(THREE, 28, 4.65, 4.1, 2.8, 1.4)),
    gearNylonMat
  );
  outGearBot.position.set(SHAFT_X, 20.0, 0);
  outGearBot.renderOrder = 1;
  gearsGroup.add(outGearBot);

  // 中間雙聯減速齒輪
  const midGearUpper = new THREE.Mesh(
    trackGeo(createSpurGearGeometry(THREE, 18, 2.45, 2.05, 4.2, 0.6)),
    gearNylonMat
  );
  midGearUpper.position.set(-0.2, 18.8, 0);
  midGearUpper.renderOrder = 1;
  gearsGroup.add(midGearUpper);

  const midGearLower = new THREE.Mesh(
    trackGeo(createSpurGearGeometry(THREE, 24, 3.75, 3.25, 1.9, 0.6)),
    gearNylonMat
  );
  midGearLower.position.set(-0.2, 16.9, 0);
  midGearLower.renderOrder = 1;
  gearsGroup.add(midGearLower);

  // 第三級減速齒輪
  const thirdGear = new THREE.Mesh(
    trackGeo(createSpurGearGeometry(THREE, 22, 3.3, 2.85, 2.0, 0.6)),
    gearNylonMat
  );
  thirdGear.position.set(3.5, 16.7, 0);
  thirdGear.renderOrder = 1;
  gearsGroup.add(thirdGear);

  // 馬達主動小齒輪與轉軸
  const motorPinion = new THREE.Mesh(
    trackGeo(createSpurGearGeometry(THREE, 10, 1.12, 0.85, 3.2, 0.45)),
    darkMetalMat
  );
  motorPinion.position.set(6.2, 16.9, 0);
  motorPinion.renderOrder = 1;
  gearsGroup.add(motorPinion);

  const motorShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 5.2, 10)),
    gearSteelMat
  );
  motorShaft.position.set(6.2, 18.6, 0);
  motorShaft.renderOrder = 1;
  gearsGroup.add(motorShaft);

  // 直流馬達本體（位於 +X 平頂區下方）
  const motorCan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 10.6, 20)),
    motorCanMat
  );
  motorCan.position.set(5.8, 10.2, 0);
  motorCan.renderOrder = 1;
  gearsGroup.add(motorCan);

  const motorBell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.95, 3.75, 1.1, 18)),
    darkMetalMat
  );
  motorBell.position.set(5.8, 4.7, 0);
  motorBell.renderOrder = 1;
  gearsGroup.add(motorBell);

  // 回授電位器（位於輸出軸正下方）
  const potBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.55, 3.55, 8.6, 18)),
    darkMetalMat
  );
  potBody.position.set(SHAFT_X, 10.1, 0);
  potBody.renderOrder = 1;
  gearsGroup.add(potBody);

  // 底部控制電路板與 IC 晶片
  const pcbBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(17.8, 0.85, 8.8)),
    pcbMat
  );
  pcbBoard.position.set(0, 3.4, 0);
  pcbBoard.renderOrder = 1;
  gearsGroup.add(pcbBoard);

  const icChip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.6, 0.65, 4.6)),
    icMat
  );
  icChip.position.set(-1.5, 4.15, 0);
  icChip.renderOrder = 1;
  gearsGroup.add(icChip);

  // -------------------------------------------------------------------------
  // 4. shaft：白色帶花鍵輸出軸（頂端位於 y = 31.0 mm）
  // -------------------------------------------------------------------------
  const shaftGroup = new THREE.Group();
  shaftGroup.name = 'Part_Shaft';
  shaftGroup.position.set(SHAFT_X, 0, 0);
  root.add(shaftGroup);

  const shaftNylonMat = createMat('shaft', THREE.MeshStandardMaterial, {
    color: COLORS.nylonWhite,
    roughness: 0.4,
    metalness: 0.02
  });
  const shaftHoleMat = createMat('shaft', THREE.MeshStandardMaterial, {
    color: COLORS.darkMetal,
    roughness: 0.6,
    metalness: 0.5
  });

  // 軸心主體（y = 26.8 .. 30.85）與頂端微倒角圓盤（至 y = 31.0 mm）
  const shaftCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.18, 2.18, 4.05, 20)),
    shaftNylonMat
  );
  shaftCore.position.y = 28.825;
  shaftCore.castShadow = true;
  shaftGroup.add(shaftCore);

  const shaftTip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.95, 2.18, 0.15, 20)),
    shaftNylonMat
  );
  shaftTip.position.y = 30.925; // 頂面精確位於 31.0 mm
  shaftGroup.add(shaftTip);

  const shaftScrewHole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 14)),
    shaftHoleMat
  );
  shaftScrewHole.position.y = 30.97;
  shaftGroup.add(shaftScrewHole);

  // 21 條環狀細花鍵齒紋
  const splineCount = 21;
  const splineRibGeo = trackGeo(new THREE.BoxGeometry(0.16, 3.0, 0.2));
  for (let i = 0; i < splineCount; i++) {
    const a = (i / splineCount) * Math.PI * 2;
    const rib = new THREE.Mesh(splineRibGeo, shaftNylonMat);
    rib.position.set(Math.cos(a) * 2.2, 29.35, Math.sin(a) * 2.2);
    rib.rotation.y = -a;
    shaftGroup.add(rib);
  }

  // -------------------------------------------------------------------------
  // 5. horn：白色單臂擺臂（繞輸出軸垂直軸線旋轉 0°–180°，頂面不超過 31 mm）
  // -------------------------------------------------------------------------
  const hornPivot = new THREE.Group();
  hornPivot.name = 'Part_Horn';
  hornPivot.position.set(SHAFT_X, 0, 0);
  root.add(hornPivot);

  const hornNylonMat = createMat('horn', THREE.MeshStandardMaterial, {
    color: COLORS.nylonWhite,
    roughness: 0.42,
    metalness: 0.02
  });

  // 擺臂中央套筒（y = 28.5 .. 31.0 mm）
  const hubShape = new THREE.Shape();
  hubShape.absarc(0, 0, 3.3, 0, Math.PI * 2, false);
  const hubRecess = new THREE.Path();
  hubRecess.absarc(0, 0, 1.55, 0, Math.PI * 2, true);
  hubShape.holes.push(hubRecess);

  const hubGeo = trackGeo(new THREE.ExtrudeGeometry(hubShape, {
    depth: 2.3,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 24
  }));
  hubGeo.rotateX(-Math.PI / 2);
  const hornHub = new THREE.Mesh(hubGeo, hornNylonMat);
  hornHub.position.y = 28.6; // 總範圍 28.5 .. 31.0 mm
  hornHub.castShadow = true;
  hornHub.receiveShadow = true;
  hornPivot.add(hornHub);

  // 套筒內部底板（留出上方凹槽供固定螺絲鎖入）
  const hubFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 1.2, 18)),
    hornNylonMat
  );
  hubFloor.position.y = 29.5;
  hornPivot.add(hubFloor);

  // 單臂本體（頂面齊平套筒頂緣 y = 31.0 mm）
  const hornArm = new THREE.Mesh(trackGeo(createHornArmGeometry(THREE)), hornNylonMat);
  hornArm.position.y = 29.54; // depth 1.36 + 2*0.1 = 1.56 mm -> 頂面 31.0 mm
  hornArm.castShadow = true;
  hornArm.receiveShadow = true;
  hornPivot.add(hornArm);

  // -------------------------------------------------------------------------
  // 6. cable：三色排線（從遠離輸出軸的 +X 底部出線，平貼延伸約 40 mm 後彎曲）
  // -------------------------------------------------------------------------
  const cableGroup = new THREE.Group();
  cableGroup.name = 'Part_Cable';
  root.add(cableGroup);

  const wireBrownMat = createMat('cable', THREE.MeshStandardMaterial, {
    color: COLORS.wireBrown,
    roughness: 0.46,
    metalness: 0.05
  });
  const wireRedMat = createMat('cable', THREE.MeshStandardMaterial, {
    color: COLORS.wireRed,
    roughness: 0.44,
    metalness: 0.05
  });
  const wireOrangeMat = createMat('cable', THREE.MeshStandardMaterial, {
    color: COLORS.wireOrange,
    roughness: 0.44,
    metalness: 0.05
  });

  // 中心線路徑：於 +X 端底部（x = 11.1, y = 1.8）平順下降至地面平貼約 40 mm，再向左前方彎曲
  const ribbonPoints = [
    new THREE.Vector3(10.6, 1.8, 0.0),
    new THREE.Vector3(14.8, 0.68, 0.0),
    new THREE.Vector3(26.5, 0.58, 0.0),
    new THREE.Vector3(40.0, 0.58, 0.15),
    new THREE.Vector3(51.5, 0.58, 2.4),
    new THREE.Vector3(58.0, 0.65, 10.5),
    new THREE.Vector3(55.0, 1.25, 19.5),
    new THREE.Vector3(47.0, 1.25, 22.8)
  ];

  const centerCurve = new THREE.CatmullRomCurve3(ribbonPoints, false, 'catmullrom', 0.45);
  const sampleCount = 64;
  const worldUp = new THREE.Vector3(0, 1, 0);

  const wireSpecs = [
    { name: 'Wire_Brown', sign: -1, mat: wireBrownMat },
    { name: 'Wire_Red', sign: 0, mat: wireRedMat },
    { name: 'Wire_Orange', sign: 1, mat: wireOrangeMat }
  ];

  for (const { name, sign, mat } of wireSpecs) {
    const pts = [];
    for (let i = 0; i <= sampleCount; i++) {
      const u = i / sampleCount;
      const p = centerCurve.getPointAt(u);
      const tan = centerCurve.getTangentAt(u).normalize();
      const lateral = new THREE.Vector3().crossVectors(tan, worldUp);
      if (lateral.lengthSq() < 1e-5) lateral.set(0, 0, 1);
      lateral.normalize();

      // 主段緊密並排（1.22 mm），末端平順展開至接頭針腳間距（2.54 mm）
      const pitch = 1.22 + (2.54 - 1.22) * smoothstep(0.78, 0.98, u);
      pts.push(p.clone().addScaledVector(lateral, sign * pitch));
    }

    const wireCurve = new THREE.CatmullRomCurve3(pts);
    const wireGeo = trackGeo(new THREE.TubeGeometry(wireCurve, 64, 0.58, 10, false));
    const wireMesh = new THREE.Mesh(wireGeo, mat);
    wireMesh.name = name;
    wireMesh.castShadow = true;
    wireMesh.receiveShadow = true;
    cableGroup.add(wireMesh);
  }

  // -------------------------------------------------------------------------
  // 7. connector：黑色 3 針杜邦母頭（約 7.6 × 2.5 × 14 mm，2.54 mm 間距）
  // -------------------------------------------------------------------------
  const connectorGroup = new THREE.Group();
  connectorGroup.name = 'Part_Connector';
  const endPos = centerCurve.getPointAt(1);
  const endTan = centerCurve.getTangentAt(1).normalize();
  connectorGroup.position.copy(endPos);
  connectorGroup.rotation.y = Math.atan2(-endTan.z, endTan.x);
  root.add(connectorGroup);

  const connBlackMat = createMat('connector', THREE.MeshStandardMaterial, {
    color: COLORS.connectorBlack,
    roughness: 0.56,
    metalness: 0.06
  });
  const connSocketMat = createMat('connector', THREE.MeshStandardMaterial, {
    color: COLORS.socketDark,
    roughness: 0.9
  });
  const connContactMat = createMat('connector', THREE.MeshStandardMaterial, {
    color: COLORS.crimpContact,
    roughness: 0.28,
    metalness: 0.88
  });

  // 後段束線護套（x = 0 .. 4.6）
  const connRear = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.6, 2.5, 7.62)),
    connBlackMat
  );
  connRear.position.set(2.3, 0, 0);
  connRear.castShadow = true;
  connRear.receiveShadow = true;
  connectorGroup.add(connRear);

  // 前段主體外殼（x = 4.6 .. 14.0，總長 14.0 mm）
  const connFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 2.46, 7.58)),
    connBlackMat
  );
  connFront.position.set(9.3, 0, 0);
  connFront.castShadow = true;
  connFront.receiveShadow = true;
  connectorGroup.add(connFront);

  const socketGeo = trackGeo(new THREE.BoxGeometry(0.4, 1.35, 1.35));
  const latchSlotGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.26, 1.5));
  const contactGeo = trackGeo(new THREE.BoxGeometry(1.7, 0.24, 1.05));

  for (const pz of [-2.54, 0, 2.54]) {
    const socket = new THREE.Mesh(socketGeo, connSocketMat);
    socket.position.set(13.86, 0, pz);
    connectorGroup.add(socket);

    const latchSlot = new THREE.Mesh(latchSlotGeo, connSocketMat);
    latchSlot.position.set(9.6, 1.14, pz);
    connectorGroup.add(latchSlot);

    const contact = new THREE.Mesh(contactGeo, connContactMat);
    contact.position.set(9.6, 1.04, pz);
    connectorGroup.add(contact);
  }

  // -------------------------------------------------------------------------
  // 控制與互動介面：set / highlight / dispose
  // -------------------------------------------------------------------------
  function set(key, value) {
    if (key !== 'angle') return;
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    const clamped = THREE.MathUtils.clamp(num, 0, 180);
    // 0° 朝 +X，90° 朝 +Z 正面，180° 朝 -X
    const rad = -THREE.MathUtils.degToRad(clamped);
    hornPivot.rotation.y = rad;
    shaftGroup.rotation.y = rad;
  }

  function highlight(key) {
    for (const [mat, def] of materialDefaults.entries()) {
      if (mat.emissive) {
        mat.emissive.setHex(def.emissiveHex);
      }
      if (typeof mat.emissiveIntensity === 'number') {
        mat.emissiveIntensity = def.emissiveIntensity;
      }
    }
    if (!key || !Object.prototype.hasOwnProperty.call(partMaterials, key)) {
      return;
    }
    for (const mat of partMaterials[key]) {
      if (mat.emissive) {
        mat.emissive.setHex(COLORS.highlightEmissive);
      }
      if (typeof mat.emissiveIntensity === 'number') {
        mat.emissiveIntensity = 0.65;
      }
    }
  }

  function dispose() {
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
  }

  // 套用預設角度（90°）
  set('angle', meta.controls[0].value);

  return {
    root,
    parts: {
      housing: housingGroup,
      tabs: tabsGroup,
      gears: gearsGroup,
      shaft: shaftGroup,
      horn: hornPivot,
      cable: cableGroup,
      connector: connectorGroup
    },
    set,
    highlight,
    dispose
  };
}
