import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolvePublicAsset } from '../core/assetUrl';

interface ActiveAnimation {
  mixer: THREE.AnimationMixer;
  action: THREE.AnimationAction;
}

interface OrbitingEntity {
  group: THREE.Object3D;
  cx: number;
  cz: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  angle: number;
  yBase: number;
  bobAmp?: number;
  bobFreq?: number;
  faceTangent?: boolean;
  yawOffset?: number;
}

interface BoulevardVehicle {
  group: THREE.Object3D;
  progress: number; // 0..1 around rounded rectangle perimeter
  speed: number;
  halfExtent: number;
  cornerRadius: number;
  laneOffset: number;
  yawOffset: number;
}

interface PlaceOptions {
  targetHeight?: number;
  targetWidth?: number;
  scale?: number;
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  clipNames?: string[];
  timeScale?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  tintColor?: number;
  glassOverride?: boolean;
  useSkeletonClone?: boolean;
}

export type TimeOfDayPreset = 'daylight' | 'sunset' | 'twilight';

/**
 * Enhances the campus digital twin with staged CC0 3D models, HDRI IBL sky lighting,
 * animated characters/wildlife/koi/dinosaurs/robots, interior furnishings,
 * 4 unique quadrant sceneries, and a perimeter university skyline.
 */
export class CampusCollectionEnhancer {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private root: THREE.Group;

  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private cache: Map<string, Promise<GLTF | null>> = new Map();
  private animations: ActiveAnimation[] = [];
  private orbiters: OrbitingEntity[] = [];
  private vehicles: BoulevardVehicle[] = [];
  private hoverables: { obj: THREE.Object3D; baseY: number; amp: number; freq: number; phase: number }[] = [];
  private clockHands: {
    hour: THREE.Object3D;
    minute: THREE.Object3D;
    second: THREE.Object3D;
    faceAxis: 'z' | 'x';
    sign: number;
  }[] = [];

  private accentLights: THREE.PointLight[] = [];
  private envMap: THREE.Texture | null = null;
  private disposed = false;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;

    this.root = new THREE.Group();
    this.root.name = 'campus-collection-sceneries';
    this.scene.add(this.root);

    this.gltfLoader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(resolvePublicAsset('draco/'));
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  public init(): void {
    // Safe no-op in Node/JSDOM unit tests without real browser rendering/fetch
    if (
      typeof window === 'undefined' ||
      typeof document === 'undefined' ||
      (typeof navigator !== 'undefined' && navigator.userAgent.toLowerCase().includes('jsdom'))
    ) {
      return;
    }

    this.setupHDRI();
    this.buildClockHands();
    this.setupAccentLighting();

    // Load all curated enhancements asynchronously without blocking initial frame render
    void Promise.all([
      this.enhancePlazaAndFountain(),
      this.enhanceBuildings(),
      this.buildNEZenKoiSanctuary(),
      this.buildNWSpaceport(),
      this.buildSEAutumnMarket(),
      this.buildSWPaleoConservatory(),
      this.buildCampusFleetAndStreets(),
      this.buildUniversitySkyline(),
      this.spawnAnimatedStudents(),
    ]);
  }

  private setupHDRI(): void {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      const rgbe = new RGBELoader();
      rgbe.load(
        resolvePublicAsset('assets/hdri/kloofendal_43d_clear_puresky_2k.hdr'),
        (hdrTex) => {
          if (this.disposed) {
            hdrTex.dispose();
            pmrem.dispose();
            return;
          }
          const rt = pmrem.fromEquirectangular(hdrTex);
          this.envMap = rt.texture;
          this.scene.environment = this.envMap;
          this.scene.background = this.envMap;
          this.scene.backgroundBlurriness = 0.03;
          this.scene.environmentIntensity = 0.85;
          hdrTex.dispose();
          pmrem.dispose();
        },
        undefined,
        () => {
          pmrem.dispose();
        }
      );
    } catch {
      // Fallback to flat background color in restricted WebGL mocks
    }
  }

  public setTimeOfDay(preset: TimeOfDayPreset, onEmissiveChange?: (intensity: number) => void): void {
    if (preset === 'daylight') {
      const sky = new THREE.Color(0xbfe3f7);
      this.scene.background = this.envMap ?? sky;
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(sky);
        this.scene.fog.near = 70;
        this.scene.fog.far = 230;
      }
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 1.05;
      this.sunLight.position.set(45, 65, 32);
      this.hemiLight.color.setHex(0x93c5fd);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 0.7;
      this.scene.environmentIntensity = 0.85;
      this.renderer.toneMappingExposure = 1.05;
      this.accentLights.forEach((l) => (l.intensity = 1.2));
      onEmissiveChange?.(0.5);
    } else if (preset === 'sunset') {
      const warm = new THREE.Color(0xfdba74);
      this.scene.background = warm;
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0xfb923c);
        this.scene.fog.near = 60;
        this.scene.fog.far = 200;
      }
      this.sunLight.color.setHex(0xff9e5e);
      this.sunLight.intensity = 1.35;
      this.sunLight.position.set(-70, 22, 40);
      this.hemiLight.color.setHex(0xfed7aa);
      this.hemiLight.groundColor.setHex(0x3b2f4a);
      this.hemiLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.65;
      this.renderer.toneMappingExposure = 1.0;
      this.accentLights.forEach((l) => (l.intensity = 2.8));
      onEmissiveChange?.(1.1);
    } else {
      const night = new THREE.Color(0x0b132b);
      this.scene.background = night;
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x0f172a);
        this.scene.fog.near = 50;
        this.scene.fog.far = 180;
      }
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.35;
      this.sunLight.position.set(-40, 55, -35);
      this.hemiLight.color.setHex(0x1e3a8a);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 0.4;
      this.scene.environmentIntensity = 0.3;
      this.renderer.toneMappingExposure = 1.15;
      this.accentLights.forEach((l) => (l.intensity = 5.5));
      onEmissiveChange?.(1.85);
    }
  }

  private setupAccentLighting(): void {
    const specs: [number, number, number, number, number, number][] = [
      // Centennial Fountain underwater cyan & warm rim glows
      [0, 1.3, 0, 0x38bdf8, 1.4, 16],
      // CS Hall Atrium glow
      [0, 5.5, -46, 0x38bdf8, 1.2, 22],
      // Arts Pavilion Gallery warm gallery spot
      [46, 7.5, 0, 0xfef3c7, 1.3, 24],
      // Science Lab Bio-Reactor glow
      [-46, 5.5, 0, 0x60a5fa, 1.2, 22],
      // Admin Lobby Chandelier glow
      [0, 6.0, 46, 0xfde68a, 1.2, 24],
      // NE Koi Lagoon warm firepit/gazebo glow
      [38, 2.2, -38, 0xfbbf24, 1.2, 20],
      // NW Spaceport thruster glow
      [-38, 2.4, -38, 0x22d3ee, 1.4, 22],
    ];
    for (const [x, y, z, color, intensity, dist] of specs) {
      const light = new THREE.PointLight(color, intensity, dist, 1.5);
      light.position.set(x, y, z);
      this.root.add(light);
      this.accentLights.push(light);
    }
  }

  private buildClockHands(): void {
    const handMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 });
    const secMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

    const makeHand = (length: number, width: number, mat: THREE.Material) => {
      const pivot = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.04), mat);
      bar.position.y = length * 0.42;
      pivot.add(bar);
      return pivot;
    };

    const faces: { x: number; y: number; z: number; rotY: number; axis: 'z' | 'x'; sign: number }[] = [
      { x: 0, y: 21.8, z: 37.19, rotY: Math.PI, axis: 'z', sign: 1 },
      { x: 0, y: 21.8, z: 44.81, rotY: 0, axis: 'z', sign: -1 },
      { x: 3.81, y: 21.8, z: 41.0, rotY: Math.PI / 2, axis: 'z', sign: -1 },
      { x: -3.81, y: 21.8, z: 41.0, rotY: -Math.PI / 2, axis: 'z', sign: -1 },
    ];

    for (const f of faces) {
      const faceGroup = new THREE.Group();
      faceGroup.position.set(f.x, f.y, f.z);
      faceGroup.rotation.y = f.rotY;

      const hour = makeHand(0.62, 0.11, handMat);
      const minute = makeHand(0.95, 0.08, handMat);
      const second = makeHand(1.04, 0.035, secMat);
      second.position.z = 0.025;
      minute.position.z = 0.015;

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), handMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.z = 0.02;

      faceGroup.add(hour, minute, second, cap);
      this.root.add(faceGroup);
      this.clockHands.push({ hour, minute, second, faceAxis: f.axis, sign: f.sign });
    }
  }

  private loadGLTF(relativePath: string): Promise<GLTF | null> {
    const url = resolvePublicAsset(`assets/models/${relativePath}`);
    if (!this.cache.has(url)) {
      const promise = new Promise<GLTF | null>((resolve) => {
        this.gltfLoader.load(
          url,
          (gltf) => resolve(gltf),
          undefined,
          (err) => {
            console.warn(`[CampusCollectionEnhancer] Failed loading ${url}:`, err);
            resolve(null);
          }
        );
      });
      this.cache.set(url, promise);
    }
    return this.cache.get(url)!;
  }

  private async placeAsset(
    path: string,
    x: number,
    yGround: number,
    z: number,
    opts: PlaceOptions = {}
  ): Promise<THREE.Group | null> {
    const gltf = await this.loadGLTF(path);
    if (!gltf || this.disposed) return null;

    const cloned = opts.useSkeletonClone || gltf.animations.length > 0
      ? SkeletonUtils.clone(gltf.scene)
      : gltf.scene.clone(true);

    const glassMat = opts.glassOverride
      ? new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.28,
          roughness: 0.1,
          metalness: 0.1,
          transmission: 0.35,
          side: THREE.DoubleSide,
        })
      : null;

    cloned.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = opts.castShadow ?? true;
        child.receiveShadow = opts.receiveShadow ?? true;
        if (glassMat) {
          child.material = glassMat;
        } else if (opts.tintColor !== undefined && child.material) {
          const mat = Array.isArray(child.material) ? child.material[0] : child.material;
          if (mat && typeof (mat as THREE.MeshStandardMaterial).clone === 'function') {
            const cMat = (mat as THREE.MeshStandardMaterial).clone();
            cMat.color.lerp(new THREE.Color(opts.tintColor), 0.55);
            child.material = cMat;
          }
        }
      }
    });

    if (opts.rotX) cloned.rotation.x = opts.rotX;
    if (opts.rotY) cloned.rotation.y = opts.rotY;
    if (opts.rotZ) cloned.rotation.z = opts.rotZ;

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);

    let s = opts.scale ?? 1;
    if (opts.targetHeight && size.y > 0.001) {
      s = opts.targetHeight / size.y;
    } else if (opts.targetWidth && Math.max(size.x, size.z) > 0.001) {
      s = opts.targetWidth / Math.max(size.x, size.z);
    }

    cloned.scale.multiplyScalar(s);
    cloned.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    // Offset inside wrapper so wrapper origin is centered cleanly on (x, yGround, z)
    cloned.position.x -= center.x;
    cloned.position.z -= center.z;
    cloned.position.y -= scaledBox.min.y;

    const wrapper = new THREE.Group();
    wrapper.position.set(x, yGround, z);
    wrapper.add(cloned);
    this.root.add(wrapper);

    // Register animations if present
    if (gltf.animations.length > 0 && opts.clipNames !== undefined) {
      const mixer = new THREE.AnimationMixer(cloned);
      let clip = gltf.animations[0];
      for (const candidate of opts.clipNames) {
        const found = gltf.animations.find((a) =>
          a.name.toLowerCase().includes(candidate.toLowerCase())
        );
        if (found) {
          clip = found;
          break;
        }
      }
      const action = mixer.clipAction(clip);
      action.timeScale = opts.timeScale ?? 1.0;
      action.play();
      // Stagger start phase slightly for natural variation
      mixer.update(Math.random() * 2.5);
      this.animations.push({ mixer, action });
    }

    return wrapper;
  }

  private async enhancePlazaAndFountain(): Promise<void> {
    // 1. Fountain Ornamental Coping Crest + Animated Swimming Koi inside the Main Fountain
    await this.placeAsset('kenney/fantasy-town/fountain-round-detail.glb', 0, 1.44, 0, {
      targetWidth: 3.1,
      castShadow: true,
    });

    for (let i = 0; i < 4; i++) {
      const isGold = i % 2 === 1;
      const koi = await this.placeAsset(
        isGold ? 'quaternius/cute_fish_pack/Goldfish.glb' : 'quaternius/cute_fish_pack/Koi.glb',
        0,
        0.54,
        0,
        {
          targetHeight: 0.24,
          clipNames: ['Swimming_Normal', 'Swimming'],
          timeScale: 1.15,
          castShadow: false,
          useSkeletonClone: true,
        }
      );
      if (koi) {
        this.orbiters.push({
          group: koi,
          cx: 0,
          cz: 0,
          radiusX: 2.15 + (i % 2) * 0.45,
          radiusZ: 2.15 + (i % 2) * 0.45,
          speed: (0.45 + i * 0.08) * (i % 2 === 0 ? 1 : -1),
          angle: (i * Math.PI) / 2,
          yBase: 0.52,
          faceTangent: true,
          yawOffset: Math.PI / 2,
        });
      }
    }

    // 2. Heritage Streetlamps flanking Centennial Plaza & Promenades
    const lampSpots: [number, number, number][] = [
      [-15.5, 15.5, Math.PI * 0.25],
      [15.5, 15.5, -Math.PI * 0.25],
      [-15.5, -15.5, Math.PI * 0.75],
      [15.5, -15.5, -Math.PI * 0.75],
      [-4.2, -21, Math.PI / 2],
      [4.2, -21, -Math.PI / 2],
      [-4.2, 21, Math.PI / 2],
      [4.2, 21, -Math.PI / 2],
    ];
    await Promise.all(
      lampSpots.map(([x, z, rotY], idx) =>
        this.placeAsset(
          idx >= 6
            ? 'polyhaven/street_lamp_02/street_lamp_02_2k.gltf'
            : 'quaternius/street_pack/Streetlight_Double.glb',
          x,
          0.05,
          z,
          { targetHeight: 4.8, rotY, castShadow: false }
        )
      )
    );

    // 3. Centennial Artisan Coffee Terrace (SE Plaza Corner)
    await Promise.all([
      this.placeAsset('polyhaven/CoffeeCart_01/CoffeeCart_01_2k.gltf', 10.5, 0.06, 11.0, {
        targetHeight: 2.35,
        rotY: -Math.PI * 0.75,
      }),
      this.placeAsset('polyhaven/standing_chalkboard_01/standing_chalkboard_01_2k.gltf', 8.0, 0.06, 11.8, {
        targetHeight: 1.4,
        rotY: -Math.PI * 0.65,
      }),
      this.placeAsset('polyhaven/outdoor_table_chair_set_01/outdoor_table_chair_set_01_2k.gltf', 12.2, 0.06, 6.2, {
        targetHeight: 0.95,
        rotY: 0.4,
      }),
      this.placeAsset('polyhaven/outdoor_table_chair_set_01/outdoor_table_chair_set_01_2k.gltf', 7.0, 0.06, 8.2, {
        targetHeight: 0.95,
        rotY: -0.3,
      }),
      this.placeAsset('kenney/city-commercial/detail-parasol-a.glb', 12.2, 0.06, 6.2, {
        targetHeight: 2.9,
      }),
      this.placeAsset('kenney/city-commercial/detail-parasol-b.glb', 7.0, 0.06, 8.2, {
        targetHeight: 2.9,
      }),
      // Campus Lucky Cat Statue on SW Plaza Corner
      this.placeAsset('polyhaven/concrete_cat_statue/concrete_cat_statue_2k.gltf', -10.5, 0.06, 10.5, {
        targetHeight: 1.6,
        rotY: Math.PI * 0.25,
      }),
    ]);

    // 4. Lush Quaternius Nature Trees & Shrubs around Plaza Planters & Cardinal Avenues
    const treePlacements: [string, number, number, number, number][] = [
      // Inside/above the 4 Plaza corner stone planters (y=0.45)
      ['quaternius/nature_pack/CommonTree_1.glb', 14, -14, 7.2, 0.4],
      ['quaternius/nature_pack/BirchTree_1.glb', -14, -14, 7.6, 1.2],
      ['quaternius/nature_pack/CommonTree_Autumn_2.glb', 14, 14, 7.0, 2.1],
      ['quaternius/nature_pack/PineTree_1.glb', -14, 14, 8.2, 0.8],
      // Flanking Cardinal Promenades
      ['quaternius/nature_pack/BirchTree_1.glb', -5.2, -29, 7.5, 0.2],
      ['quaternius/nature_pack/CommonTree_3.glb', 5.2, -29, 7.2, 1.7],
      ['quaternius/nature_pack/PineTree_2.glb', -5.2, 29, 8.4, 2.5],
      ['quaternius/nature_pack/CommonTree_Autumn_2.glb', 5.2, 29, 7.0, 0.9],
      ['quaternius/nature_pack/CommonTree_1.glb', 23, -5.2, 6.8, 1.4],
      ['quaternius/nature_pack/BirchTree_1.glb', 23, 5.2, 7.4, 2.8],
      ['quaternius/nature_pack/PineTree_1.glb', -23, -5.2, 8.0, 0.5],
      ['quaternius/nature_pack/CommonTree_3.glb', -23, 5.2, 7.2, 1.9],
    ];
    await Promise.all(
      treePlacements.map(([model, x, z, h, rotY]) =>
        this.placeAsset(model, x, x >= -15 && x <= 15 && z >= -15 && z <= 15 ? 0.5 : 0.05, z, {
          targetHeight: h,
          rotY,
        })
      )
    );
  }

  private async enhanceBuildings(): Promise<void> {
    await Promise.all([
      // === 1. CS & AI Hall (0, 0, -46) ===
      // Welcoming Animated Robotics Mascots flanking CS Canopy!
      this.placeAsset('quaternius/mech_pack/George.glb', -3.6, 0.35, -31.5, {
        targetHeight: 2.35,
        rotY: 0.25,
        clipNames: ['Hello', 'Dance', 'Idle'],
        useSkeletonClone: true,
      }),
      this.placeAsset('quaternius/mech_pack/Leela.glb', 3.6, 0.35, -31.5, {
        targetHeight: 2.25,
        rotY: -0.25,
        clipNames: ['Idle', 'Hello', 'Walk'],
        useSkeletonClone: true,
      }),
      this.placeAsset('quaternius/cyberpunk_pack/TV_1.glb', 7.8, 0.35, -33.2, { targetHeight: 1.9, rotY: 0, castShadow: false }),
      this.placeAsset('quaternius/cyberpunk_pack/TV_1.glb', -7.8, 0.35, -33.2, { targetHeight: 1.9, rotY: 0, castShadow: false }),
      // CS Rooftop Observatory Tech (y=14.85)
      this.placeAsset('quaternius/cyberpunk_pack/Antenna_1.glb', -11, 14.85, -52, { targetHeight: 5.5, castShadow: false }),
      this.placeAsset('quaternius/cyberpunk_pack/Antenna_2.glb', 11, 14.85, -52, { targetHeight: 4.8, castShadow: false }),
      this.placeAsset('quaternius/cyberpunk_pack/AC_Stacked.glb', 11, 14.85, -40, { targetHeight: 2.2, castShadow: false }),
      this.placeAsset('kaykit/space/solarpanel.gltf', -10, 14.85, -40, { targetHeight: 2.0, castShadow: false }),
      // CS Interior Workstations & Displays
      this.placeAsset('polyhaven/metal_office_desk/metal_office_desk_2k.gltf', 0, 0.33, -41.5, { targetHeight: 0.85, castShadow: false }),
      this.placeAsset('quaternius/cyberpunk_pack/Computer_Large.glb', 0, 1.18, -41.5, { targetHeight: 1.1, castShadow: false }),
      this.placeAsset('kenney/furniture/deskCorner.glb', 4.5, 0.33, -51, { targetHeight: 0.85, rotY: Math.PI, castShadow: false }),
      this.placeAsset('kenney/furniture/chairDesk.glb', 4.5, 0.33, -50, { targetHeight: 1.0, castShadow: false }),
      this.placeAsset('kenney/furniture/laptop.glb', 4.5, 1.18, -51, { targetHeight: 0.35, castShadow: false }),
      this.placeAsset('polyhaven/Television_01/Television_01_2k.gltf', -4.5, 0.33, -51.5, { targetHeight: 1.3, castShadow: false }),

      // === 2. Arts & Humanities Pavilion (46, 0, 0) ===
      // Monumental Bronze Equestrian Statue outside Portico facing Plaza
      this.placeAsset('polyhaven/horse_statue_01/horse_statue_01_2k.gltf', 30.0, 0.04, -5.2, {
        targetHeight: 3.4,
        rotY: -Math.PI * 0.65,
      }),
      this.placeAsset('polyhaven/marble_bust_01/marble_bust_01_2k.gltf', 30.0, 0.04, 5.2, {
        targetHeight: 2.1,
        rotY: -Math.PI * 0.35,
      }),
      // Portico Banners & Lanterns
      this.placeAsset('kenney/fantasy-town/banner-red.glb', 34.4, 5.4, -2.4, { targetHeight: 2.6, rotY: -Math.PI / 2 }),
      this.placeAsset('kenney/fantasy-town/banner-green.glb', 34.4, 5.4, 2.4, { targetHeight: 2.6, rotY: -Math.PI / 2 }),
      this.placeAsset('kenney/fantasy-town/lantern.glb', 33.4, 0.45, -3.5, { targetHeight: 1.2 }),
      this.placeAsset('kenney/fantasy-town/lantern.glb', 33.4, 0.45, 3.5, { targetHeight: 1.2 }),
      // Arts Interior Gallery & Music Lounge
      this.placeAsset('polyhaven/Chandelier_01/Chandelier_01_2k.gltf', 46, 8.8, 0, { targetHeight: 2.5, castShadow: false }),
      this.placeAsset('polyhaven/marble_bust_01/marble_bust_01_2k.gltf', 41.5, 1.55, -7.2, { targetHeight: 1.1, rotY: -Math.PI / 2, castShadow: false }),
      this.placeAsset('polyhaven/Sofa_01/Sofa_01_2k.gltf', 50, 0.52, 6.5, { targetHeight: 0.95, rotY: -Math.PI / 2, castShadow: false }),
      this.placeAsset('polyhaven/Ukulele_01/Ukulele_01_2k.gltf', 50, 1.0, 8.8, { targetHeight: 0.85, rotY: -0.5, castShadow: false }),
      this.placeAsset('kenney/furniture/pottedPlant.glb', 39, 0.52, -4.5, { targetHeight: 1.4, castShadow: false }),
      this.placeAsset('kenney/furniture/pottedPlant.glb', 39, 0.52, 4.5, { targetHeight: 1.4, castShadow: false }),

      // === 3. Science & Innovation Lab (-46, 0, 0) ===
      // Bio-Evolution Triceratops Monument outside Science East Terrace
      this.placeAsset('quaternius/dinosaurs_pack/Triceratops.glb', -29.8, 0.04, -5.8, {
        targetHeight: 2.8,
        rotY: Math.PI * 0.35,
        clipNames: ['Idle'],
        useSkeletonClone: true,
      }),
      // Cleanroom Mechanical Roof & Exterior Lab Pods
      this.placeAsset('quaternius/cyberpunk_pack/AC_Stacked.glb', -40, 13.3, -9.5, { targetHeight: 1.9, castShadow: false }),
      this.placeAsset('quaternius/cyberpunk_pack/AC_Stacked.glb', -40, 13.3, 9.5, { targetHeight: 1.9, castShadow: false }),
      this.placeAsset('quaternius/modular_sci_fi/Props_Vessel_Tall.glb', -41.5, 0.48, -6.2, { targetHeight: 3.1, castShadow: false }),
      this.placeAsset('quaternius/modular_sci_fi/Props_Pod.glb', -46, 0.48, -9.0, { targetHeight: 2.6, castShadow: false }),
      this.placeAsset('kenney/furniture/tableCoffeeGlass.glb', -49, 0.48, 0, { targetHeight: 0.65, castShadow: false }),
      this.placeAsset('kenney/furniture/laptop.glb', -49, 1.13, 0, { targetHeight: 0.35, rotY: Math.PI / 2, castShadow: false }),

      // === 4. Administration Center & Clocktower (0, 0, 46) ===
      // Grand Belfry Bell inside open Clocktower Lantern Cupola (y=24.8)
      this.placeAsset('quaternius/medieval_village_pack/Bell_Tower.glb', 0, 24.75, 41, {
        targetHeight: 3.2,
        castShadow: false,
      }),
      // Admin Lobby Furnishings
      this.placeAsset('polyhaven/Chandelier_01/Chandelier_01_2k.gltf', 0, 2.85, 44.0, { targetHeight: 1.7, castShadow: false }),
      this.placeAsset('polyhaven/vintage_grandfather_clock_01/vintage_grandfather_clock_01_2k.gltf', -5.5, 0.52, 43.5, {
        targetHeight: 2.4,
        rotY: Math.PI * 0.15,
        castShadow: false,
      }),
      this.placeAsset('polyhaven/Sofa_01/Sofa_01_2k.gltf', 5.8, 0.52, 45.5, { targetHeight: 0.95, rotY: -Math.PI / 2, castShadow: false }),
      this.placeAsset('kenney/furniture/bookcaseOpen.glb', -8.0, 0.52, 51, { targetHeight: 2.4, castShadow: false }),
      this.placeAsset('kenney/furniture/bookcaseOpen.glb', 8.0, 0.52, 51, { targetHeight: 2.4, castShadow: false }),
      this.placeAsset('kenney/furniture/pottedPlant.glb', -3.6, 0.52, 37.5, { targetHeight: 1.5, castShadow: false }),
      this.placeAsset('kenney/furniture/pottedPlant.glb', 3.6, 0.52, 37.5, { targetHeight: 1.5, castShadow: false }),
    ]);
  }

  // --- NE Quad (38, -38): Zen Koi Sanctuary, Bridge, Gazebo & Wildlife ---
  private async buildNEZenKoiSanctuary(): Promise<void> {
    const qx = 38, qz = -38;
    await Promise.all([
      // Island Gazebo Pavilion & Arched Wooden Bridge crossing lagoon
      this.placeAsset('quaternius/medieval_village_pack/Gazebo.glb', qx + 8.8, 0.17, qz - 8.2, {
        targetHeight: 5.2,
        rotY: Math.PI * 0.25,
      }),
      this.placeAsset('kenney/nature/bridge_woodRound.glb', qx + 4.8, 0.28, qz - 4.8, {
        targetWidth: 6.2,
        rotY: -Math.PI * 0.25,
      }),
      // Willows & Birch framing lagoon (keeping SW corner (24..29, -24..-29) clear for Plaza sightline)
      this.placeAsset('quaternius/nature_pack/Willow_1.glb', qx - 9.5, 0.17, qz - 9.5, { targetHeight: 8.8 }),
      this.placeAsset('quaternius/nature_pack/Willow_2.glb', qx + 11.5, 0.17, qz + 4.5, { targetHeight: 8.2 }),
      this.placeAsset('quaternius/nature_pack/BirchTree_1.glb', qx + 10.5, 0.17, qz + 11.0, { targetHeight: 7.5 }),
      this.placeAsset('quaternius/nature_pack/CommonTree_1.glb', qx + 12.0, 0.17, qz - 4.0, { targetHeight: 7.0 }),
      this.placeAsset('quaternius/nature_pack/Rock_Moss_1.glb', qx - 6.8, 0.17, qz - 4.2, { targetHeight: 1.4, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Rock_Moss_3.glb', qx + 6.4, 0.17, qz + 5.2, { targetHeight: 1.2, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Lilypad.glb', qx - 2.5, 0.36, qz + 2.4, { targetWidth: 1.6, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Lilypad.glb', qx + 3.0, 0.36, qz - 1.5, { targetWidth: 1.4, rotY: 1.4, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Flowers.glb', qx - 10, 0.17, qz - 1.5, { targetHeight: 0.7, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Flowers.glb', qx + 2, 0.17, qz + 10, { targetHeight: 0.7, castShadow: false }),
      this.placeAsset('polyhaven/stone_fire_pit/stone_fire_pit_2k.gltf', qx - 9.8, 0.17, qz + 5.0, { targetHeight: 0.85, castShadow: false }),
      this.placeAsset('kenney/fantasy-town/lantern.glb', qx + 7.2, 0.17, qz - 9.8, { targetHeight: 1.3, castShadow: false }),
    ]);

    // Animated Koi & Goldfish Swimming in Zen Lagoon
    for (let i = 0; i < 6; i++) {
      const koi = await this.placeAsset(
        i % 2 === 0 ? 'quaternius/cute_fish_pack/Koi.glb' : 'quaternius/cute_fish_pack/Goldfish.glb',
        qx,
        0.24,
        qz,
        {
          targetHeight: 0.34,
          clipNames: ['Swimming_Normal', 'Swimming'],
          timeScale: 1.1,
          castShadow: false,
          useSkeletonClone: true,
        }
      );
      if (koi) {
        this.orbiters.push({
          group: koi,
          cx: qx,
          cz: qz,
          radiusX: 2.5 + (i % 3) * 1.6,
          radiusZ: 2.3 + (i % 3) * 1.5,
          speed: (0.28 + i * 0.05) * (i % 2 === 0 ? 1 : -1),
          angle: (i * Math.PI) / 3,
          yBase: 0.25,
          faceTangent: true,
          yawOffset: Math.PI / 2,
        });
      }
    }

    // Animated Wildlife: Deer, Stag, Fox, and wandering Shiba Inu Mascot!
    await this.placeAsset('quaternius/animals_pack/Stag.glb', qx - 10.2, 0.17, qz - 5.2, {
      targetHeight: 1.85,
      rotY: 0.8,
      clipNames: ['Eating', 'Idle_Headlow', 'Idle'],
      useSkeletonClone: true,
    });
    await this.placeAsset('quaternius/animals_pack/Deer.glb', qx - 7.8, 0.17, qz - 7.8, {
      targetHeight: 1.55,
      rotY: 1.5,
      clipNames: ['Idle_2', 'Idle'],
      useSkeletonClone: true,
    });
    await this.placeAsset('quaternius/animals_pack/Fox.glb', qx + 9.8, 0.17, qz + 4.8, {
      targetHeight: 0.72,
      rotY: -1.8,
      clipNames: ['Idle_2', 'Idle'],
      useSkeletonClone: true,
    });

    const shiba = await this.placeAsset('quaternius/animals_pack/ShibaInu.glb', qx, 0.17, qz, {
      targetHeight: 0.78,
      clipNames: ['Walk', 'Gallop'],
      timeScale: 1.15,
      useSkeletonClone: true,
    });
    if (shiba) {
      this.orbiters.push({
        group: shiba,
        cx: qx,
        cz: qz,
        radiusX: 11.2,
        radiusZ: 11.2,
        speed: 0.22,
        angle: 0.5,
        yBase: 0.17,
        faceTangent: true,
        yawOffset: 0,
      });
    }
  }

  // --- NW Quad (-38, -38): Aero-Robotics Spaceport & Innovation Yard ---
  private async buildNWSpaceport(): Promise<void> {
    const qx = -38, qz = -38;
    await Promise.all([
      this.placeAsset('kaykit/space/landingpad_large.gltf', qx, 0.25, qz, { targetWidth: 11.5 }),
      this.placeAsset('kenney/space/hangar_roundA.glb', qx - 10.5, 0.17, qz - 10.5, { targetHeight: 4.8, rotY: Math.PI * 0.25 }),
      this.placeAsset('kaykit/space/basemodule_A.gltf', qx + 10.5, 0.17, qz - 10.5, { targetWidth: 7.5, rotY: -Math.PI * 0.25 }),
      this.placeAsset('kaykit/space/basemodule_C.gltf', qx + 11.5, 0.17, qz + 4.5, { targetWidth: 5.5, rotY: -Math.PI * 0.5 }),
      this.placeAsset('kaykit/space/lander_A.gltf', qx - 9.8, 0.17, qz + 9.2, { targetHeight: 4.5, rotY: 0.7 }),
      this.placeAsset('kaykit/space/spacetruck.gltf', qx - 11.5, 0.17, qz + 3.5, { targetHeight: 2.2, rotY: 0.9 }),
      this.placeAsset('kaykit/space/solarpanel.gltf', qx - 12, 0.17, qz - 1.5, { targetHeight: 2.5, rotY: Math.PI / 2 }),
      this.placeAsset('kaykit/space/solarpanel.gltf', qx - 12, 0.17, qz + 1.5, { targetHeight: 2.5, rotY: Math.PI / 2 }),
      this.placeAsset('kenney/space/craft_speederA.glb', qx + 7.2, 0.55, qz - 6.0, { targetHeight: 1.5, rotY: -0.6 }),
      // Animated Mech Engineer & Kneeling Technician
      this.placeAsset('quaternius/mech_pack/George.glb', qx - 5.5, 0.25, qz + 6.5, {
        targetHeight: 2.6,
        rotY: 0.9,
        clipNames: ['Walk_Holding', 'Dance', 'Idle'],
        useSkeletonClone: true,
      }),
      this.placeAsset('characters/AnimationLibrary_Godot_Standard.gltf', qx - 7.8, 0.17, qz + 7.6, {
        targetHeight: 1.75,
        rotY: -0.6,
        clipNames: ['Fixing_Kneeling'],
        tintColor: 0x38bdf8,
        useSkeletonClone: true,
      }),
    ]);

    // Hero Hovering Spacecraft over the Landing Pad!
    const ship = await this.placeAsset('quaternius/spaceships_pack/Spitfire.glb', qx, 3.2, qz, {
      targetWidth: 7.4,
      rotY: Math.PI * 0.22,
    });
    if (ship) {
      this.hoverables.push({ obj: ship, baseY: 3.2, amp: 0.45, freq: 1.4, phase: 0 });
    }
  }

  // --- SE Quad (38, 38): Autumn Sculpture Plaza & Student Artisan Market ---
  private async buildSEAutumnMarket(): Promise<void> {
    const qx = 38, qz = 38;
    // SE Quad (38, 38): Keep NW corner (qx-11.5, qz-11.5) clear for unobstructed Plaza view
    await Promise.all([
      this.placeAsset('quaternius/nature_pack/BirchTree_Autumn_1.glb', qx - 11.5, 0.17, qz + 5.0, { targetHeight: 8.0 }),
      this.placeAsset('quaternius/nature_pack/CommonTree_Autumn_2.glb', qx + 11.5, 0.17, qz - 11.5, { targetHeight: 7.6 }),
      this.placeAsset('quaternius/nature_pack/BirchTree_Autumn_1.glb', qx + 11.5, 0.17, qz + 11.5, { targetHeight: 7.8, rotY: 1.4 }),
      this.placeAsset('quaternius/nature_pack/PineTree_1.glb', qx - 11.5, 0.17, qz + 11.5, { targetHeight: 8.5 }),
      // Artisan Market Stalls & Picnic Lounge
      this.placeAsset('quaternius/medieval_village_pack/MarketStand_1.glb', qx - 5.5, 0.25, qz - 5.5, { targetHeight: 3.2, rotY: Math.PI * 0.25 }),
      this.placeAsset('quaternius/medieval_village_pack/MarketStand_2.glb', qx + 5.5, 0.25, qz - 5.5, { targetHeight: 3.2, rotY: -Math.PI * 0.25 }),
      this.placeAsset('quaternius/medieval_village_pack/Cart.glb', qx + 6.2, 0.25, qz + 4.8, { targetHeight: 1.7, rotY: -0.9 }),
      this.placeAsset('polyhaven/wooden_picnic_table/wooden_picnic_table_2k.gltf', qx - 5.5, 0.25, qz + 5.5, { targetHeight: 0.9, rotY: 0.4, castShadow: false }),
      this.placeAsset('polyhaven/wooden_picnic_table/wooden_picnic_table_2k.gltf', qx + 0.5, 0.25, qz + 6.8, { targetHeight: 0.9, rotY: -0.2, castShadow: false }),
      // Sculpture Plinth & Marble Bust Centerpiece
      this.placeAsset('polyhaven/marble_bust_01/marble_bust_01_2k.gltf', qx, 0.25, qz, { targetHeight: 2.4, rotY: -Math.PI * 0.75 }),
      this.placeAsset('kenney/fantasy-town/lantern.glb', qx - 3.2, 0.25, qz - 2.0, { targetHeight: 1.3, rotY: 0.6, castShadow: false }),
      // Animated Students Enjoying Market
      this.placeAsset('characters/AnimationLibrary_Godot_Standard.gltf', qx - 3.8, 0.25, qz - 3.8, {
        targetHeight: 1.75,
        rotY: 2.2,
        clipNames: ['Idle_Talking_Loop'],
        tintColor: 0xf97316,
        useSkeletonClone: true,
      }),
      this.placeAsset('characters/AnimationLibrary_Godot_Standard.gltf', qx + 3.5, 0.25, qz - 3.2, {
        targetHeight: 1.75,
        rotY: -2.0,
        clipNames: ['Dance_Loop'],
        tintColor: 0xa855f7,
        useSkeletonClone: true,
      }),
    ]);
  }

  // --- SW Quad (-38, 38): Paleontology Park & Botanical Glass Conservatory ---
  private async buildSWPaleoConservatory(): Promise<void> {
    const qx = -38, qz = 38;
    await Promise.all([
      // Frosted Glass Geodesic Botanical Conservatory (SW Quad: keep NE corner (qx+11.5, qz-11.5) clear for Plaza view)
      this.placeAsset('quaternius/ultimate_space_pack/GeodesicDome-transformed.glb', qx - 5.5, 0.17, qz + 5.5, {
        targetWidth: 11.5,
        glassOverride: true,
        castShadow: false,
      }),
      // Botanical specimens inside Conservatory
      this.placeAsset('polyhaven/potted_plant_04/potted_plant_04_2k.gltf', qx - 5.5, 0.17, qz + 5.5, { targetHeight: 2.4, castShadow: false }),
      this.placeAsset('polyhaven/fern_02/fern_02_2k.gltf', qx - 7.8, 0.17, qz + 4.2, { targetHeight: 1.4, castShadow: false }),
      this.placeAsset('polyhaven/fern_02/fern_02_2k.gltf', qx - 3.2, 0.17, qz + 6.8, { targetHeight: 1.5, rotY: 1.2, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Flowers.glb', qx - 5.8, 0.17, qz + 8.0, { targetHeight: 0.9, castShadow: false }),

      // Animated Prehistoric Dinosaurs Natural History Showcase
      this.placeAsset('quaternius/dinosaurs_pack/Trex.glb', qx + 4.8, 0.17, qz - 2.2, {
        targetHeight: 4.8,
        rotY: 2.35,
        clipNames: ['TRex_Idle', 'Idle'],
        useSkeletonClone: true,
      }),
      this.placeAsset('quaternius/dinosaurs_pack/Stegosaurus.glb', qx - 6.8, 0.17, qz - 7.2, {
        targetHeight: 2.6,
        rotY: 1.1,
        clipNames: ['Idle'],
        useSkeletonClone: true,
      }),
      this.placeAsset('quaternius/dinosaurs_pack/Triceratops.glb', qx + 7.5, 0.17, qz + 7.0, {
        targetHeight: 2.7,
        rotY: -2.2,
        clipNames: ['Idle'],
        useSkeletonClone: true,
      }),
      // Boulders & Towering Conifers (clear of Stegosaurus and NE camera gateway)
      this.placeAsset('quaternius/nature_pack/Rock_Moss_3.glb', qx - 2.0, 0.17, qz - 10.5, { targetHeight: 1.6, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/Rock_Moss_1.glb', qx + 10.5, 0.17, qz + 1.2, { targetHeight: 1.5, castShadow: false }),
      this.placeAsset('quaternius/nature_pack/PineTree_1.glb', qx - 12, 0.17, qz - 12, { targetHeight: 9.2 }),
      this.placeAsset('quaternius/nature_pack/PineTree_2.glb', qx + 12, 0.17, qz + 12, { targetHeight: 8.6 }),
      this.placeAsset('quaternius/nature_pack/CommonTree_3.glb', qx - 12, 0.17, qz + 12, { targetHeight: 7.4 }),
    ]);
  }

  // --- Campus Fleet & Boulevard Streetlights (r=65m rounded perimeter loop) ---
  private async buildCampusFleetAndStreets(): Promise<void> {
    // Streetlights along the 61.5m inner boulevard curb
    const lightRing: [number, number, number][] = [
      [-32, -61.5, 0], [32, -61.5, 0],
      [-32, 61.5, Math.PI], [32, 61.5, Math.PI],
      [-61.5, -32, Math.PI / 2], [-61.5, 32, Math.PI / 2],
      [61.5, -32, -Math.PI / 2], [61.5, 32, -Math.PI / 2],
    ];
    await Promise.all(
      lightRing.map(([x, z, rotY]) =>
        this.placeAsset('quaternius/street_pack/Streetlight_Double.glb', x, 0.05, z, {
          targetHeight: 6.2,
          rotY,
          castShadow: false,
        })
      )
    );

    // 1. Live Campus Tour Truck with Glowing LED Banner (Kenney delivery.glb replacing primitive box!)
    const tourTruck = await this.placeAsset('kenney/car/delivery.glb', 0, 0.05, 65, {
      targetHeight: 2.8,
    });
    if (tourTruck) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 512, 128);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 504, 120);
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 34px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('< LIVE CAMPUS SHUTTLE >', 256, 64);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const signGeo = new THREE.BoxGeometry(0.18, 0.72, 2.5);
      const signMat = new THREE.MeshBasicMaterial({ map: tex });
      const signMesh = new THREE.Mesh(signGeo, signMat);
      signMesh.position.set(0, 3.25, -0.3);
      tourTruck.add(signMesh);

      this.vehicles.push({
        group: tourTruck,
        progress: 0.0,
        speed: 0.022,
        halfExtent: 65,
        cornerRadius: 12,
        laneOffset: -1.1,
        yawOffset: 0,
      });
    }

    // Additional Animated Campus Vehicles on Outer & Inner Lanes
    const fleetSpecs: [string, number, number, number, number][] = [
      ['kenney/car/van.glb', 0.25, 0.028, 1.1, 0],
      ['kenney/car/taxi.glb', 0.5, -0.032, -1.1, Math.PI],
      ['kenney/car/suv-luxury.glb', 0.72, 0.034, 1.1, 0],
      ['kenney/car/sedan-sports.glb', 0.88, -0.038, -1.1, Math.PI],
    ];
    for (const [model, prog, spd, lane, yawOff] of fleetSpecs) {
      const veh = await this.placeAsset(model, 0, 0.05, 65, { targetHeight: 1.9 });
      if (veh) {
        this.vehicles.push({
          group: veh,
          progress: prog,
          speed: spd,
          halfExtent: 65,
          cornerRadius: 12,
          laneOffset: lane,
          yawOffset: yawOff,
        });
      }
    }
  }

  // --- Perimeter University District Skyline & Woodland Horizon ---
  private async buildUniversitySkyline(): Promise<void> {
    const skylineSpecs: [string, number, number, number, number][] = [
      // North skyline behind CS Hall
      ['kenney/city-commercial/building-skyscraper-a.glb', -48, -92, 34, 0],
      ['quaternius/buildings_pack_3/6Story_Stack_Mat.glb', -22, -96, 26, 0],
      ['quaternius/buildings_pack_3/4Story_Wide_2Doors_Roof_Mat.glb', 16, -94, 21, 0],
      ['kenney/city-commercial/building-skyscraper-b.glb', 46, -90, 32, Math.PI],
      // South skyline behind Admin Hall
      ['kaykit/city/building_A.gltf', -42, 90, 18, Math.PI],
      ['kaykit/city/building_E.gltf', -18, 95, 22, Math.PI],
      ['quaternius/buildings_pack_3/3Story_Balcony_Mat.glb', 22, 92, 18, Math.PI],
      ['kaykit/city/watertower.gltf', 52, 86, 16, 0],
      // East skyline behind Arts Pavilion
      ['quaternius/buildings_pack_2/Building2_Large.glb', 90, -42, 20, -Math.PI / 2],
      ['quaternius/buildings_pack_3/2Story_Columns_Mat.glb', 92, -16, 14, -Math.PI / 2],
      ['kaykit/city/building_B.gltf', 90, 20, 19, -Math.PI / 2],
      ['kenney/city-commercial/building-skyscraper-c.glb', 94, 52, 30, -Math.PI / 2],
      // West skyline behind Science Lab
      ['kenney/city-commercial/building-skyscraper-b.glb', -94, -46, 31, Math.PI / 2],
      ['kaykit/city/building_C.gltf', -90, -14, 17, Math.PI / 2],
      ['quaternius/buildings_pack_3/4Story_Wide_2Doors_Roof_Mat.glb', -92, 18, 20, Math.PI / 2],
      ['kaykit/city/building_D.gltf', -88, 52, 18, Math.PI / 2],
    ];
    await Promise.all(
      skylineSpecs.map(([model, x, z, h, rotY]) =>
        this.placeAsset(model, x, 0.02, z, {
          targetHeight: h,
          rotY,
          castShadow: false,
          receiveShadow: false,
        })
      )
    );

    // Outer Woodland Frame Trees around |73..78| corners
    const outerTrees: [string, number, number, number][] = [
      ['quaternius/nature_pack/PineTree_1.glb', -74, -74, 11],
      ['quaternius/nature_pack/CommonTree_1.glb', -62, -76, 9],
      ['quaternius/nature_pack/PineTree_2.glb', 74, -74, 12],
      ['quaternius/nature_pack/BirchTree_Autumn_1.glb', 62, -76, 9.5],
      ['quaternius/nature_pack/PineTree_1.glb', 74, 74, 11],
      ['quaternius/nature_pack/CommonTree_Autumn_2.glb', 62, 76, 9],
      ['quaternius/nature_pack/PineTree_2.glb', -74, 74, 11.5],
      ['quaternius/nature_pack/Willow_1.glb', -62, 76, 10],
    ];
    await Promise.all(
      outerTrees.map(([model, x, z, h]) =>
        this.placeAsset(model, x, 0.02, z, { targetHeight: h, castShadow: false })
      )
    );
  }

  private async spawnAnimatedStudents(): Promise<void> {
    // Orbiting Strolling & Jogging Visitors around Centennial Plaza Promenade
    const walkers: { r: number; speed: number; angle: number; clip: string; color: number }[] = [
      { r: 11.8, speed: 0.14, angle: 0.4, clip: 'Walk_Loop', color: 0x2563eb },
      { r: 12.6, speed: -0.11, angle: 2.5, clip: 'Walk_Formal_Loop', color: 0xe11d48 },
      { r: 13.4, speed: 0.24, angle: 4.3, clip: 'Jog_Fwd_Loop', color: 0x10b981 },
    ];
    for (const w of walkers) {
      const person = await this.placeAsset('characters/AnimationLibrary_Godot_Standard.gltf', 0, 0.06, 0, {
        targetHeight: 1.75,
        clipNames: [w.clip],
        tintColor: w.color,
        useSkeletonClone: true,
      });
      if (person) {
        this.orbiters.push({
          group: person,
          cx: 0,
          cz: 0,
          radiusX: w.r,
          radiusZ: w.r,
          speed: w.speed,
          angle: w.angle,
          yBase: 0.06,
          faceTangent: true,
          yawOffset: 0,
        });
      }
    }

    // Conversing Duo near Coffee Terrace
    await Promise.all([
      this.placeAsset('characters/AnimationLibrary_Godot_Standard.gltf', 7.6, 0.06, 13.2, {
        targetHeight: 1.75,
        rotY: -1.3,
        clipNames: ['Idle_Talking_Loop'],
        tintColor: 0xf59e0b,
        useSkeletonClone: true,
      }),
      this.placeAsset('characters/AnimationLibrary_Godot_Standard.gltf', 6.4, 0.06, 13.5, {
        targetHeight: 1.72,
        rotY: 1.8,
        clipNames: ['Idle_Loop'],
        tintColor: 0x6366f1,
        useSkeletonClone: true,
      }),
    ]);
  }

  private sampleRoundedLoop(tNorm: number, half: number, r: number, laneOffset: number): { x: number; z: number; angle: number } {
    // Parameterize square loop with rounded corners (total 4 edges + 4 quarter-circle arcs)
    const straightLen = 2 * (half - r);
    const arcLen = 0.5 * Math.PI * r;
    const segLen = straightLen + arcLen;
    const totalLen = 4 * segLen;

    let d = (((tNorm % 1) + 1) % 1) * totalLen;
    const side = Math.floor(d / segLen);
    let localD = d - side * segLen;

    let x = 0;
    let z = 0;
    let tx = 0;
    let tz = 0;

    const hr = half - r;
    if (localD < straightLen) {
      const s = localD - hr;
      if (side === 0) { x = s; z = -half; tx = 1; tz = 0; }
      else if (side === 1) { x = half; z = s; tx = 0; tz = 1; }
      else if (side === 2) { x = -s; z = half; tx = -1; tz = 0; }
      else { x = -half; z = -s; tx = 0; tz = -1; }
    } else {
      const aFrac = (localD - straightLen) / arcLen;
      const a = aFrac * (Math.PI / 2);
      const baseA = side * (Math.PI / 2) - Math.PI / 2;
      const theta = baseA + a;
      let cx = 0, cz = 0;
      if (side === 0) { cx = hr; cz = -hr; }
      else if (side === 1) { cx = hr; cz = hr; }
      else if (side === 2) { cx = -hr; cz = hr; }
      else { cx = -hr; cz = -hr; }
      x = cx + Math.cos(theta) * r;
      z = cz + Math.sin(theta) * r;
      tx = -Math.sin(theta);
      tz = Math.cos(theta);
    }

    // Apply outward lane normal
    const nx = -tz;
    const nz = tx;
    return {
      x: x + nx * laneOffset,
      z: z + nz * laneOffset,
      angle: Math.atan2(tx, tz),
    };
  }

  public update(delta: number, elapsed: number): void {
    // 1. Update skeletal & clip mixers
    for (let i = 0; i < this.animations.length; i++) {
      this.animations[i].mixer.update(delta);
    }

    // 2. Update orbiting koi, dog, and campus walkers
    for (let i = 0; i < this.orbiters.length; i++) {
      const o = this.orbiters[i];
      o.angle += o.speed * delta;
      const x = o.cx + Math.cos(o.angle) * o.radiusX;
      const z = o.cz + Math.sin(o.angle) * o.radiusZ;
      const bob = o.bobAmp ? Math.sin(elapsed * (o.bobFreq ?? 2.0)) * o.bobAmp : 0;
      o.group.position.set(x, o.yBase + bob, z);

      if (o.faceTangent) {
        const dir = o.speed >= 0 ? 1 : -1;
        const dx = -Math.sin(o.angle) * o.radiusX * dir;
        const dz = Math.cos(o.angle) * o.radiusZ * dir;
        o.group.rotation.y = Math.atan2(dx, dz) + (o.yawOffset ?? 0);
      }
    }

    // 3. Update campus boulevard vehicles along rounded 65m perimeter loop
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      v.progress = (v.progress + v.speed * delta + 1) % 1;
      const p = this.sampleRoundedLoop(v.progress, v.halfExtent, v.cornerRadius, v.laneOffset);
      v.group.position.set(p.x, 0.05, p.z);
      v.group.rotation.y = p.angle + (v.speed < 0 ? Math.PI : 0) + v.yawOffset;
    }

    // 4. Hovering spaceship bob
    for (let i = 0; i < this.hoverables.length; i++) {
      const h = this.hoverables[i];
      h.obj.position.y = h.baseY + Math.sin(elapsed * h.freq + h.phase) * h.amp;
      h.obj.rotation.z = Math.sin(elapsed * 0.9 + h.phase) * 0.04;
    }

    // 5. Real-time wall clock hands on Admin Clocktower
    if (this.clockHands.length > 0) {
      const now = new Date();
      const secs = now.getSeconds() + now.getMilliseconds() / 1000;
      const mins = now.getMinutes() + secs / 60;
      const hrs = (now.getHours() % 12) + mins / 60;

      const secAngle = -(secs / 60) * Math.PI * 2;
      const minAngle = -(mins / 60) * Math.PI * 2;
      const hrAngle = -(hrs / 12) * Math.PI * 2;

      for (const ch of this.clockHands) {
        ch.second.rotation.z = secAngle;
        ch.minute.rotation.z = minAngle;
        ch.hour.rotation.z = hrAngle;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.envMap?.dispose();
    this.dracoLoader.dispose();
    this.scene.remove(this.root);
  }
}
