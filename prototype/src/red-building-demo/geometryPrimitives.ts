import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type MaterialBucketMap = Record<string, THREE.BufferGeometry[]>;

/**
 * Ensures any BufferGeometry has valid normals, index buffer, and planar/triplanar world-space UVs.
 */
export function normalizeGeometryWithWorldUVs(
  geom: THREE.BufferGeometry,
  uvScale: number = 0.25,
  preserveExistingUVs: boolean = false
): THREE.BufferGeometry {
  let g = geom;
  if (g.index) {
    g = g.toNonIndexed();
  }
  g.computeVertexNormals();

  const pos = g.attributes.position;
  const norm = g.attributes.normal;
  const count = pos.count;

  if (!preserveExistingUVs || !g.attributes.uv) {
    const uvs = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const nz = Math.abs(norm.getZ(i));

      let u = 0;
      let v = 0;
      if (ny > 0.65) {
        u = x * uvScale;
        v = z * uvScale;
      } else if (nx >= nz) {
        u = z * uvScale;
        v = y * uvScale;
      } else {
        u = x * uvScale;
        v = y * uvScale;
      }
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }

  // Only emit single normalized UV set (cuts GLB vertex buffer size cleanly without unused uv1)
  return g;
}

export function pushGeom(
  buckets: MaterialBucketMap,
  matKey: string,
  geom: THREE.BufferGeometry,
  uvScale: number = 0.25,
  preserveUVs: boolean = false
): void {
  if (!buckets[matKey]) buckets[matKey] = [];
  buckets[matKey].push(normalizeGeometryWithWorldUVs(geom, uvScale, preserveUVs));
}

export function addTransformedBox(
  buckets: MaterialBucketMap,
  matKey: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  uvScale: number = 0.25,
  rotY: number = 0,
  rotX: number = 0,
  rotZ: number = 0
): void {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Matrix4().makeTranslation(x, y, z);
  if (rotX || rotY || rotZ) {
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, rotZ)));
  }
  g.applyMatrix4(m);
  pushGeom(buckets, matKey, g, uvScale);
}

export function addTransformedCylinder(
  buckets: MaterialBucketMap,
  matKey: string,
  rt: number,
  rb: number,
  h: number,
  radialSegments: number,
  x: number,
  y: number,
  z: number,
  uvScale: number = 0.25,
  rotY: number = 0,
  rotX: number = 0,
  rotZ: number = 0
): void {
  const g = new THREE.CylinderGeometry(rt, rb, h, radialSegments);
  const m = new THREE.Matrix4().makeTranslation(x, y, z);
  if (rotX || rotY || rotZ) {
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, rotZ)));
  }
  g.applyMatrix4(m);
  pushGeom(buckets, matKey, g, uvScale);
}

/**
 * Builds an extruded rectangular wall bay with a true semicircular arch cutout.
 * Local center in X/Z is (cx, cz), bottom is baseY, opening starts at 0 up to impostY + radius.
 */
export function addArchedWallBay(
  buckets: MaterialBucketMap,
  matKey: string,
  bayWidth: number,
  bayHeight: number,
  thickness: number,
  archHalfWidth: number,
  impostHeight: number,
  cx: number,
  baseY: number,
  cz: number,
  rotY: number = 0,
  uvScale: number = 0.35
): void {
  const hw = bayWidth / 2;
  const r = Math.min(archHalfWidth, hw - 0.15);
  const imp = Math.max(0.15, Math.min(impostHeight, bayHeight - r - 0.15));

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-r, 0);
  shape.lineTo(-r, imp);
  shape.absarc(0, imp, r, Math.PI, 0, true);
  shape.lineTo(r, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, bayHeight);
  shape.lineTo(-hw, bayHeight);
  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 16
  });
  g.translate(0, 0, -thickness / 2);

  const m = new THREE.Matrix4().makeTranslation(cx, baseY, cz);
  if (rotY) m.multiply(new THREE.Matrix4().makeRotationY(rotY));
  g.applyMatrix4(m);

  pushGeom(buckets, matKey, g, uvScale);
}

/**
 * Builds radiating 3D alternating red brick & cream limestone voussoir wedge stones + keystone
 * around a semicircular arch opening.
 */
export function addArchVoussoirs(
  buckets: MaterialBucketMap,
  brickMat: string,
  stoneMat: string,
  innerRadius: number,
  outerRadius: number,
  depth: number,
  cx: number,
  springY: number,
  cz: number,
  rotY: number = 0,
  count: number = 13,
  alternating: boolean = true
): void {
  const midR = (innerRadius + outerRadius) * 0.5;
  const radThick = outerRadius - innerRadius;
  const arcLen = Math.PI * midR;
  const stepAngle = Math.PI / count;
  const blockW = (arcLen / count) * 0.92;

  for (let i = 0; i < count; i++) {
    const a = (i + 0.5) * stepAngle; // 0 -> PI
    const isCenter = i === Math.floor(count / 2);
    const isStone = !alternating || isCenter || i % 2 === 0;
    const hBoost = isCenter ? radThick * 1.24 : radThick;
    const dBoost = isCenter ? depth + 0.08 : depth;

    const lx = Math.cos(a) * midR;
    const ly = Math.sin(a) * midR;
    const rotZ = a - Math.PI / 2;

    const g = new THREE.BoxGeometry(blockW, hBoost, dBoost);
    const localM = new THREE.Matrix4()
      .makeTranslation(lx, ly, 0)
      .multiply(new THREE.Matrix4().makeRotationZ(rotZ));
    g.applyMatrix4(localM);

    const worldM = new THREE.Matrix4().makeTranslation(cx, springY, cz);
    if (rotY) worldM.multiply(new THREE.Matrix4().makeRotationY(rotY));
    g.applyMatrix4(worldM);

    pushGeom(buckets, isStone ? stoneMat : brickMat, g, 0.5);
  }
}

/**
 * Adds a column of rusticated alternating cream stone quoins wrapping a vertical corner.
 */
export function addQuoinColumn(
  buckets: MaterialBucketMap,
  stoneMat: string,
  cx: number,
  baseY: number,
  topY: number,
  cz: number,
  sizeX: number,
  sizeZ: number,
  courseH: number = 0.42
): void {
  let y = baseY;
  let idx = 0;
  while (y + courseH * 0.6 <= topY) {
    const h = Math.min(courseH * 0.88, topY - y);
    if (idx % 2 === 0) {
      addTransformedBox(buckets, stoneMat, sizeX, h, sizeZ, cx, y + h / 2, cz, 0.5);
    }
    y += courseH;
    idx++;
  }
}

/**
 * Adds a classical stone balustrade (bottom plinth, turned stone balusters, top handrail).
 */
export function addBalustradeRun(
  buckets: MaterialBucketMap,
  stoneMat: string,
  length: number,
  height: number,
  thickness: number,
  cx: number,
  baseY: number,
  cz: number,
  rotY: number = 0,
  spacing: number = 0.34
): void {
  const railH = 0.14;
  const plinthH = 0.14;
  const balH = Math.max(0.25, height - railH - plinthH);

  addTransformedBox(buckets, stoneMat, length, plinthH, thickness, cx, baseY + plinthH / 2, cz, 0.5, rotY);
  addTransformedBox(buckets, stoneMat, length + 0.06, railH, thickness + 0.08, cx, baseY + height - railH / 2, cz, 0.5, rotY);

  const usable = Math.max(0.2, length - 0.28);
  const count = Math.max(2, Math.floor(usable / spacing));
  const step = usable / count;
  const start = -usable / 2 + step / 2;

  for (let i = 0; i < count; i++) {
    const lx = start + i * step;
    const worldX = cx + Math.cos(rotY) * lx;
    const worldZ = cz - Math.sin(rotY) * lx;
    // Vase-shaped turned baluster using two stacked tapered hexagonal columns
    addTransformedCylinder(
      buckets,
      stoneMat,
      0.088,
      0.06,
      balH * 0.52,
      6,
      worldX,
      baseY + plinthH + balH * 0.26,
      worldZ,
      0.5
    );
    addTransformedCylinder(
      buckets,
      stoneMat,
      0.06,
      0.088,
      balH * 0.48,
      6,
      worldX,
      baseY + plinthH + balH * 0.76,
      worldZ,
      0.5
    );
  }
}

/**
 * Adds a CEG signature circular cream-stone oculus bullseye medallion with 4 cardinal keystones.
 */
export function addOculusWindow(
  buckets: MaterialBucketMap,
  stoneMat: string,
  darkMat: string,
  radius: number,
  cx: number,
  cy: number,
  cz: number,
  rotY: number = 0
): void {
  const ring = new THREE.TorusGeometry(radius, radius * 0.28, 8, 20);
  const m = new THREE.Matrix4().makeTranslation(cx, cy, cz);
  if (rotY) m.multiply(new THREE.Matrix4().makeRotationY(rotY));
  ring.applyMatrix4(m);
  pushGeom(buckets, stoneMat, ring, 0.6);

  // Inner dark recessed circular cavity
  addTransformedCylinder(buckets, darkMat, radius * 0.76, radius * 0.76, 0.14, 16, cx, cy, cz, 0.5, rotY, Math.PI / 2);

  // 4 Cardinal keystone lugs
  const kSize = radius * 0.42;
  const kDist = radius * 1.08;
  const offsets: [number, number][] = [
    [0, kDist],
    [0, -kDist],
    [-kDist, 0],
    [kDist, 0]
  ];
  for (const [ox, oy] of offsets) {
    const wx = cx + Math.cos(rotY) * ox;
    const wz = cz - Math.sin(rotY) * ox;
    addTransformedBox(buckets, stoneMat, kSize, kSize * 1.25, radius * 0.45, wx, cy + oy, wz, 0.5, rotY);
  }
}

/**
 * Adds a frieze of evenly spaced 3D cornice brackets / dentil corbels along an axis.
 */
export function addCorbelBracketRun(
  buckets: MaterialBucketMap,
  stoneMat: string,
  length: number,
  cx: number,
  cy: number,
  cz: number,
  rotY: number = 0,
  spacing: number = 0.65,
  bracketW: number = 0.16,
  bracketH: number = 0.36,
  bracketD: number = 0.34
): void {
  const count = Math.max(2, Math.floor(length / spacing));
  const step = length / count;
  const start = -length / 2 + step / 2;
  for (let i = 0; i < count; i++) {
    const lx = start + i * step;
    const wx = cx + Math.cos(rotY) * lx;
    const wz = cz - Math.sin(rotY) * lx;
    addTransformedBox(buckets, stoneMat, bracketW, bracketH, bracketD, wx, cy, wz, 0.5, rotY);
  }
}

/**
 * Adds a classical triangular pediment gable with molded raking cornice and recessed brick tympanum.
 */
export function addTriangularPediment(
  buckets: MaterialBucketMap,
  brickMat: string,
  stoneMat: string,
  width: number,
  peakHeight: number,
  depth: number,
  cx: number,
  baseY: number,
  cz: number,
  rotY: number = 0
): void {
  const hw = width / 2;
  const tymp = new THREE.Shape();
  tymp.moveTo(-hw + 0.3, 0.15);
  tymp.lineTo(hw - 0.3, 0.15);
  tymp.lineTo(0, peakHeight - 0.2);
  tymp.closePath();

  const tg = new THREE.ExtrudeGeometry(tymp, { depth: depth * 0.86, bevelEnabled: false });
  tg.translate(0, 0, -(depth * 0.86) / 2);
  const tm = new THREE.Matrix4().makeTranslation(cx, baseY, cz);
  if (rotY) tm.multiply(new THREE.Matrix4().makeRotationY(rotY));
  tg.applyMatrix4(tm);
  pushGeom(buckets, brickMat, tg, 0.35);

  // Horizontal base cornice & angled raking cornices
  addTransformedBox(buckets, stoneMat, width + 0.5, 0.26, depth + 0.3, cx, baseY + 0.13, cz, 0.4, rotY);
  const slopeLen = Math.sqrt(hw * hw + peakHeight * peakHeight) + 0.28;
  const slopeAngle = Math.atan2(peakHeight, hw);
  for (const side of [-1, 1]) {
    const lx = (side * hw) / 2;
    const wx = cx + Math.cos(rotY) * lx;
    const wz = cz - Math.sin(rotY) * lx;
    addTransformedBox(
      buckets,
      stoneMat,
      slopeLen,
      0.28,
      depth + 0.36,
      wx,
      baseY + peakHeight / 2 + 0.08,
      wz,
      0.4,
      rotY,
      0,
      -side * slopeAngle
    );
  }
}

/**
 * Adds a double-slope Mangalore clay tile pitched gable roof aligned along X or Z.
 */
export function addPitchedGableRoof(
  buckets: MaterialBucketMap,
  roofMat: string,
  spanLen: number,
  width: number,
  ridgeHeight: number,
  cx: number,
  baseY: number,
  cz: number,
  alongZ: boolean = false
): void {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, ridgeHeight);
  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, { depth: spanLen, bevelEnabled: false });
  g.translate(0, 0, -spanLen / 2);
  const m = new THREE.Matrix4().makeTranslation(cx, baseY, cz);
  if (!alongZ) {
    m.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  }
  g.applyMatrix4(m);
  pushGeom(buckets, roofMat, g, 0.42);
}

/**
 * Merges accumulated material buckets into a single named THREE.Group with 1 Mesh per material.
 */
export function finalizeComponentGroup(
  name: string,
  buckets: MaterialBucketMap,
  materials: Record<string, THREE.Material>
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  for (const [matKey, geoms] of Object.entries(buckets)) {
    if (!geoms.length) continue;
    const mat = materials[matKey];
    if (!mat) continue;
    const merged = mergeGeometries(geoms, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = `${name}__${matKey}`;
    const isTransparent = (mat as THREE.MeshStandardMaterial).transparent;
    mesh.castShadow = !isTransparent && matKey !== 'groundLawn' && matKey !== 'groundPaving' && matKey !== 'groundAsphalt';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/**
 * Adds a multi-tiered sculpted tropical rain/neem shade tree (replaces coarse faceted spheres).
 */
export function addBotanicalShadeTree(
  buckets: MaterialBucketMap,
  trunkMat: string,
  foliageMat: string,
  x: number,
  z: number,
  height: number,
  seed: number = 1
): void {
  const trunkH = height * 0.44;
  addTransformedCylinder(buckets, trunkMat, height * 0.025, height * 0.042, trunkH, 7, x, trunkH * 0.5, z, 0.5);

  const puffs: [number, number, number, number][] = [
    [0, 0.72, 0, 0.28],
    [0.16, 0.65, 0.11, 0.22],
    [-0.17, 0.67, 0.08, 0.21],
    [0.05, 0.66, -0.17, 0.22],
    [-0.12, 0.62, -0.12, 0.19],
    [0.08, 0.84, -0.02, 0.2]
  ];
  const rotOffset = seed * 1.13;
  const cosR = Math.cos(rotOffset);
  const sinR = Math.sin(rotOffset);

  for (const [ox, oy, oz, rad] of puffs) {
    const px = x + (ox * cosR - oz * sinR) * height;
    const pz = z + (ox * sinR + oz * cosR) * height;
    const g = new THREE.SphereGeometry(rad * height, 12, 9);
    g.scale(1.18, 0.72, 1.12);
    g.translate(px, oy * height, pz);
    pushGeom(buckets, foliageMat, g, 0.35);
  }
}

/**
 * Adds a smooth continuous semicircular extruded arch hood molding (no sawtooth wedge gaps).
 */
export function addContinuousArchMold(
  buckets: MaterialBucketMap,
  matKey: string,
  innerR: number,
  outerR: number,
  depth: number,
  cx: number,
  springY: number,
  cz: number,
  rotY: number = 0,
  curveSegments: number = 18
): void {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments
  });
  g.translate(0, 0, -depth / 2);
  const m = new THREE.Matrix4().makeTranslation(cx, springY, cz);
  if (rotY) m.multiply(new THREE.Matrix4().makeRotationY(rotY));
  g.applyMatrix4(m);
  pushGeom(buckets, matKey, g, 0.45);
}

/**
 * Adds an iconic Chennai/CEG Forecourt tall coconut/royal palm with curved trunk and crown fronds.
 */
export function addCoconutPalm(
  buckets: MaterialBucketMap,
  trunkMat: string,
  foliageMat: string,
  x: number,
  z: number,
  height: number,
  seed: number = 0
): void {
  const leanX = Math.sin(seed * 2.1) * 0.35;
  const leanZ = Math.cos(seed * 1.7) * 0.35;
  const segs = 4;
  const segH = (height * 0.82) / segs;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const sx = x + leanX * Math.pow((t0 + t1) * 0.5, 1.4);
    const sz = z + leanZ * Math.pow((t0 + t1) * 0.5, 1.4);
    const sy = (i + 0.5) * segH;
    addTransformedCylinder(
      buckets,
      trunkMat,
      0.19 - t1 * 0.08,
      0.22 - t0 * 0.08,
      segH * 1.06,
      6,
      sx,
      sy,
      sz,
      0.5,
      0,
      leanZ * 0.05,
      -leanX * 0.05
    );
  }

  const topX = x + leanX;
  const topZ = z + leanZ;
  const topY = height * 0.82;
  const frondCount = 10;
  for (let f = 0; f < frondCount; f++) {
    const ang = (f / frondCount) * Math.PI * 2 + seed * 0.5;
    const fLen = height * 0.28;
    const rise = 0.12 + (f % 2) * 0.08;
    // Two-segment naturally arching tapered coconut palm frond
    const g1 = new THREE.BoxGeometry(0.34, 0.04, fLen * 0.55);
    g1.translate(0, 0, fLen * 0.275);
    g1.rotateX(-rise);
    g1.rotateY(ang);
    g1.translate(topX, topY, topZ);
    pushGeom(buckets, foliageMat, g1, 0.4);

    const tipX = topX + Math.sin(ang) * (fLen * 0.52 * Math.cos(rise));
    const tipZ = topZ + Math.cos(ang) * (fLen * 0.52 * Math.cos(rise));
    const tipY = topY + fLen * 0.52 * Math.sin(rise);
    const g2 = new THREE.BoxGeometry(0.18, 0.03, fLen * 0.52);
    g2.translate(0, 0, fLen * 0.26);
    g2.rotateX(0.38);
    g2.rotateY(ang);
    g2.translate(tipX, tipY, tipZ);
    pushGeom(buckets, foliageMat, g2, 0.4);
  }
}
