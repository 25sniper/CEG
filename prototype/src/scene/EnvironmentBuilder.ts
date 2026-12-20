import * as THREE from 'three';
import { BatchRegistry } from './BatchRegistry';

/**
 * Upgraded Campus Grounds, Centennial Plaza, Sculpted Tiered Fountain,
 * Amphitheater Plaza Seating Ring, Perimeter Campus Ring Boulevard,
 * and Zen Lagoon Water Basins.
 * Preserves the exact 12 BatchRegistry material buckets expected by unit tests.
 */
export class EnvironmentBuilder {
  private batch: BatchRegistry;

  constructor(batchRegistry?: BatchRegistry) {
    this.batch = batchRegistry || new BatchRegistry();
  }

  public build(): void {
    this.buildGroundAndPlaza();
    this.buildFountain();
    this.buildWalkways();
    this.buildTrees();
    this.buildFurnishings();
  }

  public getBatchRegistry(): BatchRegistry {
    return this.batch;
  }

  private buildGroundAndPlaza(): void {
    // 1. Campus Extended Terrain (280m x 280m so outer university skyline sits on solid ground)
    const groundGeom = new THREE.PlaneGeometry(280, 280);
    groundGeom.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    this.batch.add('terrain_base', groundGeom);

    // 2. Centennial Plaza Slab (36m x 36m at Y = 0.04)
    const plazaGeom = new THREE.BoxGeometry(36, 0.06, 36);
    plazaGeom.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.03, 0));
    this.batch.add('paving_plaza', plazaGeom);

    // Plaza decorative granite/cobble border rim + central compass inlay ring
    const borderGeom = new THREE.BoxGeometry(37.6, 0.05, 37.6);
    borderGeom.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.025, 0));
    this.batch.add('paving_accent', borderGeom);

    const ringInlay = new THREE.RingGeometry(8.2, 9.4, 48);
    ringInlay.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    ringInlay.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.068, 0));
    this.batch.add('paving_accent', ringInlay);

    // 3. 4 Green Lawn Quadrangles (NE, NW, SE, SW) with stone perimeter curbing
    const quadOffsets = [
      { x: 38, z: -38 }, // NE: Zen Koi Sanctuary
      { x: -38, z: -38 }, // NW: Aero-Robotics Spaceport
      { x: 38, z: 38 },  // SE: Autumn Sculpture Market
      { x: -38, z: 38 }  // SW: Paleontology & Conservatory
    ];

    for (const q of quadOffsets) {
      const curb = new THREE.BoxGeometry(33.2, 0.14, 33.2);
      curb.applyMatrix4(new THREE.Matrix4().makeTranslation(q.x, 0.07, q.z));
      this.batch.add('paving_accent', curb);

      const lawn = new THREE.BoxGeometry(32.0, 0.16, 32.0);
      lawn.applyMatrix4(new THREE.Matrix4().makeTranslation(q.x, 0.09, q.z));
      this.batch.add('grass_lawn', lawn);
    }

    // 4. NE Quad Zen Koi Lagoon Basin (centered at (38, 0, -38))
    const lagoonRim = new THREE.CylinderGeometry(8.6, 9.0, 0.36, 32);
    lagoonRim.applyMatrix4(new THREE.Matrix4().makeTranslation(38, 0.18, -38));
    this.batch.add('fountain_stone', lagoonRim);

    const lagoonWater = new THREE.CylinderGeometry(7.9, 7.9, 0.24, 32);
    lagoonWater.applyMatrix4(new THREE.Matrix4().makeTranslation(38, 0.26, -38));
    this.batch.add('fountain_water', lagoonWater);

    // 5. NW Quad Aerospace Landing Apron Pad (paved circular concrete apron under KayKit Spaceport)
    const spaceApron = new THREE.CylinderGeometry(11.5, 11.8, 0.12, 24);
    spaceApron.applyMatrix4(new THREE.Matrix4().makeTranslation(-38, 0.19, -38));
    this.batch.add('paving_accent', spaceApron);

    // 6. SE Quad Cobble Sculpture & Market Terrace
    const marketTerrace = new THREE.BoxGeometry(16, 0.12, 16);
    marketTerrace.applyMatrix4(new THREE.Matrix4().makeTranslation(38, 0.19, 38));
    this.batch.add('paving_plaza', marketTerrace);

    // 7. Outer Campus Ring Boulevard Border (curbs framing the 65m ring road)
    for (const side of [-1, 1]) {
      const nsCurb = new THREE.BoxGeometry(126, 0.12, 0.6);
      nsCurb.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.06, side * 62));
      this.batch.add('paving_accent', nsCurb);

      const nsOuterCurb = new THREE.BoxGeometry(138, 0.12, 0.6);
      nsOuterCurb.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.06, side * 68));
      this.batch.add('paving_accent', nsOuterCurb);

      const ewCurb = new THREE.BoxGeometry(0.6, 0.12, 126);
      ewCurb.applyMatrix4(new THREE.Matrix4().makeTranslation(side * 62, 0.06, 0));
      this.batch.add('paving_accent', ewCurb);

      const ewOuterCurb = new THREE.BoxGeometry(0.6, 0.12, 138);
      ewOuterCurb.applyMatrix4(new THREE.Matrix4().makeTranslation(side * 68, 0.06, 0));
      this.batch.add('paving_accent', ewOuterCurb);
    }
  }

  private buildFountain(): void {
    // Stepped Octagonal/Circular Outer Coping Step (Radius 4.2m)
    const stepRing = new THREE.CylinderGeometry(4.2, 4.4, 0.18, 32);
    stepRing.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.09, 0));
    this.batch.add('fountain_stone', stepRing);

    // Tier 1 Outer Basin Wall (Radius 3.6m, Height 0.62m)
    const outerBasin = new THREE.CylinderGeometry(3.65, 3.75, 0.62, 32);
    outerBasin.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.36, 0));
    this.batch.add('fountain_stone', outerBasin);

    // Tier 1 Water Surface (Radius 3.25m at Y = 0.54m)
    const waterTier1 = new THREE.CylinderGeometry(3.25, 3.25, 0.14, 32);
    waterTier1.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.56, 0));
    this.batch.add('fountain_water', waterTier1);

    // Tier 2 Fluted Pedestal & Middle Bowl (Radius 1.9m)
    const midPedestal = new THREE.CylinderGeometry(0.95, 1.3, 0.65, 20);
    midPedestal.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.85, 0));
    this.batch.add('fountain_stone', midPedestal);

    const midBasin = new THREE.CylinderGeometry(1.95, 1.45, 0.42, 28);
    midBasin.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.25, 0));
    this.batch.add('fountain_stone', midBasin);

    // Tier 2 Water Disk
    const waterTier2 = new THREE.CylinderGeometry(1.65, 1.65, 0.1, 28);
    waterTier2.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.42, 0));
    this.batch.add('fountain_water', waterTier2);

    // Tier 3 Sculpted Spout Pedestal & Jet Finial Nozzle
    const topSpout = new THREE.CylinderGeometry(0.32, 0.68, 0.85, 20);
    topSpout.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.82, 0));
    this.batch.add('fountain_stone', topSpout);

    const nozzleCrown = new THREE.CylinderGeometry(0.45, 0.28, 0.22, 16);
    nozzleCrown.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 2.25, 0));
    this.batch.add('metal_dark', nozzleCrown);
  }

  private buildWalkways(): void {
    // 4 Cardinal Promenades with decorative darker accent borders
    const walks = [
      { w: 6.4, d: 17.5, x: 0, z: -26.5, bw: 7.4, bd: 17.5 }, // North to CS
      { w: 6.4, d: 18.0, x: 0, z: 27.0, bw: 7.4, bd: 18.0 },  // South to Admin
      { w: 17.5, d: 6.4, x: 26.5, z: 0, bw: 17.5, bd: 7.4 },  // East to Arts
      { w: 16.5, d: 6.4, x: -26.0, z: 0, bw: 16.5, bd: 7.4 }, // West to Science
    ];

    for (const wk of walks) {
      const border = new THREE.BoxGeometry(wk.bw, 0.032, wk.bd);
      border.applyMatrix4(new THREE.Matrix4().makeTranslation(wk.x, 0.016, wk.z));
      this.batch.add('paving_accent', border);

      const walk = new THREE.BoxGeometry(wk.w, 0.04, wk.d);
      walk.applyMatrix4(new THREE.Matrix4().makeTranslation(wk.x, 0.025, wk.z));
      this.batch.add('paving_plaza', walk);
    }

    // Diagonal Corner Garden Pathways linking Centennial Plaza to the 4 Quads
    const diagAngles = [
      { x: 18.5, z: -18.5, rot: -Math.PI / 4 },
      { x: -18.5, z: -18.5, rot: Math.PI / 4 },
      { x: 18.5, z: 18.5, rot: Math.PI / 4 },
      { x: -18.5, z: 18.5, rot: -Math.PI / 4 },
    ];
    for (const dg of diagAngles) {
      const p = new THREE.BoxGeometry(3.2, 0.05, 11.5);
      p.applyMatrix4(new THREE.Matrix4().makeTranslation(dg.x, 0.045, dg.z).multiply(new THREE.Matrix4().makeRotationY(dg.rot)));
      this.batch.add('paving_plaza', p);
    }
  }

  private buildTrees(): void {
    // Sculpted Corner Boxwood Planters around the Plaza corners (replaces primitive cones;
    // lush Quaternius GLB trees & shrubs are layered around/above via CampusCollectionEnhancer)
    const planterCoords = [
      { x: 14, z: 14 },
      { x: -14, z: 14 },
      { x: 14, z: -14 },
      { x: -14, z: -14 },
    ];

    for (const pc of planterCoords) {
      // Raised stone planter box
      const box = new THREE.BoxGeometry(3.4, 0.45, 3.4);
      box.applyMatrix4(new THREE.Matrix4().makeTranslation(pc.x, 0.225, pc.z));
      this.batch.add('fountain_stone', box);

      // Soil/trunk root base + trimmed multi-tier ornamental shrubs (preserves tree_trunk, foliage_dark, foliage_light buckets)
      const rootStem = new THREE.CylinderGeometry(0.18, 0.24, 0.5, 8);
      rootStem.applyMatrix4(new THREE.Matrix4().makeTranslation(pc.x, 0.45, pc.z));
      this.batch.add('tree_trunk', rootStem);

      const hedgeBase = new THREE.BoxGeometry(2.8, 0.36, 2.8);
      hedgeBase.applyMatrix4(new THREE.Matrix4().makeTranslation(pc.x, 0.58, pc.z));
      this.batch.add('foliage_dark', hedgeBase);

      const hedgeTop = new THREE.BoxGeometry(2.2, 0.14, 2.2);
      hedgeTop.applyMatrix4(new THREE.Matrix4().makeTranslation(pc.x, 0.76, pc.z));
      this.batch.add('foliage_light', hedgeTop);
    }
  }

  private buildFurnishings(): void {
    // Curved-Feel Amphitheater Benches around Centennial Plaza (NE, NW, SE, SW arcs at r=7.2m)
    const benchAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75];
    for (const ang of benchAngles) {
      const bx = Math.cos(ang) * 7.2;
      const bz = Math.sin(ang) * 7.2;
      const rotY = -ang + Math.PI / 2;

      const mRot = new THREE.Matrix4().makeRotationY(rotY);

      const base = new THREE.BoxGeometry(3.6, 0.38, 0.72);
      base.applyMatrix4(new THREE.Matrix4().makeTranslation(bx, 0.19, bz).multiply(mRot));
      this.batch.add('fountain_stone', base);

      const seat = new THREE.BoxGeometry(3.5, 0.09, 0.68);
      seat.applyMatrix4(new THREE.Matrix4().makeTranslation(bx, 0.43, bz).multiply(mRot));
      this.batch.add('wood_bench', seat);

      const back = new THREE.BoxGeometry(3.5, 0.42, 0.09);
      const backOffset = new THREE.Vector3(0, 0.68, 0.29).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      back.applyMatrix4(new THREE.Matrix4().makeTranslation(bx + backOffset.x, backOffset.y, bz + backOffset.z).multiply(mRot));
      this.batch.add('wood_bench', back);
    }

    // Promenade Benches (4 cardinal pairs)
    const benchPositions = [
      { x: -4.6, z: -25, rotY: Math.PI / 2 },
      { x: 4.6, z: -25, rotY: -Math.PI / 2 },
      { x: -4.6, z: 25, rotY: Math.PI / 2 },
      { x: 4.6, z: 25, rotY: -Math.PI / 2 },
    ];
    for (const bp of benchPositions) {
      const mRot = new THREE.Matrix4().makeRotationY(bp.rotY);

      const seat = new THREE.BoxGeometry(2.2, 0.1, 0.62);
      seat.applyMatrix4(new THREE.Matrix4().makeTranslation(bp.x, 0.45, bp.z).multiply(mRot));
      this.batch.add('wood_bench', seat);

      const backOffset = new THREE.Vector3(0, 0.76, -0.26).applyAxisAngle(new THREE.Vector3(0, 1, 0), bp.rotY);
      const back = new THREE.BoxGeometry(2.2, 0.46, 0.08);
      back.applyMatrix4(new THREE.Matrix4().makeTranslation(bp.x + backOffset.x, backOffset.y, bp.z + backOffset.z).multiply(mRot));
      this.batch.add('wood_bench', back);

      const legs = new THREE.BoxGeometry(1.9, 0.42, 0.52);
      legs.applyMatrix4(new THREE.Matrix4().makeTranslation(bp.x, 0.21, bp.z).multiply(mRot));
      this.batch.add('metal_dark', legs);
    }

    // Plaza Corner Bollard Accent Lanterns (ornate full streetlamps come from PolyHaven & Quaternius GLBs)
    const bollardCoords = [
      { x: -4.5, z: -17.5 }, { x: 4.5, z: -17.5 },
      { x: -4.5, z: 17.5 },  { x: 4.5, z: 17.5 },
      { x: -17.5, z: -4.5 }, { x: -17.5, z: 4.5 },
      { x: 17.5, z: -4.5 },  { x: 17.5, z: 4.5 },
    ];
    for (const bc of bollardCoords) {
      const post = new THREE.CylinderGeometry(0.11, 0.14, 0.9, 10);
      post.applyMatrix4(new THREE.Matrix4().makeTranslation(bc.x, 0.45, bc.z));
      this.batch.add('metal_dark', post);

      const cap = new THREE.CylinderGeometry(0.14, 0.14, 0.18, 10);
      cap.applyMatrix4(new THREE.Matrix4().makeTranslation(bc.x, 0.96, bc.z));
      this.batch.add('lamp_glow', cap);
    }
  }
}
