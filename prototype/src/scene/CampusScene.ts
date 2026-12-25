import * as THREE from 'three';
import { EnvironmentBuilder } from './EnvironmentBuilder';
import { BuildingBuilder } from './BuildingBuilder';
import { BatchRegistry } from './BatchRegistry';
import { CampusCollectionEnhancer, type TimeOfDayPreset } from './CampusCollectionEnhancer';
import { resolvePublicAsset } from '../core/assetUrl';

export interface CampusSceneOptions {
  canvas: HTMLCanvasElement;
  enableShadows?: boolean;
}

export class CampusScene {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;

  private batchRegistry: BatchRegistry;
  private enhancer: CampusCollectionEnhancer;
  private elapsed: number = 0;

  // Weather & GPU Fountain Particles
  private weatherPoints?: THREE.Points;
  private weatherVelocities: number[] = [];
  private fountainPoints?: THREE.Points;
  private fountainMaterial?: THREE.ShaderMaterial;

  constructor(canvasOrOptions: HTMLCanvasElement | CampusSceneOptions) {
    const canvas = (canvasOrOptions instanceof HTMLCanvasElement)
      ? canvasOrOptions
      : canvasOrOptions.canvas;
    const enableShadows = (canvasOrOptions instanceof HTMLCanvasElement)
      ? true
      : (canvasOrOptions.enableShadows ?? true);

    // 1. Scene & Fog Setup
    this.scene = new THREE.Scene();
    const fogColor = new THREE.Color(0xbfe3f7);
    this.scene.background = fogColor;
    this.scene.fog = new THREE.Fog(fogColor, 70, 230);

    // 2. Camera Setup (Spawn at (0, 1.8, 15) looking North toward Plaza (0, 1.8, 0))
    const width = (typeof window !== 'undefined') ? window.innerWidth : 1920;
    const height = (typeof window !== 'undefined') ? window.innerHeight : 1080;
    const aspect = width / (height || 1);
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 450);
    this.camera.position.set(0, 1.8, 15);
    this.camera.lookAt(0, 1.8, 0);

    // 3. WebGLRenderer Setup
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.setSize(width, height);
    if (typeof window !== 'undefined') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    if (enableShadows) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    // 4. Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 0.7);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
    this.sunLight.position.set(45, 65, 32);
    this.sunLight.castShadow = enableShadows;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 1.0;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.bias = -0.0004;

    const d = 82;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.sunLight.target.position.set(0, 0, 0);

    // 5. Build Environment and Buildings via Batched Pipelines (exact 23-mesh contract)
    this.batchRegistry = new BatchRegistry();
    this.enhancer = new CampusCollectionEnhancer(this.scene, this.renderer, this.sunLight, this.hemiLight);
    this.buildScene();
  }

  private buildScene(): void {
    const envBuilder = new EnvironmentBuilder(this.batchRegistry);
    envBuilder.build();

    const bldBuilder = new BuildingBuilder(this.batchRegistry);
    bldBuilder.build();

    const campusGroup = this.batchRegistry.assembleGroup('campus-scene-batched');
    this.scene.add(campusGroup);

    // Upgrade batched materials with real CC0 PBR textures asynchronously
    void this.batchRegistry.loadPBRTextures(resolvePublicAsset('assets/pbr'));

    this.setupDynamicPosters();
    this.setupWeatherAndFountain();

    // Load staged 3D asset collections (wildlife, bots, spaceport, market, skyline, HDRI)
    this.enhancer.init();
  }

  private setupDynamicPosters(): void {
    const createPoster = (
      title: string,
      subtitle: string,
      bgTop: string,
      bgBot: string,
      accent: string
    ) => {
      const group = new THREE.Group();
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = typeof ctx.createLinearGradient === 'function'
          ? ctx.createLinearGradient(0, 0, 512, 256)
          : null;
        if (grad && typeof grad.addColorStop === 'function') {
          grad.addColorStop(0, bgTop);
          grad.addColorStop(1, bgBot);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = bgTop;
        }
        ctx.fillRect(0, 0, 512, 256);

        ctx.strokeStyle = accent;
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 492, 236);

        ctx.fillStyle = accent;
        ctx.fillRect(28, 34, 12, 188);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 58, 98);

        ctx.fillStyle = accent;
        ctx.font = 'bold 24px monospace';
        ctx.fillText(subtitle, 58, 165);
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, 3.9, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 })
      );
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 3.6),
        new THREE.MeshBasicMaterial({ map: texture })
      );
      face.position.z = 0.12;
      group.add(frame, face);
      return group;
    };

    // Poster 1: CS Hall Upper South Spandrel (clearly above fountain spray)
    const p1 = createPoster('AI & ROBOTICS LAB', 'SYMPOSIUM • OCT 15 • TURING HALL', '#0f172a', '#1e3a8a', '#38bdf8');
    p1.position.set(0, 11.4, -34.7);
    this.scene.add(p1);

    // Poster 2: Arts Pavilion West Portico Pediment Banner
    const p2 = createPoster('AUTUMN SHOWCASE', 'SCULPTURE & ACOUSTIC ARTS', '#4a044e', '#831843', '#f472b6');
    p2.position.set(33.3, 10.6, 0);
    p2.rotation.y = -Math.PI / 2;
    this.scene.add(p2);
  }

  private setupWeatherAndFountain(): void {
    // 1. Soft Snow / Ambient Sparkle Weather System
    const weatherGeo = new THREE.BufferGeometry();
    const weatherCount = 2600;
    const positions = new Float32Array(weatherCount * 3);
    for (let i = 0; i < weatherCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 180;
      positions[i * 3 + 1] = Math.random() * 44;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 180;
      this.weatherVelocities.push(1.6 + Math.random() * 1.8);
    }
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = typeof ctx.createRadialGradient === 'function'
        ? ctx.createRadialGradient(8, 8, 1, 8, 8, 7)
        : null;
      if (g && typeof g.addColorStop === 'function') {
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = 'white';
      }
      ctx.fillRect(0, 0, 16, 16);
    }
    const tex = new THREE.CanvasTexture(canvas);

    const weatherMat = new THREE.PointsMaterial({
      size: 0.28,
      map: tex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    this.scene.add(this.weatherPoints);

    // 2. 1,000,000-Particle Curvy Bellagio Fountain on Analytical GPU Shader (60+ FPS!)
    const fountainGeo = new THREE.BufferGeometry();
    const fountainCount = 1000000;
    const fPositions = new Float32Array(fountainCount * 3);
    const fVelocities = new Float32Array(fountainCount * 3);
    const fSeeds = new Float32Array(fountainCount * 2);

    for (let i = 0; i < fountainCount; i++) {
      // Three Bellagio tiers: central high crown (25%), inner ring (40%), outer wide ring (35%)
      const roll = Math.random();
      let radius: number;
      let py0: number;
      let outward: number;
      let upward: number;
      let duration: number;

      if (roll < 0.25) {
        // Central soaring jet
        radius = 0.08 + Math.random() * 0.14;
        py0 = 2.25;
        outward = 0.35 + Math.random() * 0.25;
        upward = 7.6 + (Math.random() - 0.5) * 0.8;
        duration = 1.85;
      } else if (roll < 0.65) {
        // Inner graceful parabolic ring
        radius = 0.45 + (Math.random() - 0.5) * 0.08;
        py0 = 1.95;
        outward = 1.15 + (Math.random() - 0.5) * 0.2;
        upward = 5.4 + (Math.random() - 0.5) * 0.6;
        duration = 1.5;
      } else {
        // Outer wide tiered spray into main basin
        radius = 1.3 + (Math.random() - 0.5) * 0.12;
        py0 = 1.45;
        outward = 1.65 + (Math.random() - 0.5) * 0.22;
        upward = 3.8 + (Math.random() - 0.5) * 0.5;
        duration = 1.28;
      }

      const angle = Math.random() * Math.PI * 2;
      fPositions[i * 3] = Math.cos(angle) * radius;
      fPositions[i * 3 + 1] = py0;
      fPositions[i * 3 + 2] = Math.sin(angle) * radius;

      fVelocities[i * 3] = Math.cos(angle) * outward + (Math.random() - 0.5) * 0.18;
      fVelocities[i * 3 + 1] = upward;
      fVelocities[i * 3 + 2] = Math.sin(angle) * outward + (Math.random() - 0.5) * 0.18;

      fSeeds[i * 2] = Math.random() * duration;
      fSeeds[i * 2 + 1] = duration;
    }

    fountainGeo.setAttribute('position', new THREE.BufferAttribute(fPositions, 3));
    fountainGeo.setAttribute('aVelocity', new THREE.BufferAttribute(fVelocities, 3));
    fountainGeo.setAttribute('aSeed', new THREE.BufferAttribute(fSeeds, 2));
    fountainGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.0, 0), 6.0);

    this.fountainMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uDragK: { value: Math.LN2 },
        uGravity: { value: 9.8 },
        uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aVelocity;
        attribute vec2 aSeed;
        uniform float uTime;
        uniform float uDragK;
        uniform float uGravity;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          float age = mod(uTime + aSeed.x, aSeed.y);
          float expKt = exp(-uDragK * age);
          float invK = (1.0 - expKt) / uDragK;
          float gOverK = uGravity / uDragK;

          vec3 p;
          p.x = position.x + aVelocity.x * invK;
          p.z = position.z + aVelocity.z * invK;
          p.y = position.y + (aVelocity.y + gOverK) * invK - gOverK * age;

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          float dist = max(-mvPosition.z, 1.0);
          gl_PointSize = clamp((2.1 * uPixelRatio) / dist, 1.0, 2.7);

          float fadeIn = smoothstep(0.0, 0.08, age);
          float fadeBasin = smoothstep(0.52, 0.78, p.y);
          vAlpha = 0.036 * fadeIn * fadeBasin;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.002) discard;
          vec2 c = gl_PointCoord - 0.5;
          float r2 = dot(c, c);
          if (r2 > 0.25) discard;
          float soft = 1.0 - smoothstep(0.03, 0.25, r2);
          gl_FragColor = vec4(0.55, 0.90, 1.0, vAlpha * soft);
        }
      `,
    });

    this.fountainPoints = new THREE.Points(fountainGeo, this.fountainMaterial);
    this.fountainPoints.frustumCulled = false;
    this.scene.add(this.fountainPoints);
  }

  public setTimeOfDay(preset: TimeOfDayPreset): void {
    this.enhancer.setTimeOfDay(preset, (emissiveBoost) => {
      this.batchRegistry.setLightingEmissiveBoost(emissiveBoost);
    });
  }

  public setWeatherVisible(visible: boolean): void {
    if (this.weatherPoints) {
      this.weatherPoints.visible = visible;
    }
  }

  public getBatchRegistry(): BatchRegistry {
    return this.batchRegistry;
  }

  public onResize(width: number, height: number): void {
    if (height <= 0 || width <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public update(delta: number): void {
    this.elapsed += delta;

    // 1. Update Analytical GPU Fountain Shader uniform
    if (this.fountainMaterial) {
      this.fountainMaterial.uniforms.uTime.value = this.elapsed;
    }

    // 2. Update Weather (Snow)
    if (this.weatherPoints && this.weatherPoints.visible) {
      const positions = this.weatherPoints.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < this.weatherVelocities.length; i++) {
        positions[i * 3 + 1] -= this.weatherVelocities[i] * delta;
        positions[i * 3] -= delta * 0.45;
        if (positions[i * 3 + 1] < 0) {
          positions[i * 3 + 1] = 44;
          positions[i * 3] = (Math.random() - 0.5) * 180;
        }
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Update staged 3D collections (animations, koi, wildlife, vehicles, clock hands)
    this.enhancer.update(delta, this.elapsed);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public dispose(): void {
    this.enhancer.dispose();
    this.batchRegistry.disposeTextures();
    this.fountainMaterial?.dispose();
    this.renderer.dispose();
    this.scene.clear();
  }
}
