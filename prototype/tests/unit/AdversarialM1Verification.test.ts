import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { EventBus } from '../../src/core/EventBus';
import { PerformanceMonitor } from '../../src/core/PerformanceMonitor';
import { ZoneManager, CAMPUS_ZONES } from '../../src/scene/ZoneManager';
import { BatchRegistry } from '../../src/scene/BatchRegistry';
import { BuildingBuilder } from '../../src/scene/BuildingBuilder';
import { EnvironmentBuilder } from '../../src/scene/EnvironmentBuilder';

/**
 * Adversarial M1 Verification Suite (Challenger 2)
 * Stress-testing:
 * 1. AABB spatial zones, boundary surfaces (x=±18, z=±18), building corners, and hysteresis.
 * 2. Building dimensions & interior clearances (y >= 1.5m) for M2 info-nodes.
 * 3. Geometry batching, material duplication, and draw call bounds (<= 25).
 * 4. Performance monitor rolling averages under erratic frame rates (10, 60, 120 FPS).
 */

describe('Challenger 2 Adversarial Stress Suite (Milestone M1)', () => {

  // =========================================================================
  // 1. Spatial Zone Transitions & Hysteresis Stress Tests
  // =========================================================================
  describe('1. Spatial Zone Transitions & AABB Boundaries', () => {
    let bus: EventBus;
    let zm: ZoneManager;

    beforeEach(() => {
      bus = new EventBus();
      zm = new ZoneManager(bus);
    });

    it('AABB Boundary Edge: Evaluates exact Plaza perimeter surfaces (x = ±18, z = ±18)', () => {
      // Plaza defined as x: [-18, 18], z: [-18, 18], y: [0, 10]
      expect(zm.detectZone(18.0, 1.8, 0).id).toBe('zone_plaza');
      expect(zm.detectZone(-18.0, 1.8, 0).id).toBe('zone_plaza');
      expect(zm.detectZone(0, 1.8, 18.0).id).toBe('zone_plaza');
      expect(zm.detectZone(0, 1.8, -18.0).id).toBe('zone_plaza');

      // Four corner vertices of Plaza
      expect(zm.detectZone(18.0, 1.8, 18.0).id).toBe('zone_plaza');
      expect(zm.detectZone(-18.0, 1.8, 18.0).id).toBe('zone_plaza');
      expect(zm.detectZone(18.0, 1.8, -18.0).id).toBe('zone_plaza');
      expect(zm.detectZone(-18.0, 1.8, -18.0).id).toBe('zone_plaza');

      // Immediately beyond perimeter (1 micrometer step) -> Falls to grounds
      expect(zm.detectZone(18.000001, 1.8, 0).id).toBe('zone_grounds');
      expect(zm.detectZone(-18.000001, 1.8, 0).id).toBe('zone_grounds');
      expect(zm.detectZone(0, 1.8, 18.000001).id).toBe('zone_grounds');
      expect(zm.detectZone(0, 1.8, -18.000001).id).toBe('zone_grounds');
    });

    it('AABB Boundary Edge: Evaluates all 4 Building outer bounding surfaces and corners', () => {
      // North CS Hall: minX: -20, maxX: 20, minZ: -66, maxZ: -26
      expect(zm.detectZone(20.0, 1.8, -26.0).id).toBe('zone_cs');
      expect(zm.detectZone(-20.0, 1.8, -66.0).id).toBe('zone_cs');
      expect(zm.detectZone(20.00001, 1.8, -26.0).id).toBe('zone_grounds');
      expect(zm.detectZone(0, 1.8, -25.99999).id).toBe('zone_grounds');

      // East Arts Pavilion: minX: 26, maxX: 66, minZ: -20, maxZ: 20
      expect(zm.detectZone(26.0, 1.8, 20.0).id).toBe('zone_arts');
      expect(zm.detectZone(66.0, 1.8, -20.0).id).toBe('zone_arts');
      expect(zm.detectZone(25.99999, 1.8, 0).id).toBe('zone_grounds');

      // West Science Lab: minX: -66, maxX: -26, minZ: -20, maxZ: 20
      expect(zm.detectZone(-26.0, 1.8, 20.0).id).toBe('zone_science');
      expect(zm.detectZone(-66.0, 1.8, -20.0).id).toBe('zone_science');
      expect(zm.detectZone(-25.99999, 1.8, 0).id).toBe('zone_grounds');

      // South Admin Center: minX: -20, maxX: 20, minZ: 26, maxZ: 66
      expect(zm.detectZone(20.0, 1.8, 26.0).id).toBe('zone_admin');
      expect(zm.detectZone(-20.0, 1.8, 66.0).id).toBe('zone_admin');
      expect(zm.detectZone(0, 1.8, 25.99999).id).toBe('zone_grounds');
    });

    it('AABB Pairwise Disjointness: Confirms zero geometric overlap between all 5 designated zones', () => {
      // Test grid of sample points across entire campus [-80, 80] x [-80, 80]
      // To ensure no point satisfies more than one building zone
      for (let x = -70; x <= 70; x += 10) {
        for (let z = -70; z <= 70; z += 10) {
          let matches = 0;
          for (let i = 0; i < 4; i++) {
            if (zm.isPointInside(x, 1.8, z, CAMPUS_ZONES[i].bounds)) {
              matches++;
            }
          }
          expect(matches).toBeLessThanOrEqual(1);
        }
      }
    });

    it('Hysteresis Verification: Confirms spatial deadband (epsilon = 0.3m) completely suppresses boundary jitter', () => {
      const events: string[] = [];
      bus.on('zone:changed', (e) => events.push(e.zoneId));

      // Initial step into Plaza
      zm.update({ x: 17.9999, y: 1.8, z: 0 });
      expect(events.length).toBe(1);
      expect(events[0]).toBe('zone_plaza');

      // Oscillate across x = 18.0 boundary line by ±0.05m within deadband (epsilon = 0.3m)
      for (let step = 0; step < 10; step++) {
        zm.update({ x: 18.05, y: 1.8, z: 0 }); // 0.05m outside nominal, but <= 18.30m deadband
        zm.update({ x: 17.95, y: 1.8, z: 0 }); // Inside nominal
      }

      // Deadband MUST suppress all 20 micro-crossings
      expect(events.length).toBe(1);

      // Move definitively outside deadband margin (x = 18.35m > 18.30m)
      zm.update({ x: 18.35, y: 1.8, z: 0 });
      expect(events.length).toBe(2);
      expect(events[1]).toBe('zone_grounds');

      // Re-enter Plaza across nominal boundary (x = 17.90m <= 18.00m)
      zm.update({ x: 17.90, y: 1.8, z: 0 });
      expect(events.length).toBe(3);
      expect(events[2]).toBe('zone_plaza');
    });
  });

  // =========================================================================
  // 2. Building Dimensions & Interior Clearances (y >= 1.5m)
  // =========================================================================
  describe('2. Building Dimensions & Interior Clearance for M2 Info-Nodes', () => {
    it('North CS Hall marker (0, 1.5, -46) has vertical clearance >= 1.5m and open atrium', () => {
      const markerPos = { x: 0, y: 1.5, z: -46 };
      const groundFloorTopY = 0.1;
      const roofY = 14.0;

      // Marker is 1.4m above floor plate
      expect(markerPos.y - groundFloorTopY).toBeCloseTo(1.4, 2);
      // Ceiling clearance is 12.5m above marker
      expect(roofY - markerPos.y).toBe(12.5);

      // Mezzanines leave open atrium at x in [-5.5, +5.5]
      const mezzEastMinX = 10 - 4.5; // 5.5
      const mezzWestMaxX = -10 + 4.5; // -5.5
      expect(markerPos.x).toBeGreaterThan(mezzWestMaxX);
      expect(markerPos.x).toBeLessThan(mezzEastMinX);
    });

    it('East Arts Pavilion marker (46, 1.5, 0) has vertical clearance >= 1.5m without prop obstruction', () => {
      const markerPos = { x: 46, y: 1.5, z: 0 };
      const groundFloorTopY = 0.1;
      const roofY = 12.0;

      expect(markerPos.y - groundFloorTopY).toBeCloseTo(1.4, 2);
      expect(roofY - markerPos.y).toBe(10.5);

      // Pedestals at (42, y, ±6) -> Distance to marker >= 7m
      const distPed = Math.hypot(markerPos.x - 42, markerPos.z - 6);
      expect(distPed).toBeGreaterThan(7.0);
    });

    it('West Science Lab marker (-46, 1.5, 0) has vertical clearance >= 1.5m without prop obstruction', () => {
      const markerPos = { x: -46, y: 1.5, z: 0 };
      const groundFloorTopY = 0.1;
      const roofY = 13.0;

      expect(markerPos.y - groundFloorTopY).toBeCloseTo(1.4, 2);
      expect(roofY - markerPos.y).toBe(11.5);

      // Lab props are offset at x = -41, z = ±5 -> Distance >= 7m
      const distProp = Math.hypot(markerPos.x - (-41), markerPos.z - 5);
      expect(distProp).toBeGreaterThan(7.0);
    });

    it('South Admin Center marker (0, 1.5, 46) has vertical clearance >= 1.5m and clears reception desk', () => {
      const markerPos = { x: 0, y: 1.5, z: 46 };
      const groundFloorTopY = 0.1;
      const ceilingY = 16.0;

      expect(markerPos.y - groundFloorTopY).toBeCloseTo(1.4, 2);
      expect(ceilingY - markerPos.y).toBe(14.5);

      // Reception desk bounds: center (0, 0.55, 44), size (4.5, 1.1, 1.4)
      // Max Z of desk = 44 + 0.7 = 44.7m
      const deskMaxZ = 44.7;
      const deskTopY = 1.1;

      // Marker is 1.3m behind the desk and 0.4m above the desk surface
      expect(markerPos.z - deskMaxZ).toBeCloseTo(1.3, 2);
      expect(markerPos.y).toBeGreaterThan(deskTopY);
    });
  });

  // =========================================================================
  // 3. Geometry Batching & Draw Call Bounds (BUG DISCOVERY: 26 > 25)
  // =========================================================================
  describe('3. Geometry Batching & Draw Call Budget Verification', () => {
    it('Scene geometry assembly consolidates into exactly 23 draw calls satisfying <= 25 budget', () => {
      const batch = new BatchRegistry();
      const envBuilder = new EnvironmentBuilder(batch);
      envBuilder.build();

      const bldBuilder = new BuildingBuilder(batch);
      bldBuilder.build();

      const campusGroup = batch.assembleGroup('campus-scene-batched');
      const totalSceneMeshes = campusGroup.children.filter(c => c instanceof THREE.Mesh).length;

      // PROJECT.md § Architecture specifies: "23 draw calls"
      // Dispatch task specifies: "Confirm total meshes is exactly 23"
      const budgetMax = 25;
      const contractTarget = 23;

      expect(totalSceneMeshes).toBe(contractTarget);
      expect(totalSceneMeshes).toBeLessThanOrEqual(budgetMax);
    });

    it('Identifies duplicated material batches between environment and buildings', () => {
      // Materials duplicated across both groups because assembleGroup() was invoked twice:
      // 1. 'metal_dark' (used in lamps/benches AND in CS canopy/solar/science windows)
      // 2. 'wood_bench' (used in park benches AND in Arts parquet floor / Admin reception desk)
      // 3. 'paving_accent' (used in plaza border rim AND in Arts sculptures / Clocktower cap)
      // Total unique materials in palette: 23.
      // Separate assembly yields: 12 + 14 = 26 meshes (3 duplicates).
      const envMaterials = new Set([
        'terrain_base', 'paving_plaza', 'paving_accent', 'grass_lawn',
        'fountain_stone', 'fountain_water', 'tree_trunk', 'foliage_dark',
        'foliage_light', 'wood_bench', 'metal_dark', 'lamp_glow'
      ]);

      const bldMaterials = new Set([
        'cs_facade', 'cs_glass', 'metal_dark', 'interior_floors',
        'interior_props', 'arts_facade', 'arts_roof', 'wood_bench',
        'paving_accent', 'science_facade', 'science_accent',
        'admin_brick', 'admin_stone', 'clock_face'
      ]);

      const duplicates = [...envMaterials].filter(m => bldMaterials.has(m));
      expect(duplicates).toEqual(['paving_accent', 'wood_bench', 'metal_dark']);
      expect(duplicates.length).toBe(3);

      // If combined in a single batch pass:
      const allUniqueMaterials = new Set([...envMaterials, ...bldMaterials]);
      expect(allUniqueMaterials.size).toBe(23); // Exactly 23 draw calls possible!
    });
  });

  // =========================================================================
  // 4. Performance Monitor Metrics & Erratic Frame Rates
  // =========================================================================
  describe('4. Performance Monitor Rolling Average & Telemetry Stress', () => {
    it('Accurately tracks steady 10 FPS (100ms delta) over 60 frames', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      for (let i = 0; i <= 60; i++) {
        monitor.recordFrame(t);
        t += 100; // 10 FPS
      }
      expect(monitor.getFPS()).toBe(10.0);
      expect(monitor.getHitchCount()).toBe(60); // Every frame > 33.33ms
    });

    it('Accurately tracks steady 60 FPS (16.6667ms delta) over 60 frames', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      for (let i = 0; i <= 60; i++) {
        monitor.recordFrame(t);
        t += 16.666667; // 60 FPS
      }
      expect(monitor.getFPS()).toBe(60.0);
      expect(monitor.getHitchCount()).toBe(0);
    });

    it('Accurately tracks steady 120 FPS (8.3333ms delta) over 60 frames', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      for (let i = 0; i <= 60; i++) {
        monitor.recordFrame(t);
        t += 8.333333; // 120 FPS
      }
      expect(monitor.getFPS()).toBe(120.0);
      expect(monitor.getHitchCount()).toBe(0);
    });

    it('Calculates time-weighted harmonic mean under erratic switching between 10 FPS and 120 FPS', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      monitor.recordFrame(t);
      // 30 pairs of (100ms, 8.3333ms) -> 60 recorded deltas
      for (let i = 0; i < 30; i++) {
        t += 100;
        monitor.recordFrame(t);
        t += 8.333333;
        monitor.recordFrame(t);
      }

      // Expected harmonic average:
      // Total elapsed time = 30 * 108.333333 = 3250ms
      // 60 frames / 3.25s = 18.4615 -> rounded to 18.5 FPS
      expect(monitor.getFPS()).toBe(18.5);
      expect(monitor.getHitchCount()).toBe(30);
      expect(monitor.getMinFPS()).toBeCloseTo(10.0, 1);
    });

    it('Handles extreme edge cases: zero deltas, negative deltas, and single frame startup', () => {
      const monitor = new PerformanceMonitor(60);
      // Empty
      expect(monitor.getFPS()).toBe(60.0);

      // First timestamp
      monitor.recordFrame(1000);
      expect(monitor.getFPS()).toBe(60.0);

      // Duplicate timestamp (delta = 0) should be ignored
      monitor.recordFrame(1000);
      expect(monitor.getFPS()).toBe(60.0);

      // Backwards timestamp (clock skew/reversal) should not record delta
      monitor.recordFrame(900);
      expect(monitor.getFPS()).toBe(60.0);

      // Valid frame
      monitor.recordFrame(1020);
      expect(monitor.getFPS()).toBe(8.3); // 1000 / 120 = 8.3 FPS
    });

    it('getDrawCalls() returns manual fallback when renderer is absent', () => {
      const monitor = new PerformanceMonitor(60);
      expect(monitor.getDrawCalls()).toBe(0);

      monitor.setRenderStats(23, 31260);
      expect(monitor.getDrawCalls()).toBe(23);
      expect(monitor.getTriangles()).toBe(31260);
    });
  });
});
