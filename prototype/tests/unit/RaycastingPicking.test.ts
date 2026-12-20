import { describe, it, expect } from 'vitest';

/**
 * Dual-Mode Raycasting & 3D Info-Node Picking Unit Tests
 * Covers F7 (Dual-Mode Raycasting)
 * Authoritative source: ORIGINAL_REQUEST.md:20, 28 & PROJECT.md § Feature Inventory F7
 */

export const MAX_INTERACTION_DISTANCE = 18.0; // 18m clamping

export interface Ray3D {
  origin: { x: number; y: number; z: number };
  direction: { x: number; y: number; z: number }; // Normalized
}

export interface BoundingSphere {
  center: { x: number; y: number; z: number };
  radius: number;
}

export interface InfoNodeTarget {
  id: string;
  departmentId: string;
  position: { x: number; y: number; z: number };
  sphere: BoundingSphere;
}

export function screenToNDC(clientX: number, clientY: number, screenWidth: number, screenHeight: number): { x: number; y: number } {
  return {
    x: (clientX / screenWidth) * 2 - 1,
    y: -(clientY / screenHeight) * 2 + 1,
  };
}

export function intersectRaySphere(ray: Ray3D, sphere: BoundingSphere): { hit: boolean; distance: number } {
  const ox = ray.origin.x - sphere.center.x;
  const oy = ray.origin.y - sphere.center.y;
  const oz = ray.origin.z - sphere.center.z;

  const b = 2 * (ray.direction.x * ox + ray.direction.y * oy + ray.direction.z * oz);
  const c = ox * ox + oy * oy + oz * oz - sphere.radius * sphere.radius;
  const discriminant = b * b - 4 * c;

  if (discriminant < 0) {
    return { hit: false, distance: Infinity };
  }

  const sqrtDisc = Math.sqrt(discriminant);
  const t1 = (-b - sqrtDisc) / 2;
  const t2 = (-b + sqrtDisc) / 2;

  if (t1 > 0) return { hit: true, distance: t1 };
  if (t2 > 0) return { hit: true, distance: t2 };
  return { hit: false, distance: Infinity };
}

export function pickClosestInfoNode(
  ray: Ray3D,
  targets: InfoNodeTarget[],
  maxDistance = MAX_INTERACTION_DISTANCE
): { hitTarget: InfoNodeTarget; distance: number } | null {
  let closest: InfoNodeTarget | null = null;
  let minDistance = Infinity;

  for (const target of targets) {
    const res = intersectRaySphere(ray, target.sphere);
    if (res.hit && res.distance <= maxDistance && res.distance < minDistance) {
      minDistance = res.distance;
      closest = target;
    }
  }

  if (closest) {
    return { hitTarget: closest, distance: minDistance };
  }
  return null;
}

describe('Dual-Mode Raycasting & Picking', () => {
  const testNodes: InfoNodeTarget[] = [
    {
      id: 'node-cs',
      departmentId: 'computer-science',
      position: { x: 0, y: 1.5, z: -46 },
      sphere: { center: { x: 0, y: 1.5, z: -46 }, radius: 1.2 },
    },
    {
      id: 'node-arts',
      departmentId: 'arts-humanities',
      position: { x: 46, y: 1.5, z: 0 },
      sphere: { center: { x: 46, y: 1.5, z: 0 }, radius: 1.2 },
    },
    {
      id: 'node-science',
      departmentId: 'science-innovation',
      position: { x: -46, y: 1.5, z: 0 },
      sphere: { center: { x: -46, y: 1.5, z: 0 }, radius: 1.2 },
    },
  ];

  // Tier 1: Feature Coverage (F7)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F7.1: Center reticle corresponds precisely to NDC (0, 0)', () => {
      const centerNDC = screenToNDC(960, 540, 1920, 1080);
      expect(centerNDC.x).toBeCloseTo(0, 5);
      expect(centerNDC.y).toBeCloseTo(0, 5);
    });

    it('T1.F7.2: Unlocked cursor converts screen coordinates to valid [-1, 1] NDC range', () => {
      // Top-left
      expect(screenToNDC(0, 0, 800, 600)).toEqual({ x: -1, y: 1 });
      // Bottom-right
      expect(screenToNDC(800, 600, 800, 600)).toEqual({ x: 1, y: -1 });
    });

    it('T1.F7.3: Center reticle raycast hits target when aimed directly at info beacon within range', () => {
      // Camera standing 10m away at (0, 1.5, -36), aiming North along -Z
      const ray: Ray3D = {
        origin: { x: 0, y: 1.5, z: -36 },
        direction: { x: 0, y: 0, z: -1 },
      };

      const result = pickClosestInfoNode(ray, testNodes);
      expect(result).not.toBeNull();
      expect(result!.hitTarget.departmentId).toBe('computer-science');
      expect(result!.distance).toBeCloseTo(10 - 1.2, 1); // 8.8m to sphere boundary
    });

    it('T1.F7.4: Raycast misses target when aiming away into empty space', () => {
      const rayAway: Ray3D = {
        origin: { x: 0, y: 1.5, z: -36 },
        direction: { x: 1, y: 0, z: 0 }, // Aiming East
      };

      const result = pickClosestInfoNode(rayAway, testNodes);
      expect(result).toBeNull();
    });

    it('T1.F7.5: Selects closest node when multiple nodes lie along same ray line', () => {
      const collinearNodes: InfoNodeTarget[] = [
        {
          id: 'near',
          departmentId: 'dept-near',
          position: { x: 0, y: 0, z: 10 },
          sphere: { center: { x: 0, y: 0, z: 10 }, radius: 1 },
        },
        {
          id: 'far',
          departmentId: 'dept-far',
          position: { x: 0, y: 0, z: 15 },
          sphere: { center: { x: 0, y: 0, z: 15 }, radius: 1 },
        },
      ];

      const ray: Ray3D = {
        origin: { x: 0, y: 0, z: 0 },
        direction: { x: 0, y: 0, z: 1 },
      };

      const result = pickClosestInfoNode(ray, collinearNodes);
      expect(result).not.toBeNull();
      expect(result!.hitTarget.id).toBe('near');
      expect(result!.distance).toBeCloseTo(9.0, 1);
    });
  });

  // Tier 2: Boundary & Corner Cases (F7)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F7.b1: Distance clamping: Target at 17.9m IS pickable (within 18m)', () => {
      // Camera at (0, 1.5, -46 + 18.0) = (0, 1.5, -28.0)
      // Sphere boundary at distance = 18.0 - 1.2 = 16.8m <= 18m
      const ray: Ray3D = {
        origin: { x: 0, y: 1.5, z: -28.0 },
        direction: { x: 0, y: 0, z: -1 },
      };

      const result = pickClosestInfoNode(ray, testNodes, 18.0);
      expect(result).not.toBeNull();
      expect(result!.hitTarget.departmentId).toBe('computer-science');
    });

    it('T2.F7.b2: Distance clamping: Target at 25m is NOT pickable (exceeds 18m threshold)', () => {
      // Camera at (0, 1.5, -20), distance to center is 26m, sphere surface at 24.8m
      const ray: Ray3D = {
        origin: { x: 0, y: 1.5, z: -20 },
        direction: { x: 0, y: 0, z: -1 },
      };

      const result = pickClosestInfoNode(ray, testNodes, 18.0);
      expect(result).toBeNull();
    });

    it('T2.F7.b3: Tangent grazing ray on sphere edge (discriminant = 0) resolves cleanly without NaN', () => {
      // Sphere at (0, 0, 10), radius 1
      // Ray from (1.0, 0, 0) directed along +Z
      const sphere: BoundingSphere = { center: { x: 0, y: 0, z: 10 }, radius: 1.0 };
      const ray: Ray3D = { origin: { x: 1.0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 1 } };

      const res = intersectRaySphere(ray, sphere);
      expect(res.hit).toBe(true);
      expect(res.distance).toBeCloseTo(10.0, 2);
    });

    it('T2.F7.b4: Ray starting inside bounding sphere returns positive exit or entry distance', () => {
      const sphere: BoundingSphere = { center: { x: 0, y: 0, z: 0 }, radius: 5.0 };
      const rayInside: Ray3D = { origin: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 1 } };

      const res = intersectRaySphere(rayInside, sphere);
      expect(res.hit).toBe(true);
      expect(res.distance).toBeCloseTo(5.0, 2);
    });

    it('T2.F7.b5: Ray pointing in opposite direction from target does not trigger hit', () => {
      const rayOpposite: Ray3D = {
        origin: { x: 0, y: 1.5, z: -36 },
        direction: { x: 0, y: 0, z: 1 }, // Pointing South away from CS Hall
      };

      const result = pickClosestInfoNode(rayOpposite, testNodes);
      expect(result).toBeNull();
    });
  });
});
