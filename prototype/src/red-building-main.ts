import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { resolvePublicAsset } from './core/assetUrl';
import { PerformanceMonitor } from './core/PerformanceMonitor';
import { eventBus } from './core/EventBus';
import { CEGRedBuildingReconstructor, type ReconstructedModelResult } from './red-building-demo/CEGRedBuildingReconstructor';
import { CAMERA_PRESETS, DEFAULT_PARAMS } from './red-building-demo/prdPipelineData';
import type { CameraPreset, LightingPreset, ReconstructionParams } from './red-building-demo/types';

const HERO_PRESET_IDS = [
  'front-plaza',
  'clocktower-detail',
  'aerial-front',
  'aerial-drone',
  'west-corner',
  'arch-corridor',
  'inner-courtyard',
  'rear-north'
];

class CEGRedBuildingApp {
  private canvas: HTMLCanvasElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private perfMonitor: PerformanceMonitor;
  private clock = new THREE.Clock();

  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private envMap: THREE.Texture | null = null;

  private reconstructor = new CEGRedBuildingReconstructor();
  private params: ReconstructionParams = { ...DEFAULT_PARAMS };
  private modelResult: ReconstructedModelResult | null = null;
  private lighting: LightingPreset = 'daylight';

  // Camera glide animation state
  private cameraLerp: {
    active: boolean;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    fromFov: number;
    toFov: number;
    progress: number;
  } = {
    active: false,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    fromFov: 40,
    toFov: 40,
    progress: 1
  };

  // Optional WASD / Arrow keyboard pan
  private keys = new Set<string>();
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };

  constructor() {
    const canvas = document.getElementById('campus-canvas') as HTMLCanvasElement | null;
    if (!canvas) {
      throw new Error('[CEGRedBuildingApp] Canvas #campus-canvas missing');
    }
    this.canvas = canvas;

    this.perfMonitor = new PerformanceMonitor(eventBus);
    this.perfMonitor.registerGlobalHook();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbce0f5);
    this.scene.fog = new THREE.Fog(0xbce0f5, 210, 480);

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.25, 850);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 240;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.perfMonitor.setRenderer(this.renderer);

    // Chennai tropical sky lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x5c5346, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6e5, 2.2);
    this.sunLight.position.set(62, 85, 74);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const d = 105;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0003;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0xc7dfff, 0.55);
    this.fillLight.position.set(-70, 38, -50);
    this.scene.add(this.fillLight);

    // Start immediately on hero Front Plaza camera & assemble immediate placeholder pass
    this.applyPreset(CAMERA_PRESETS[0], true);
    this.rebuildModel();
    this.setupUI();
    this.setupEvents();
    this.startLoop();

    void this.loadAsyncAssets();
  }

  private async loadAsyncAssets(): Promise<void> {
    this.loadHDRI();
    await this.reconstructor.loadTextures(resolvePublicAsset('assets/pbr/ceg_red'));
    this.rebuildModel();
    this.dismissLoader();
  }

  private loadHDRI(): void {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      new RGBELoader().load(
        resolvePublicAsset('assets/hdri/kloofendal_43d_clear_puresky_2k.hdr'),
        (hdr) => {
          const rt = pmrem.fromEquirectangular(hdr);
          this.envMap = rt.texture;
          this.scene.environment = this.envMap;
          if (this.lighting === 'daylight') {
            this.scene.background = this.envMap;
            this.scene.backgroundBlurriness = 0.04;
          }
          this.scene.environmentIntensity = 0.65;
          hdr.dispose();
          pmrem.dispose();
        },
        undefined,
        () => pmrem.dispose()
      );
    } catch {
      // Fallback sky color remains active
    }
  }

  private rebuildModel(): void {
    if (this.modelResult) {
      this.scene.remove(this.modelResult.root);
      this.modelResult.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    }
    this.modelResult = this.reconstructor.reconstruct(this.params);
    this.scene.add(this.modelResult.root);
    this.applyNightWindowBoost();
  }

  private applyNightWindowBoost(): void {
    if (!this.modelResult) return;
    const isNight = this.lighting === 'night';
    const isSunset = this.lighting === 'sunset';
    const winMat = this.modelResult.materials.windowGlass;
    const clockMat = this.modelResult.materials.clockDial;
    if (winMat) {
      winMat.emissive.set(isNight ? 0xf59e0b : isSunset ? 0xfbbf24 : 0x000000);
      winMat.emissiveIntensity = isNight ? 0.55 : isSunset ? 0.16 : 0;
    }
    if (clockMat) {
      clockMat.emissive.set(isNight ? 0xfef3c7 : 0xfff8dc);
      clockMat.emissiveIntensity = isNight ? 0.72 : 0.08;
    }
  }

  private setLighting(preset: LightingPreset): void {
    this.lighting = preset;
    if (preset === 'daylight') {
      const sky = new THREE.Color(0xbce0f5);
      this.scene.background = this.envMap ?? sky;
      this.scene.backgroundBlurriness = 0.04;
      if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.copy(sky);
      this.sunLight.color.setHex(0xfff6e5);
      this.sunLight.intensity = 2.2;
      this.sunLight.position.set(62, 85, 74);
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x5c5346);
      this.hemiLight.intensity = 0.72;
      this.fillLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.65;
      this.renderer.toneMappingExposure = 1.04;
    } else if (preset === 'sunset') {
      const warm = new THREE.Color(0xfdba74);
      this.scene.background = warm;
      if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.setHex(0xfb923c);
      this.sunLight.color.setHex(0xff944d);
      this.sunLight.intensity = 2.5;
      this.sunLight.position.set(-90, 28, 65);
      this.hemiLight.color.setHex(0xfed7aa);
      this.hemiLight.groundColor.setHex(0x3f2e3e);
      this.hemiLight.intensity = 0.62;
      this.fillLight.intensity = 0.45;
      this.scene.environmentIntensity = 0.48;
      this.renderer.toneMappingExposure = 1.02;
    } else {
      const night = new THREE.Color(0x0b132b);
      this.scene.background = night;
      if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.setHex(0x0f172a);
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.75;
      this.sunLight.position.set(-55, 70, 50);
      this.hemiLight.color.setHex(0x1e3a8a);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 0.48;
      this.fillLight.intensity = 0.35;
      this.scene.environmentIntensity = 0.28;
      this.renderer.toneMappingExposure = 1.18;
    }
    this.applyNightWindowBoost();
  }

  private applyPreset(preset: CameraPreset, immediate = false): void {
    const toPos = new THREE.Vector3(...preset.position);
    const toTarget = new THREE.Vector3(...preset.target);

    if (immediate) {
      this.camera.position.copy(toPos);
      this.controls.target.copy(toTarget);
      this.camera.fov = preset.fov;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      return;
    }

    this.cameraLerp = {
      active: true,
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      fromFov: this.camera.fov,
      toFov: preset.fov,
      progress: 0
    };
  }

  private setupUI(): void {
    // Camera viewpoint pills
    const strip = document.getElementById('camera-presets');
    if (strip) {
      const presets = CAMERA_PRESETS.filter((p) => HERO_PRESET_IDS.includes(p.id));
      presets.forEach((preset, idx) => {
        const btn = document.createElement('button');
        btn.className = `preset-btn${idx === 0 ? ' active' : ''}`;
        btn.textContent = preset.label;
        btn.addEventListener('click', () => {
          strip.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.applyPreset(preset, false);
        });
        strip.appendChild(btn);
      });
    }

    // Lighting buttons
    document.querySelectorAll<HTMLButtonElement>('[data-lighting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-lighting') as LightingPreset | null;
        if (!mode) return;
        document.querySelectorAll('[data-lighting]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.setLighting(mode);
      });
    });

    // Classic vs Bilingual Tamil+EN signboard toggle
    const signBtn = document.getElementById('btn-signage');
    signBtn?.addEventListener('click', () => {
      const next = this.params.signageStyle === 'classic' ? 'modern' : 'classic';
      this.params.signageStyle = next;
      signBtn.textContent = next === 'classic' ? 'Sign: Classic' : 'Sign: தமிழ் + EN';
      this.rebuildModel();
    });

    // Architectural component info card dismiss
    document.getElementById('btn-close-card')?.addEventListener('click', () => {
      document.getElementById('component-card')?.classList.add('hidden');
    });
  }

  private setupEvents(): void {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w <= 0 || h <= 0) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    window.addEventListener('keydown', (e) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'].includes(e.code)) {
        this.keys.add(e.code);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.keys.clear());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 5 || !this.modelResult) return;

      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.modelResult.root.children, true);
      if (hits.length === 0) return;

      let curr: THREE.Object3D | null = hits[0].object;
      while (curr && curr.parent !== this.modelResult.root) {
        curr = curr.parent;
      }
      if (!curr) return;

      const info = this.modelResult.components.find((c) => c.id === curr?.name);
      if (info) {
        const card = document.getElementById('component-card');
        const title = document.getElementById('component-title');
        const desc = document.getElementById('component-desc');
        if (title) title.textContent = info.label;
        if (desc) desc.textContent = info.description;
        card?.classList.remove('hidden');
      }
    });
  }

  private dismissLoader(): void {
    const loader = document.getElementById('loading-screen');
    if (loader) {
      loader.classList.add('fade-out');
      setTimeout(() => loader.classList.add('hidden'), 450);
    }
  }

  private updateKeyboardPan(dt: number): void {
    if (this.keys.size === 0) return;
    this.cameraLerp.active = false;

    const speed = 28 * dt;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0) forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = new THREE.Vector3();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(forward);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(forward);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);
    if (this.keys.has('KeyE')) move.y += 0.65;
    if (this.keys.has('KeyQ')) move.y -= 0.65;

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed);
      this.camera.position.add(move);
      this.controls.target.add(move);
      this.camera.position.y = Math.max(1.5, this.camera.position.y);
      this.controls.target.y = Math.max(0.5, this.controls.target.y);
    }
  }

  private updateClockHands(): void {
    if (!this.modelResult) return;
    const now = new Date();
    const mins = now.getMinutes() + now.getSeconds() / 60;
    const hrs = (now.getHours() % 12) + mins / 60;
    const minAngle = -(mins / 60) * Math.PI * 2;
    const hrAngle = -(hrs / 12) * Math.PI * 2;

    for (const ch of this.modelResult.clockHands) {
      ch.minute.rotation.z = minAngle;
      ch.hour.rotation.z = hrAngle;
    }
  }

  private startLoop(): void {
    const tick = () => {
      this.perfMonitor.beginFrame();
      const dt = Math.min(this.clock.getDelta(), 0.1);

      if (this.cameraLerp.active) {
        this.cameraLerp.progress = Math.min(1, this.cameraLerp.progress + dt * 2.1);
        const t = 1 - Math.pow(1 - this.cameraLerp.progress, 3);
        this.camera.position.lerpVectors(this.cameraLerp.fromPos, this.cameraLerp.toPos, t);
        this.controls.target.lerpVectors(this.cameraLerp.fromTarget, this.cameraLerp.toTarget, t);
        this.camera.fov = THREE.MathUtils.lerp(this.cameraLerp.fromFov, this.cameraLerp.toFov, t);
        this.camera.updateProjectionMatrix();
        if (this.cameraLerp.progress >= 1) this.cameraLerp.active = false;
      }

      this.updateKeyboardPan(dt);
      this.controls.update();
      this.updateClockHands();

      this.renderer.render(this.scene, this.camera);
      this.perfMonitor.endFrame();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CEGRedBuildingApp();
});
