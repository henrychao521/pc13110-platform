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
  sizeSource: 'TowerPro SG90 規格書轉載（約 22.2 × 11.8 × 31 mm）；外殼分三件參考拆解紀錄與實物照片；固定耳、排線與內部齒輪為估計',
  sizeIgnores: ['tabs', 'cable', 'connector', 'horn'],
  controls: [
    { key: 'angle', label: '擺臂角度', min: 0, max: 180, step: 1, value: 90, unit: '°' }
  ],
  // 拆開順序照實物：擺臂、上蓋（固定耳和它是同一件塑膠，所以位移一樣）往上離開，露出輸出軸與齒輪；
  // 馬達、電位器與電路板接著排線留在原位，中殼往上抽、底蓋帶著四根長螺絲往下退。這樣全程沒有零件互相穿過
  parts: [
    { key: 'cover', ex: [0, 46, 0], label: '上蓋', desc: '罩住齒輪的藍色塑膠蓋，頂端的孔讓輸出軸穿出來。' },
    { key: 'tabs', ex: [0, 46, 0], label: '固定耳', desc: '上蓋兩側帶螺絲孔的安裝凸耳，用來把伺服馬達鎖在機構上。' },
    { key: 'housing', ex: [0, 19, 0], label: '中殼', desc: '包住馬達與電位器的中段，頂面的隔板留兩個孔讓軸穿過。' },
    { key: 'base', ex: [0, -9, 0], label: '底蓋', desc: '封住底部的蓋子；四根長螺絲從這裡鎖到上蓋，把三件外殼夾緊。' },
    { key: 'gears', ex: [0, 25, 0], label: '減速齒輪組', desc: '四級塑膠齒輪接力減速，把馬達的高轉速變成擺臂需要的慢速與大扭力。' },
    { key: 'motor', ex: [0, 0, 0], label: '馬達與電路板', desc: '直流馬達出力；電位器跟著輸出軸轉、回報角度，電路板據此決定轉或停。' },
    { key: 'shaft', ex: [0, 28, 0], label: '輸出軸', desc: '帶細齒紋的白色輸出軸心，將扭力傳遞給擺臂。' },
    { key: 'horn', ex: [0, 50, 0], label: '擺臂', desc: '可拆卸的白色單臂轉盤，帶多孔位以便連接連桿。' },
    { key: 'cable', ex: [0, 0, 0], label: '三色排線', desc: '棕（地線）、紅（電源）、橙（訊號）三芯扁平控制線。' },
    { key: 'connector', ex: [9.2, 0, 3.8], label: '杜邦接頭', desc: '標準 2.54 mm 間距的三針黑色母頭，用來連接控制板。' }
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

/** 建立頂部齒輪箱鎖孔狀凸頂輪廓（大圓在輸出軸、小圓在中間齒輪軸；r1、r2 是兩個圓的半徑） */
function createGearDomeShape(THREE, shaftX, r1, r2) {
  const x1 = shaftX;
  const x2 = -0.15;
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

/** 建立下蓋側壁的 C 形輪廓：長 L、寬 W、壁厚 t 的方框，在 -X 側留一段半寬 gap 的出線缺口 */
function createOpenWallShape(THREE, L, W, r, t, gap) {
  const shape = new THREE.Shape();
  // 沿著半長 a、半寬 b、圓角 q 的圓角矩形走一圈，dir = 1 由下往上繞、-1 反向繞回來
  const trace = (a, b, q, dir) => {
    shape.lineTo(-a, dir * (-b + q));
    shape.quadraticCurveTo(-a, dir * -b, -a + q, dir * -b);
    shape.lineTo(a - q, dir * -b);
    shape.quadraticCurveTo(a, dir * -b, a, dir * (-b + q));
    shape.lineTo(a, dir * (b - q));
    shape.quadraticCurveTo(a, dir * b, a - q, dir * b);
    // 靠正面的內緣多分一段（往內 0.001 mm，封口才不會漏掉這一點）：檢視器的圖號引線指向離外框中心最近的三角面，
    // 前後對稱時會指到後側內壁，圖號就壓在電路板上；多這一段後固定指向靠近鏡頭的前緣
    if (dir < 0) shape.lineTo(5, dir * (b - 0.001));
    shape.lineTo(-a + q, dir * b);
    shape.quadraticCurveTo(-a, dir * b, -a, dir * (b - q));
    shape.lineTo(-a, dir * gap);
  };
  shape.moveTo(-L / 2, -gap);
  trace(L / 2, W / 2, r, 1);
  shape.lineTo(-L / 2 + t, gap);
  trace(L / 2 - t, W / 2 - t, Math.max(0.2, r - t), -1);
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

  // 五個連桿孔，加上套在輸出軸上的中心孔
  for (const [hx, hr] of [[0, 2.42], [5.4, 0.48], [7.6, 0.48], [9.8, 0.48], [12.0, 0.48], [14.2, 0.48]]) {
    const hole = new THREE.Path();
    hole.absarc(hx, 0, hr, 0, Math.PI * 2, true);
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
    cover: [],
    tabs: [],
    housing: [],
    base: [],
    gears: [],
    motor: [],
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
  const SHAFT_X = -5.2; // 輸出軸，距離 -X 端面約 5.9 mm（-11.1 + 5.9 = -5.2）
  const MID_X = -0.2;   // 中間齒輪軸（凸頂小圓正下方）
  const MOTOR_X = 4.8;  // 馬達軸；三根軸等距，相鄰軸心距都是 5.0 mm
  const WALL = 1.0;     // 外殼壁厚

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

  function createSeamMat(partKey) {
    return createMat(partKey, THREE.MeshPhysicalMaterial, {
      color: COLORS.housingSeam,
      roughness: 0.26,
      metalness: 0.04,
      transparent: true,
      opacity: 0.78,
      depthWrite: true
    });
  }

  // -------------------------------------------------------------------------
  // 半透明藍色外殼：上蓋 cover、中殼 housing、底蓋 base（固定耳 tabs 寫在後面）
  // 實物就是這三件，由四根長螺絲從底部鎖起來：上蓋裡是齒輪，中殼裡是馬達與電位器，底蓋接電線與電路板
  // （拆解紀錄：hackaday.io/page/2936〈SG-90 Hobby Servo〉；一般伺服馬達也是三段外殼：pololu.com/blog/13）。
  // 接縫高度對照實物照片（Wikimedia Commons：Tower Pro SG90 micro servo motor）：
  // 固定耳的底面就是上接縫，出線口的上緣就是下接縫
  // -------------------------------------------------------------------------
  function createShellPart(key, name) {
    const group = new THREE.Group();
    group.name = name;
    root.add(group);
    return { group, blue: createTranslucentBluePair(key), seam: createSeamMat(key) };
  }
  const cover = createShellPart('cover', 'Part_Cover');
  const housing = createShellPart('housing', 'Part_Housing');
  const base = createShellPart('base', 'Part_Base');
  const screwMat = createMat('base', THREE.MeshStandardMaterial, {
    color: COLORS.steel,
    roughness: 0.28,
    metalness: 0.85
  });

  // 外殼是中空的：底板＋側壁＋頂板圍出 20.2 × 9.8 mm 的內腔，齒輪、馬達、電路板都裝在裡面
  const outline = (inset) => createRoundedRectShape(
    THREE,
    BODY_L - inset * 2,
    BODY_W - inset * 2,
    Math.max(0.3, 0.72 - inset)
  );
  const circle = (x, r, y = 0) => { // y 是輪廓平面的座標，擠出轉正後對應 -Z
    const path = new THREE.Path();
    path.absarc(x, y, r, 0, Math.PI * 2, true);
    return path;
  };

  // 由輪廓（可帶孔）往上長出 y0 ~ y1 的一塊；倒角只往內收，長寬維持輪廓尺寸
  function extrudeUp(shape, holes, y0, y1, bevelT = 0, bevelS = 0, curveSegments = 8) {
    shape.holes.push(...holes);
    const geo = trackGeo(new THREE.ExtrudeGeometry(shape, {
      depth: y1 - y0 - bevelT * 2,
      bevelEnabled: bevelT > 0,
      bevelThickness: bevelT,
      bevelSize: bevelS,
      bevelOffset: -bevelS,
      bevelSegments: 2,
      curveSegments
    }));
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y0 + bevelT, 0);
    return geo;
  }
  function addShell(part, name, ...args) {
    part.group.add(buildTranslucentShell(extrudeUp(...args), part.blue, name));
  }
  function addSeam(part, ...args) {
    const seam = new THREE.Mesh(extrudeUp(...args), part.seam);
    seam.renderOrder = 2;
    part.group.add(seam);
  }

  // 四根長螺絲的位置：貼著內壁的四個角（內壁在 ±10.1、±4.9），不切進側壁，拆開時才能直直抽出來
  const SCREW_R = 0.55;
  const cornerCoords = [
    [-9.5, -4.3],
    [-9.5, 4.3],
    [9.5, -4.3],
    [9.5, 4.3]
  ];

  // 底蓋：底板（底面留 0.15 mm 給底部螺絲頭貼齊 y = 0）＋在 -X 側留出線缺口的側壁（到 y = 4.15）
  const CABLE_GAP = 2.2;
  addShell(base, 'Base_Floor', outline(0), [], 0.15, 1.15, 0.12, 0.1);
  addShell(base, 'Base_Wall', createOpenWallShape(THREE, BODY_L, BODY_W, 0.72, WALL, CABLE_GAP), [], 1.15, 4.15);

  // 下結合縫：出線缺口那一段也留空，底蓋往下退時才不會勾到排線
  addSeam(base, createOpenWallShape(THREE, BODY_L - 0.35, BODY_W - 0.35, 0.545, WALL - 0.235, CABLE_GAP + 0.1), [], 4.09, 4.22);

  // 中殼側壁（y = 4.22 .. 15.45）
  addShell(housing, 'Housing_MiddleBody', outline(0), [outline(WALL)], 4.22, 15.45);

  // 上結合縫（對齊固定耳底面 y = 15.5）：也是隔開馬達室與齒輪室的隔板，留孔給馬達軸、電位器軸與四根長螺絲穿過
  addSeam(housing, outline(0.175), [
    circle(MOTOR_X, 1.3),
    circle(SHAFT_X, 0.9),
    ...cornerCoords.map(([x, z]) => circle(x, SCREW_R + 0.05, -z))
  ], 15.39, 15.57);

  // 上蓋齒輪箱：側壁（y = 15.57 .. 22.5，坐在隔板上）＋開著鎖孔形開口、和凸頂相通的頂板（到 y = 23.5）
  addShell(cover, 'Cover_Wall', outline(0), [outline(WALL)], 15.57, 22.5);
  addShell(cover, 'Cover_Roof', outline(0), [createGearDomeShape(THREE, SHAFT_X, 4.75, 2.1)], 22.5, 23.5, 0.1, 0.1, 16);

  // 頂部 +X 側模壓凹框與頂針圓環痕
  const topRecessShape = createRoundedRectShape(THREE, 8.6, 9.2, 0.4);
  topRecessShape.holes.push(createRoundedRectShape(THREE, 7.7, 8.3, 0.3));
  const topRecessGeo = trackGeo(new THREE.ExtrudeGeometry(topRecessShape, {
    depth: 0.12,
    bevelEnabled: false
  }));
  topRecessGeo.rotateX(-Math.PI / 2);
  const topRecess = new THREE.Mesh(topRecessGeo, cover.seam);
  topRecess.position.set(5.6, 23.46, 0);
  topRecess.renderOrder = 2;
  cover.group.add(topRecess);

  const pinRingGeo = trackGeo(new THREE.RingGeometry(0.45, 0.72, 16));
  const topPinMark = new THREE.Mesh(pinRingGeo, cover.seam);
  topPinMark.rotation.x = -Math.PI / 2;
  topPinMark.position.set(5.5, 23.53, 0);
  topPinMark.renderOrder = 2;
  cover.group.add(topPinMark);

  // 齒輪箱鎖孔狀凸頂：側壁（y = 23.5 .. 26.6）＋留輸出軸孔的頂板（到 y = 27.4）
  addShell(cover, 'Cover_GearDome', createGearDomeShape(THREE, SHAFT_X, 5.71, 3.01), [createGearDomeShape(THREE, SHAFT_X, 4.75, 2.1)], 23.5, 26.6, 0, 0, 24);
  addShell(cover, 'Cover_DomeRoof', createGearDomeShape(THREE, SHAFT_X, 5.71, 3.01), [circle(SHAFT_X, 2.42)], 26.6, 27.41, 0.18, 0.16, 24);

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
  cover.group.add(buildTranslucentShell(collarGeo, cover.blue, 'Cover_OutputCollar', [SHAFT_X, 27.42, 0]));

  const lobePin = new THREE.Mesh(pinRingGeo, cover.seam);
  lobePin.rotation.x = -Math.PI / 2;
  lobePin.position.set(-0.15, 27.43, 0);
  lobePin.renderOrder = 2;
  cover.group.add(lobePin);

  // 四角長穿心螺絲與底部半球頭（底部螺絲頭貼齊 y = 0），跟著底蓋走
  const tieRodGeo = trackGeo(new THREE.CylinderGeometry(SCREW_R, SCREW_R, 17.6, 10));
  const screwHeadGeo = trackGeo(new THREE.SphereGeometry(0.9, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));

  for (const [cx, cz] of cornerCoords) {
    const rod = new THREE.Mesh(tieRodGeo, screwMat);
    rod.position.set(cx, 9.2, cz);
    rod.renderOrder = 1;
    base.group.add(rod);

    const head = new THREE.Mesh(screwHeadGeo, screwMat);
    head.rotation.x = Math.PI;
    head.scale.set(1, 0.55, 1);
    head.position.set(cx, 0.495, cz); // 0.495 - 0.9 * 0.55 = 0.0
    head.castShadow = true;
    base.group.add(head);
  }

  // -------------------------------------------------------------------------
  // tabs：兩側固定耳（總長 32.2 mm，厚 2.5 mm，頂面位於 y = 18.0 mm），實物和上蓋是同一件塑膠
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
  // gears：上蓋裡的減速齒輪與中間的固定鋼軸
  // motor：中殼裡的直流馬達（含主動小齒輪）與電位器、底部的控制電路板
  // -------------------------------------------------------------------------
  const gearsGroup = new THREE.Group();
  gearsGroup.name = 'Part_Gears';
  root.add(gearsGroup);
  const motorGroup = new THREE.Group();
  motorGroup.name = 'Part_Motor';
  root.add(motorGroup);

  const gearNylonMat = createMat('gears', THREE.MeshStandardMaterial, {
    color: COLORS.gearNylon,
    roughness: 0.48,
    metalness: 0.02
  });
  const createSteelMat = (partKey) => createMat(partKey, THREE.MeshStandardMaterial, {
    color: COLORS.steel,
    roughness: 0.28,
    metalness: 0.85
  });
  const gearSteelMat = createSteelMat('gears');
  const motorSteelMat = createSteelMat('motor');
  const motorCanMat = createMat('motor', THREE.MeshStandardMaterial, {
    color: COLORS.motorCan,
    roughness: 0.36,
    metalness: 0.78
  });
  const darkMetalMat = createMat('motor', THREE.MeshStandardMaterial, {
    color: COLORS.darkMetal,
    roughness: 0.45,
    metalness: 0.6
  });
  const pcbMat = createMat('motor', THREE.MeshStandardMaterial, {
    color: COLORS.pcbGreen,
    roughness: 0.65,
    metalness: 0.1
  });
  const icMat = createMat('motor', THREE.MeshStandardMaterial, {
    color: COLORS.icBlack,
    roughness: 0.56,
    metalness: 0.06
  });

  // 四級減速 [主動齒數, 被動齒數]：馬達 9 → 47｜10 → 38｜8 → 32｜7 → 23 輸出（齒數參考零售商的 SG90 說明書）
  // 兩根軸交錯疊放：輸出軸線（x = -5.2）放第 2 組與輸出齒輪，中間軸線（x = -0.2）放第 1、3 組
  // 每一級的軸心距都是 5.0 mm，所以模數 = 2 × 5.0 ÷（兩輪齒數和）
  const STAGES = [[9, 47], [10, 38], [8, 32], [7, 23]];
  const moduleOf = (stage) => (2 * (MOTOR_X - MID_X)) / (STAGES[stage][0] + STAGES[stage][1]);

  // 可轉動的齒輪節點（原點在軸線上，繞 Y 軸轉）
  function addGearNode(name, x, group = gearsGroup) {
    const node = new THREE.Group();
    node.name = name;
    node.position.x = x;
    group.add(node);
    return node;
  }
  // 在節點上加一片齒輪：stage 是第幾級、side 0 = 主動小齒輪、1 = 被動大齒輪
  function addGear(node, stage, side, y0, y1, boreR, mat) {
    const teeth = STAGES[stage][side];
    const mod = moduleOf(stage);
    const pitchR = (teeth * mod) / 2;
    const mesh = new THREE.Mesh(
      trackGeo(createSpurGearGeometry(THREE, teeth, pitchR + mod * 0.9, pitchR - mod * 1.15, y1 - y0, boreR)),
      mat
    );
    mesh.name = side ? 'gear-big' : 'gear-small';
    mesh.position.y = y0;
    mesh.renderOrder = 1;
    node.add(mesh);
  }

  // 馬達軸與主動小齒輪
  const motorRotor = addGearNode('servo-pinion', MOTOR_X, motorGroup);
  addGear(motorRotor, 0, 0, 15.8, 17.8, 0.38, darkMetalMat);
  const motorShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 2.7, 12)),
    motorSteelMat
  );
  motorShaft.position.y = 16.65;
  motorShaft.renderOrder = 1;
  motorRotor.add(motorShaft);

  // 第 1～3 組：同軸的大、小齒輪一起轉
  const gear1 = addGearNode('servo-gear-1', MID_X);
  addGear(gear1, 0, 1, 16.0, 17.6, 0.5, gearNylonMat);
  addGear(gear1, 1, 0, 17.6, 19.95, 0.5, gearNylonMat);
  const gear2 = addGearNode('servo-gear-2', SHAFT_X); // 空套在電位器細軸外，轉速和輸出軸不同
  addGear(gear2, 1, 1, 18.0, 19.9, 0.55, gearNylonMat);
  addGear(gear2, 2, 0, 19.9, 22.45, 0.55, gearNylonMat);
  const gear3 = addGearNode('servo-gear-3', MID_X);
  addGear(gear3, 2, 1, 20.3, 22.4, 0.5, gearNylonMat);
  addGear(gear3, 3, 0, 22.4, 26.4, 0.5, gearNylonMat);

  // 輸出齒輪：上接輸出軸，下接電位器細軸，三者同角度轉動
  const gearOut = addGearNode('servo-gear-out', SHAFT_X);
  addGear(gearOut, 3, 1, 23.0, 26.5, 0, gearNylonMat);

  // 電位器細軸（D 形切面）：由電位器頂 y = 14.4 穿過隔板與第 2 組齒輪中心，到輸出齒輪底面（y = 23.0）。
  // 實物會再插進齒輪底面的 D 形孔裡帶著轉，那一小段從外面看不到，所以沒有畫。
  // 它屬於電位器，拆開時留在馬達這一組，因此另外用一個節點跟著輸出角轉
  const dShape = new THREE.Shape();
  dShape.absarc(0, 0, 0.45, Math.PI * 0.3, Math.PI * 1.7, false);
  dShape.closePath();
  const potShaftGeo = trackGeo(new THREE.ExtrudeGeometry(dShape, { depth: 8.6, bevelEnabled: false, curveSegments: 12 }));
  potShaftGeo.rotateX(-Math.PI / 2);
  const potRotor = addGearNode('servo-pot', SHAFT_X, motorGroup);
  const potShaft = new THREE.Mesh(potShaftGeo, motorSteelMat);
  potShaft.name = 'pot-shaft';
  potShaft.position.y = 14.4;
  potShaft.renderOrder = 1;
  potRotor.add(potShaft);

  // 中間齒輪的固定鋼軸：下端立在隔板上，上端頂到凸頂小圓的頂板
  const midPin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 10.98, 16)),
    gearSteelMat
  );
  midPin.position.set(MID_X, 21.07, 0);
  midPin.renderOrder = 1;
  gearsGroup.add(midPin);

  // 直流馬達本體（位於 +X 平頂區下方，和馬達軸同心）
  const motorCan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 10.3, 24)),
    motorCanMat
  );
  motorCan.position.set(MOTOR_X, 10.15, 0);
  motorCan.renderOrder = 1;
  motorGroup.add(motorCan);

  const motorBell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.95, 3.75, 1.1, 18)),
    darkMetalMat
  );
  motorBell.position.set(MOTOR_X, 4.7, 0);
  motorBell.renderOrder = 1;
  motorGroup.add(motorBell);

  // 回授電位器（位於輸出軸正下方，y = 5.8 .. 14.4）
  const potBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.55, 3.55, 8.6, 18)),
    darkMetalMat
  );
  potBody.name = 'pot-body';
  potBody.position.set(SHAFT_X, 10.1, 0);
  potBody.renderOrder = 1;
  motorGroup.add(potBody);

  // 底部控制電路板與 IC 晶片
  const pcbBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(17.8, 0.85, 8.8)),
    pcbMat
  );
  pcbBoard.position.set(0, 3.4, 0);
  pcbBoard.renderOrder = 1;
  motorGroup.add(pcbBoard);

  const icChip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.6, 0.65, 4.6)),
    icMat
  );
  icChip.position.set(-1.5, 4.15, 0);
  icChip.renderOrder = 1;
  motorGroup.add(icChip);

  // -------------------------------------------------------------------------
  // shaft：白色帶花鍵輸出軸（頂端位於 y = 31.0 mm）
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

  // 軸心主體（y = 26.5 .. 30.85，底面接在輸出齒輪頂面）與頂端微倒角圓盤（至 y = 31.0 mm）
  const shaftCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.18, 2.18, 4.35, 20)),
    shaftNylonMat
  );
  shaftCore.position.y = 28.675;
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
  shaftScrewHole.position.y = 31.0;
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
  // horn：白色單臂擺臂（繞輸出軸垂直軸線旋轉 0°–180°，頂面不超過 31 mm）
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
  hubRecess.absarc(0, 0, 2.44, 0, Math.PI * 2, true); // 套在輸出軸細齒（外半徑 2.28）外面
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

  // 單臂本體（頂面齊平套筒頂緣 y = 31.0 mm）
  const hornArm = new THREE.Mesh(trackGeo(createHornArmGeometry(THREE)), hornNylonMat);
  hornArm.position.y = 29.54; // depth 1.36 + 2*0.1 = 1.56 mm -> 頂面 31.0 mm
  hornArm.castShadow = true;
  hornArm.receiveShadow = true;
  hornPivot.add(hornArm);

  // -------------------------------------------------------------------------
  // cable：三色排線與出線護套（從靠輸出軸的 -X 端底部出線，平貼延伸約 40 mm 後彎曲）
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

  // -X 端面底部的出線護套，填滿底蓋側壁的缺口，中間長圓孔讓三條線穿過；跟著排線走，底蓋往下退時留在線上
  const grommetShape = createRoundedRectShape(THREE, CABLE_GAP * 2, 3.0, 0.05);
  const cableSlot = createRoundedRectShape(THREE, 3.9, 1.4, 0.65).getPoints(8);
  grommetShape.holes.push(new THREE.Path(cableSlot.map((pt) => new THREE.Vector2(pt.x, pt.y - 0.75))));
  const grommetGeo = trackGeo(new THREE.ExtrudeGeometry(grommetShape, { depth: WALL, bevelEnabled: false }));
  grommetGeo.rotateY(Math.PI / 2);
  const grommet = new THREE.Mesh(grommetGeo, createSeamMat('cable'));
  grommet.position.set(-BODY_L / 2, 2.65, 0); // y = 1.15 .. 4.15，孔中心 y = 1.9
  grommet.renderOrder = 2;
  cableGroup.add(grommet);

  // 中心線路徑：由電路板底面往 -X 端穿過出線護套（x = -11.1, y ≈ 1.85），下降到地面平貼約 40 mm，再向前方彎曲
  const ribbonPoints = [
    new THREE.Vector3(-7.4, 2.36, 0.0),
    new THREE.Vector3(-9.4, 1.9, 0.0),
    new THREE.Vector3(-11.6, 1.82, 0.0),
    new THREE.Vector3(-14.8, 0.68, 0.0),
    new THREE.Vector3(-26.5, 0.58, 0.0),
    new THREE.Vector3(-40.0, 0.58, 0.15),
    new THREE.Vector3(-51.5, 0.58, 2.4),
    new THREE.Vector3(-58.0, 0.65, 10.5),
    new THREE.Vector3(-55.0, 1.25, 19.5),
    new THREE.Vector3(-47.0, 1.25, 22.8)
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
  // connector：黑色 3 針杜邦母頭（約 7.6 × 2.5 × 14 mm，2.54 mm 間距）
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
  // 傳動鏈由輸出齒輪往馬達推：轉角與齒數成反比、相鄰兩輪轉向相反 → 1、-3.29、13.1、-49.9、261
  // 起始角讓每一對嚙合的齒輪在軸心連線上「一邊是齒、另一邊是齒縫」（齒中心在每個齒距的 0.41 處）
  const gearChain = [gearOut, gear3, gear2, gear1, motorRotor];
  const gearRatio = [1];
  const gearPhase = [0];
  for (let i = 1; i < gearChain.length; i++) {
    const [zSmall, zBig] = STAGES[STAGES.length - i];
    const turn = Math.PI * 2;
    const dir = gearChain[i].position.x > gearChain[i - 1].position.x ? Math.PI : 0; // 小齒輪往大齒輪的方位
    const uBig = ((dir + Math.PI - gearPhase[i - 1]) * zBig) / turn - 0.41;
    gearRatio[i] = (-gearRatio[i - 1] * zBig) / zSmall;
    gearPhase[i] = dir - ((0.5 - uBig + 0.41) * turn) / zSmall;
  }

  function set(key, value) {
    if (key !== 'angle') return;
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    const clamped = THREE.MathUtils.clamp(num, 0, 180);
    // 由輸出軸上方往下看，角度增加＝逆時針：0° 朝 +X（右）、90° 朝 -Z（遠離正面）、180° 朝 -X（左）
    const rad = THREE.MathUtils.degToRad(clamped);
    hornPivot.rotation.y = rad;
    shaftGroup.rotation.y = rad;
    potRotor.rotation.y = rad;
    gearChain.forEach((node, i) => {
      node.rotation.y = gearPhase[i] + rad * gearRatio[i];
    });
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
      cover: cover.group,
      tabs: tabsGroup,
      housing: housing.group,
      base: base.group,
      gears: gearsGroup,
      motor: motorGroup,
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
