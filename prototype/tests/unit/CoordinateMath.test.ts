import { describe, it, expect } from 'vitest';

/**
 * Coordinate Math & Spatial Zones Unit Tests
 * Covers F2 (3D Campus Scene Layout) and F5 (Ghost Clip & Spatial Zones)
 * Authoritative source: PROJECT.md § 1. Scene & Coordinates Contract
 */

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface AABB {
  min: Vector3D;
  max: Vector3D;
}

export const CAMPUS_CONTRACT = {
  ORIGIN: { x: 0, y: 0, z: 0 },
  DEFAULT_SPAWN: { x: 0, y: 1.8, z: 15 },
  SPAWN_LOOK_TARGET: { x: 0, y: 1.8, z: 0 },
  PLAZA_BOUNDS: {
    min: { x: -18, y: 0, z: -18 },
    max: { x: 18, y: 10, z: 18 },
  },
  BUILDINGS: {
    NORTH: {
      id: 'computer-science',
      name: 'Computer Science & Engineering Hall',
      center: { x: 0, y: 0, z: -46 },
      markerPosition: { x: 0, y: 1.5, z: -46 },
      bounds: { min: { x: -20, y: 0, z: -66 }, max: { x: 20, y: 24, z: -26 } },
    },
    EAST: {
      id: 'arts-humanities',
      name: 'Arts & Humanities Pavilion',
      center: { x: 46, y: 0, z: 0 },
      markerPosition: { x: 46, y: 1.5, z: 0 },
      bounds: { min: { x: 26, y: 0, z: -20 }, max: { x: 66, y: 20, z: 20 } },
    },
    WEST: {
      id: 'science-innovation',
      name: 'Science & Innovation Lab',
      center: { x: -46, y: 0, z: 0 },
      markerPosition: { x: -46, y: 1.5, z: 0 },
      bounds: { min: { x: -66, y: 0, z: -20 }, max: { x: -26, y: 22, z: 20 } },
    },
    SOUTH: {
      id: 'administration',
      name: 'Administration Center & Clocktower',
      center: { x: 0, y: 0, z: 46 },
      markerPosition: { x: 0, y: 1.5, z: 46 },
      bounds: { min: { x: -20, y: 0, z: 26 }, max: { x: 20, y: 35, z: 66 } },
    },
  },
};

export function isPointInsideAABB(point: Vector3D, box: AABB): boolean {
  return (
    point.x >= box.min.x && point.x <= box.max.x &&
    point.y >= box.min.y && point.y <= box.max.y &&
    point.z >= box.min.z && point.z <= box.max.z
  );
}

export function resolveSpatialZone(pos: Vector3D): string {
  if (isPointInsideAABB(pos, CAMPUS_CONTRACT.BUILDINGS.NORTH.bounds)) {
    return 'Computer Science & Engineering Hall';
  }
  if (isPointInsideAABB(pos, CAMPUS_CONTRACT.BUILDINGS.EAST.bounds)) {
    return 'Arts & Humanities Pavilion';
  }
  if (isPointInsideAABB(pos, CAMPUS_CONTRACT.BUILDINGS.WEST.bounds)) {
    return 'Science & Innovation Lab';
  }
  if (isPointInsideAABB(pos, CAMPUS_CONTRACT.BUILDINGS.SOUTH.bounds)) {
    return 'Administration Center & Clocktower';
  }
  if (isPointInsideAABB(pos, CAMPUS_CONTRACT.PLAZA_BOUNDS)) {
    return 'Centennial Plaza';
  }
  return 'Campus Grounds';
}

export function euclideanDistance(a: Vector3D, b: Vector3D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function horizontalDistance(a: Vector3D, b: Vector3D): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

describe('CoordinateMath & Spatial Zones', () => {
  // Tier 1: Feature Coverage (F2, F5)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F2.1: World origin is centered at (0, 0, 0) with fountain at ground level', () => {
      expect(CAMPUS_CONTRACT.ORIGIN).toEqual({ x: 0, y: 0, z: 0 });
      expect(CAMPUS_CONTRACT.ORIGIN.y).toBe(0);
    });

    it('T1.F2.2: Centennial Plaza bounds span x in [-18, 18] and z in [-18, 18]', () => {
      const { min, max } = CAMPUS_CONTRACT.PLAZA_BOUNDS;
      expect(min.x).toBe(-18);
      expect(max.x).toBe(18);
      expect(min.z).toBe(-18);
      expect(max.z).toBe(18);
      expect(max.x - min.x).toBe(36); // 36m plaza width
      expect(max.z - min.z).toBe(36); // 36m plaza depth
    });

    it('T1.F2.3: North Building center is (0, 0, -46) with marker at (0, 1.5, -46)', () => {
      const b = CAMPUS_CONTRACT.BUILDINGS.NORTH;
      expect(b.center).toEqual({ x: 0, y: 0, z: -46 });
      expect(b.markerPosition).toEqual({ x: 0, y: 1.5, z: -46 });
    });

    it('T1.F2.4: East, West, South buildings are placed at 46m cardinal radius', () => {
      const east = CAMPUS_CONTRACT.BUILDINGS.EAST;
      const west = CAMPUS_CONTRACT.BUILDINGS.WEST;
      const south = CAMPUS_CONTRACT.BUILDINGS.SOUTH;

      expect(east.center).toEqual({ x: 46, y: 0, z: 0 });
      expect(east.markerPosition).toEqual({ x: 46, y: 1.5, z: 0 });

      expect(west.center).toEqual({ x: -46, y: 0, z: 0 });
      expect(west.markerPosition).toEqual({ x: -46, y: 1.5, z: 0 });

      expect(south.center).toEqual({ x: 0, y: 0, z: 46 });
      expect(south.markerPosition).toEqual({ x: 0, y: 1.5, z: 46 });
    });

    it('T1.F2.5: Default camera spawn is (0, 1.8, 15) looking North toward (0, 1.8, 0)', () => {
      expect(CAMPUS_CONTRACT.DEFAULT_SPAWN).toEqual({ x: 0, y: 1.8, z: 15 });
      expect(CAMPUS_CONTRACT.SPAWN_LOOK_TARGET).toEqual({ x: 0, y: 1.8, z: 0 });
      expect(CAMPUS_CONTRACT.DEFAULT_SPAWN.y).toBeCloseTo(1.8, 2); // 1.8m eye level
    });

    it('T1.F5.1: Spatial zone resolution maps points in plaza to Centennial Plaza', () => {
      expect(resolveSpatialZone({ x: 0, y: 1.8, z: 0 })).toBe('Centennial Plaza');
      expect(resolveSpatialZone({ x: 10, y: 1.0, z: -10 })).toBe('Centennial Plaza');
    });

    it('T1.F5.2: Spatial zone resolution maps points in buildings to respective building names', () => {
      expect(resolveSpatialZone({ x: 0, y: 1.5, z: -46 })).toBe('Computer Science & Engineering Hall');
      expect(resolveSpatialZone({ x: 46, y: 1.5, z: 0 })).toBe('Arts & Humanities Pavilion');
      expect(resolveSpatialZone({ x: -46, y: 1.5, z: 0 })).toBe('Science & Innovation Lab');
      expect(resolveSpatialZone({ x: 0, y: 1.5, z: 46 })).toBe('Administration Center & Clocktower');
    });
  });

  // Tier 2: Boundary & Corner Cases (F2, F5)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F2.b1: Exact plaza boundary edges resolve accurately', () => {
      expect(resolveSpatialZone({ x: 18.0, y: 1.0, z: 0 })).toBe('Centennial Plaza');
      expect(resolveSpatialZone({ x: -18.0, y: 1.0, z: 0 })).toBe('Centennial Plaza');
      expect(resolveSpatialZone({ x: 0, y: 1.0, z: 18.0 })).toBe('Centennial Plaza');
      expect(resolveSpatialZone({ x: 0, y: 1.0, z: -18.0 })).toBe('Centennial Plaza');
      // Point 1cm outside plaza boundary
      expect(resolveSpatialZone({ x: 18.01, y: 1.0, z: 0 })).toBe('Campus Grounds');
    });

    it('T2.F2.b2: High altitude coordinate (y = 150m) resolves to Campus Grounds without exception', () => {
      const highPoint = { x: 0, y: 150, z: 0 };
      expect(resolveSpatialZone(highPoint)).toBe('Campus Grounds');
    });

    it('T2.F2.b3: Far out-of-bounds coordinates (500m away) resolve safely', () => {
      const farPoint = { x: 500, y: 0, z: -500 };
      expect(resolveSpatialZone(farPoint)).toBe('Campus Grounds');
    });

    it('T2.F5.b1: Ghost clip maintains smooth position continuity passing through wall boundary', () => {
      // Simulating passing through south wall of North Building (z = -26 to z = -27)
      const outsideWall = { x: 0, y: 1.8, z: -25 };
      const insideWall = { x: 0, y: 1.8, z: -27 };
      
      const zoneBefore = resolveSpatialZone(outsideWall);
      const zoneAfter = resolveSpatialZone(insideWall);
      
      expect(zoneBefore).toBe('Campus Grounds');
      expect(zoneAfter).toBe('Computer Science & Engineering Hall');
      
      const stepDistance = euclideanDistance(outsideWall, insideWall);
      expect(stepDistance).toBeCloseTo(2.0, 5);
    });

    it('T2.F5.b2: Euclidean and horizontal distance functions handle negative coords and zero distance', () => {
      const p1 = { x: -46, y: 1.5, z: 0 };
      const p2 = { x: 46, y: 1.5, z: 0 };
      expect(horizontalDistance(p1, p2)).toBe(92);
      expect(euclideanDistance(p1, p1)).toBe(0);
      expect(euclideanDistance(p1, { x: -46, y: 11.5, z: 0 })).toBe(10);
    });
  });
});
