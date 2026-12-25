import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { resolvePublicAsset } from '../core/assetUrl';

interface PbrMaterialSpec {
  folder: string;
  colorTint: number;
  roughness: number;
  metalness: number;
  normalScale: number;
  hasMetalnessMap?: boolean;
  hasEmissiveMap?: boolean;
  emissiveColor?: number;
  emissiveIntensity?: number;
}

const WORLD_UV_SCALE: Record<string, number> = {
  terrain_base: 1 / 8.0,
  grass_lawn: 1 / 4.0,
  paving_plaza: 1 / 3.5,
  paving_accent: 1 / 3.0,
  fountain_stone: 1 / 2.4,
  wood_bench: 1 / 2.0,
  cs_facade: 1 / 24.0,
  cs_glass: 1 / 24.0,
  arts_facade: 1 / 4.2,
  arts_roof: 1 / 2.6,
  science_facade: 1 / 5.0,
  admin_brick: 1 / 2.4,
  admin_stone: 1 / 3.5,
  interior_floors: 1 / 3.5,
};

const PBR_SPECS: Record<string, PbrMaterialSpec> = {
  terrain_base: { folder: 'terrain_base', colorTint: 0x64748b, roughness: 0.92, metalness: 0.04, normalScale: 0.6 },
  grass_lawn: { folder: 'grass_lawn', colorTint: 0xcbe896, roughness: 0.88, metalness: 0.0, normalScale: 0.55 },
  paving_plaza: { folder: 'paving_plaza', colorTint: 0xf8fafc, roughness: 0.72, metalness: 0.05, normalScale: 0.75 },
  paving_accent: { folder: 'paving_accent', colorTint: 0xcbd5e1, roughness: 0.68, metalness: 0.08, normalScale: 0.7 },
  fountain_stone: { folder: 'fountain_stone', colorTint: 0xf1f5f9, roughness: 0.45, metalness: 0.05, normalScale: 0.65 },
  wood_bench: { folder: 'wood_bench', colorTint: 0xd99b66, roughness: 0.62, metalness: 0.02, normalScale: 0.5 },
  cs_facade: {
    folder: 'cs_facade',
    colorTint: 0xdbeafe,
    roughness: 0.35,
    metalness: 0.75,
    normalScale: 0.8,
    hasMetalnessMap: true,
    hasEmissiveMap: true,
    emissiveColor: 0x7dd3fc,
    emissiveIntensity: 0.55,
  },
  arts_facade: { folder: 'arts_facade', colorTint: 0xfef3c7, roughness: 0.65, metalness: 0.04, normalScale: 0.55 },
  arts_roof: { folder: 'arts_roof', colorTint: 0xe68a5c, roughness: 0.7, metalness: 0.05, normalScale: 0.85 },
  science_facade: { folder: 'science_facade', colorTint: 0xf8fafc, roughness: 0.38, metalness: 0.1, normalScale: 0.4 },
  admin_brick: { folder: 'admin_brick', colorTint: 0xe7b8ac, roughness: 0.84, metalness: 0.02, normalScale: 0.9 },
  admin_stone: { folder: 'admin_stone', colorTint: 0xf8fafc, roughness: 0.52, metalness: 0.05, normalScale: 0.45 },
  interior_floors: { folder: 'arts_facade', colorTint: 0xf1f5f9, roughness: 0.35, metalness: 0.08, normalScale: 0.35 },
};

export class BatchRegistry {
  private buckets: Map<string, THREE.BufferGeometry[]> = new Map();
  private materials: Map<string, THREE.Material> = new Map();
  private loadedTextures: THREE.Texture[] = [];

  constructor() {
    this.initMaterialPalette();
  }

  private initMaterialPalette(): void {
    // 23 Material Definitions (preserves BatchRegistry contract)
    this.materials.set('terrain_base', new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }));
    this.materials.set('grass_lawn', new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 }));
    this.materials.set('paving_plaza', new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }));
    this.materials.set('paving_accent', new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 }));
    this.materials.set('fountain_stone', new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
    this.materials.set('fountain_water', new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.78,
      roughness: 0.06,
      metalness: 0.25,
    }));
    this.materials.set('tree_trunk', new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    this.materials.set('foliage_dark', new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }));
    this.materials.set('foliage_light', new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }));
    this.materials.set('wood_bench', new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }));
    this.materials.set('metal_dark', new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.82 }));
    this.materials.set('lamp_glow', new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    this.materials.set('cs_facade', new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.7 }));
    this.materials.set('cs_glass', new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0.9,
      side: THREE.DoubleSide,
    }));
    this.materials.set('arts_facade', new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
    this.materials.set('arts_roof', new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }));
    this.materials.set('science_facade', new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.08 }));
    this.materials.set('science_accent', new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.45 }));
    this.materials.set('admin_brick', new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 }));
    this.materials.set('admin_stone', new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 }));
    this.materials.set('clock_face', new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
    this.materials.set('interior_floors', new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
    this.materials.set('interior_props', new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.55 }));
  }

  public add(materialKey: string, geometry: THREE.BufferGeometry): void {
    if (!this.materials.has(materialKey)) {
      console.warn(`[BatchRegistry] Unknown material key: ${materialKey}`);
      return;
    }

    if (!this.buckets.has(materialKey)) {
      this.buckets.set(materialKey, []);
    }

    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }

    // Normalize indexed state so mergeGeometries never fails when mixing indexed (Box/Cone/TorusKnot)
    // and non-indexed (Icosahedron/Dodecahedron) BufferGeometries in the same material bucket.
    if (!geometry.index && geometry.attributes.position) {
      const vertCount = geometry.attributes.position.count;
      const idx = vertCount > 65535 ? new Uint32Array(vertCount) : new Uint16Array(vertCount);
      for (let i = 0; i < vertCount; i++) idx[i] = i;
      geometry.setIndex(new THREE.BufferAttribute(idx, 1));
    }

    const scale = WORLD_UV_SCALE[materialKey];
    if (scale && geometry.attributes.position && geometry.attributes.normal) {
      this.applyWorldSpaceUVs(geometry, scale);
    } else if (!geometry.attributes.uv && geometry.attributes.position) {
      const count = geometry.attributes.position.count;
      geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }

    this.buckets.get(materialKey)!.push(geometry);
  }

  private applyWorldSpaceUVs(geometry: THREE.BufferGeometry, scale: number): void {
    const pos = geometry.attributes.position;
    const norm = geometry.attributes.normal;
    const count = pos.count;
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
        u = x * scale;
        v = z * scale;
      } else if (nx >= nz) {
        u = z * scale;
        v = y * scale;
      } else {
        u = x * scale;
        v = y * scale;
      }

      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }

    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }

  public assembleGroup(groupName: string = 'batched-scene-group'): THREE.Group {
    const group = new THREE.Group();
    group.name = groupName;

    for (const [materialKey, geoms] of this.buckets.entries()) {
      if (geoms.length === 0) continue;

      const merged = mergeGeometries(geoms, false);
      if (!merged) {
        console.error(`[BatchRegistry] Failed to merge geometries for material: ${materialKey}`);
        continue;
      }

      const material = this.materials.get(materialKey)!;
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = `batch_${materialKey}`;

      const isUnlit = materialKey === 'lamp_glow' || materialKey === 'clock_face' || materialKey === 'fountain_water';
      const isTransparent = (material as THREE.MeshStandardMaterial).transparent;

      if (!isUnlit && !isTransparent) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      } else if (
        materialKey === 'terrain_base' ||
        materialKey === 'grass_lawn' ||
        materialKey === 'interior_floors' ||
        materialKey === 'fountain_water'
      ) {
        mesh.receiveShadow = true;
      }

      group.add(mesh);

      for (const g of geoms) {
        g.dispose();
      }
    }

    this.buckets.clear();
    return group;
  }

  /**
   * Asynchronously upgrades standard campus materials with staged CC0 PBR texture sets.
   * Safe no-op in headless/JSDOM unit tests.
   */
  public loadPBRTextures(basePath: string = resolvePublicAsset('assets/pbr')): Promise<void> {
    if (
      typeof window === 'undefined' ||
      typeof document === 'undefined' ||
      typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes('jsdom')
    ) {
      return Promise.resolve();
    }

    const loader = new THREE.TextureLoader();
    const configureTex = (tex: THREE.Texture, isSRGB: boolean) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.anisotropy = 4;
      this.loadedTextures.push(tex);
      return tex;
    };

    const loadOptional = (url: string, isSRGB: boolean): Promise<THREE.Texture | null> => {
      return new Promise((resolve) => {
        loader.load(
          url,
          (tex) => resolve(configureTex(tex, isSRGB)),
          undefined,
          () => resolve(null)
        );
      });
    };

    const tasks = Object.entries(PBR_SPECS).map(async ([key, spec]) => {
      const mat = this.materials.get(key);
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;

      const folderUrl = `${basePath}/${spec.folder}`;
      const [map, normalMap, roughnessMap, metalnessMap, emissiveMap] = await Promise.all([
        loadOptional(`${folderUrl}/color.jpg`, true),
        loadOptional(`${folderUrl}/normal.jpg`, false),
        loadOptional(`${folderUrl}/roughness.jpg`, false),
        spec.hasMetalnessMap ? loadOptional(`${folderUrl}/metalness.jpg`, false) : Promise.resolve(null),
        spec.hasEmissiveMap ? loadOptional(`${folderUrl}/emissive.jpg`, true) : Promise.resolve(null),
      ]);

      if (map) {
        mat.map = map;
        mat.color.setHex(spec.colorTint);
      }
      if (normalMap) {
        mat.normalMap = normalMap;
        mat.normalScale.set(spec.normalScale, spec.normalScale);
      }
      if (roughnessMap) {
        mat.roughnessMap = roughnessMap;
        mat.roughness = spec.roughness;
      }
      if (metalnessMap) {
        mat.metalnessMap = metalnessMap;
        mat.metalness = spec.metalness;
      }
      if (emissiveMap) {
        mat.emissiveMap = emissiveMap;
        mat.emissive = new THREE.Color(spec.emissiveColor ?? 0xffffff);
        mat.emissiveIntensity = spec.emissiveIntensity ?? 0.5;
      }
      mat.needsUpdate = true;
    });

    return Promise.all(tasks).then(() => undefined);
  }

  public setLightingEmissiveBoost(intensity: number): void {
    const csMat = this.materials.get('cs_facade');
    if (csMat instanceof THREE.MeshStandardMaterial && csMat.emissiveMap) {
      csMat.emissiveIntensity = intensity;
    }
    const clockMat = this.materials.get('clock_face');
    if (clockMat instanceof THREE.MeshBasicMaterial) {
      clockMat.color.setHex(intensity > 0.8 ? 0xfef3c7 : 0xfffbeb);
    }
  }

  public getMaterial(key: string): THREE.Material | undefined {
    return this.materials.get(key);
  }

  public disposeTextures(): void {
    for (const tex of this.loadedTextures) {
      tex.dispose();
    }
    this.loadedTextures = [];
  }
}
