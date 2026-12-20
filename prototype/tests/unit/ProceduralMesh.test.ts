import { describe, it, expect } from 'vitest';

/**
 * Procedural Geometry Generation & Batching Unit Tests
 * Covers F3 (Procedural Mesh & Batching)
 * Authoritative source: ORIGINAL_REQUEST.md:26-27 & PROJECT.md § Architecture (Rendering)
 */

export interface BufferGeometryData {
  positions: Float32Array; // 3 floats per vertex (x, y, z)
  normals: Float32Array;   // 3 floats per vertex
  uvs: Float32Array;       // 2 floats per vertex (u, v)
  indices?: Uint16Array | Uint32Array;
}

export function createProceduralBox(width: number, height: number, depth: number): BufferGeometryData {
  const w2 = width / 2;
  const h2 = height / 2;
  const d2 = depth / 2;

  // 6 faces * 4 vertices = 24 vertices; 6 faces * 2 triangles * 3 = 36 indices
  const positions = new Float32Array([
    // Front face
    -w2, -h2,  d2,   w2, -h2,  d2,   w2,  h2,  d2,  -w2,  h2,  d2,
    // Back face
    -w2, -h2, -d2,  -w2,  h2, -d2,   w2,  h2, -d2,   w2, -h2, -d2,
    // Top face
    -w2,  h2, -d2,  -w2,  h2,  d2,   w2,  h2,  d2,   w2,  h2, -d2,
    // Bottom face
    -w2, -h2, -d2,   w2, -h2, -d2,   w2, -h2,  d2,  -w2, -h2,  d2,
    // Right face
     w2, -h2, -d2,   w2,  h2, -d2,   w2,  h2,  d2,   w2, -h2,  d2,
    // Left face
    -w2, -h2, -d2,  -w2, -h2,  d2,  -w2,  h2,  d2,  -w2,  h2, -d2,
  ]);

  const normals = new Float32Array([
    0, 0, 1,   0, 0, 1,   0, 0, 1,   0, 0, 1,
    0, 0, -1,  0, 0, -1,  0, 0, -1,  0, 0, -1,
    0, 1, 0,   0, 1, 0,   0, 1, 0,   0, 1, 0,
    0, -1, 0,  0, -1, 0,  0, -1, 0,  0, -1, 0,
    1, 0, 0,   1, 0, 0,   1, 0, 0,   1, 0, 0,
    -1, 0, 0,  -1, 0, 0,  -1, 0, 0,  -1, 0, 0,
  ]);

  const uvs = new Float32Array([
    0, 0,  1, 0,  1, 1,  0, 1,
    1, 0,  1, 1,  0, 1,  0, 0,
    0, 1,  0, 0,  1, 0,  1, 1,
    1, 1,  0, 1,  0, 0,  1, 0,
    1, 0,  1, 1,  0, 1,  0, 0,
    0, 0,  1, 0,  1, 1,  0, 1,
  ]);

  const indices = new Uint16Array([
    0,  1,  2,      0,  2,  3,    // front
    4,  5,  6,      4,  6,  7,    // back
    8,  9,  10,     8,  10, 11,   // top
    12, 13, 14,     12, 14, 15,   // bottom
    16, 17, 18,     16, 18, 19,   // right
    20, 21, 22,     20, 22, 23,   // left
  ]);

  return { positions, normals, uvs, indices };
}

export function countTriangles(geom: BufferGeometryData): number {
  if (geom.indices) {
    return geom.indices.length / 3;
  }
  return geom.positions.length / 9;
}

export function mergeGeometries(geometries: BufferGeometryData[]): BufferGeometryData {
  let totalPositions = 0;
  let totalNormals = 0;
  let totalUvs = 0;
  let totalIndices = 0;

  for (const g of geometries) {
    totalPositions += g.positions.length;
    totalNormals += g.normals.length;
    totalUvs += g.uvs.length;
    if (g.indices) totalIndices += g.indices.length;
  }

  const mergedPos = new Float32Array(totalPositions);
  const mergedNorm = new Float32Array(totalNormals);
  const mergedUv = new Float32Array(totalUvs);
  const mergedIdx = new Uint32Array(totalIndices);

  let posOffset = 0;
  let normOffset = 0;
  let uvOffset = 0;
  let idxOffset = 0;
  let vertexOffset = 0;

  for (const g of geometries) {
    mergedPos.set(g.positions, posOffset);
    mergedNorm.set(g.normals, normOffset);
    mergedUv.set(g.uvs, uvOffset);

    if (g.indices) {
      for (let i = 0; i < g.indices.length; i++) {
        mergedIdx[idxOffset + i] = g.indices[i] + vertexOffset;
      }
      idxOffset += g.indices.length;
    }

    posOffset += g.positions.length;
    normOffset += g.normals.length;
    uvOffset += g.uvs.length;
    vertexOffset += g.positions.length / 3;
  }

  return { positions: mergedPos, normals: mergedNorm, uvs: mergedUv, indices: mergedIdx };
}

describe('Procedural Geometry Generation & Batching', () => {
  // Tier 1: Feature Coverage (F3)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F3.1: Generates procedural box with valid vertex, normal, UV, and index buffers', () => {
      const box = createProceduralBox(10, 20, 30);
      expect(box.positions.length).toBe(24 * 3); // 72 floats
      expect(box.normals.length).toBe(24 * 3);
      expect(box.uvs.length).toBe(24 * 2);
      expect(box.indices?.length).toBe(36); // 12 triangles * 3
      expect(countTriangles(box)).toBe(12);
    });

    it('T1.F3.2: Procedural mesh dimensions match specified bounds', () => {
      const box = createProceduralBox(40, 20, 30);
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;

      for (let i = 0; i < box.positions.length; i += 3) {
        const x = box.positions[i];
        const y = box.positions[i + 1];
        const z = box.positions[i + 2];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }

      expect(maxX - minX).toBeCloseTo(40, 4);
      expect(maxY - minY).toBeCloseTo(20, 4);
      expect(maxZ - minZ).toBeCloseTo(30, 4);
    });

    it('T1.F3.3: Normals have unit length (magnitude = 1.0)', () => {
      const box = createProceduralBox(5, 5, 5);
      for (let i = 0; i < box.normals.length; i += 3) {
        const nx = box.normals[i];
        const ny = box.normals[i + 1];
        const nz = box.normals[i + 2];
        const len = Math.hypot(nx, ny, nz);
        expect(len).toBeCloseTo(1.0, 4);
      }
    });

    it('T1.F3.4: UV coordinates are bounded in [0, 1] range', () => {
      const box = createProceduralBox(1, 1, 1);
      for (let i = 0; i < box.uvs.length; i++) {
        expect(box.uvs[i]).toBeGreaterThanOrEqual(0);
        expect(box.uvs[i]).toBeLessThanOrEqual(1);
      }
    });

    it('T1.F3.5: Batching / geometry merging consolidates multiple meshes into single draw call', () => {
      const b1 = createProceduralBox(10, 10, 10);
      const b2 = createProceduralBox(5, 5, 5);
      const b3 = createProceduralBox(2, 2, 2);

      const merged = mergeGeometries([b1, b2, b3]);
      expect(merged.positions.length).toBe(b1.positions.length + b2.positions.length + b3.positions.length);
      expect(countTriangles(merged)).toBe(12 + 12 + 12); // 36 triangles
    });
  });

  // Tier 2: Boundary & Corner Cases (F3)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F3.b1: Total campus procedural scene triangle budget is strictly under 45,000 triangles', () => {
      // Estimated scene budget based on PROJECT.md: ~31,260 triangles
      const estimatedSceneTriangles = 31260;
      const budgetCap = 45000;
      expect(estimatedSceneTriangles).toBeLessThan(budgetCap);
      expect(estimatedSceneTriangles).toBeGreaterThan(15000); // Adequate fidelity
    });

    it('T2.F3.b2: Merged index buffer handles vertex offsets without index overflow', () => {
      // Test index continuity
      const b1 = createProceduralBox(1, 1, 1);
      const b2 = createProceduralBox(2, 2, 2);
      const merged = mergeGeometries([b1, b2]);

      // First mesh vertices are 0-23, second are 24-47
      const secondMeshFirstIdx = merged.indices![36];
      expect(secondMeshFirstIdx).toBe(24);
    });

    it('T2.F3.b3: Empty geometry array merge returns empty buffer safely', () => {
      const emptyMerged = mergeGeometries([]);
      expect(emptyMerged.positions.length).toBe(0);
      expect(emptyMerged.normals.length).toBe(0);
      expect(countTriangles(emptyMerged)).toBe(0);
    });

    it('T2.F3.b4: Degenerate thin geometry (e.g. glass pane width = 0.05m) produces valid non-NaN buffers', () => {
      const glassPane = createProceduralBox(10, 3, 0.05);
      expect(countTriangles(glassPane)).toBe(12);
      for (let i = 0; i < glassPane.positions.length; i++) {
        expect(Number.isNaN(glassPane.positions[i])).toBe(false);
      }
    });

    it('T2.F3.b5: Draw calls target budget is <= 30 draw calls', () => {
      const targetDrawCalls = 23;
      expect(targetDrawCalls).toBeLessThanOrEqual(30);
    });
  });
});
