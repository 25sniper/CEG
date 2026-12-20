import * as THREE from 'three';
import { eventBus } from './core/EventBus';
import { PerformanceMonitor } from './core/PerformanceMonitor';
import type { CampusCameraBridge, ZoneEventPayload } from './types';
import { CampusScene } from './scene/CampusScene';
import { GhostControls } from './controls/GhostControls';
import { ZoneManager } from './scene/ZoneManager';

/**
 * Main Application Orchestrator for the Campus Digital Twin Prototype.
 */
export class CampusApplication {
  private canvas: HTMLCanvasElement;
  private scene: CampusScene;
  private controls: GhostControls;
  private zoneManager: ZoneManager;
  private perfMonitor: PerformanceMonitor;
  private clock: THREE.Clock;

  private isRunning: boolean = false;
  private animationFrameId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;

  // DOM elements
  private loadingScreen: HTMLElement | null = null;
  private pointerLockPrompt: HTMLElement | null = null;
  private zoneNameElement: HTMLElement | null = null;

  constructor(customCanvas?: HTMLCanvasElement) {
    const canvasElement = customCanvas ||
      (typeof document !== 'undefined'
        ? ((document.getElementById('campus-canvas') ||
            document.getElementById('canvas3d') ||
            document.querySelector('canvas')) as HTMLCanvasElement | null)
        : null);

    if (!canvasElement) {
      throw new Error('[CampusApplication] Canvas element not found in DOM.');
    }
    this.canvas = canvasElement;

    this.clock = new THREE.Clock();
    this.perfMonitor = new PerformanceMonitor(eventBus);
    this.perfMonitor.registerGlobalHook();

    // Cache DOM references
    this.loadingScreen = document.getElementById('loading-screen');
    this.pointerLockPrompt = document.getElementById('pointer-lock-prompt');
    this.zoneNameElement = document.getElementById('zone-name');

    // 1. Initialize Scene (M1_2)
    this.scene = new CampusScene(this.canvas);
    this.perfMonitor.setRenderer(this.scene.getRenderer());

    // 2. Initialize Navigation Controls (M1_3)
    this.controls = new GhostControls(this.scene.getCamera(), this.canvas, eventBus);

    // 3. Initialize Spatial Zone Manager (M1_3)
    this.zoneManager = new ZoneManager(eventBus);

    // 4. Setup Test Automation Bridges & UI Event Listeners
    this.setupCameraBridge();
    this.setupEventListeners();
    this.setupResizeHandling();
    this.setupQuickTeleports();

    // Initial zone update
    this.zoneManager.update(this.scene.getCamera().position);
  }

  /**
   * Expose window.__CAMPUS_CAMERA__ contract for automated testing.
   */
  private setupCameraBridge(): void {
    const camera = this.scene.getCamera();
    const bridge: CampusCameraBridge = {
      getPosition: () => ({
        x: Math.round(camera.position.x * 1000) / 1000,
        y: Math.round(camera.position.y * 1000) / 1000,
        z: Math.round(camera.position.z * 1000) / 1000
      }),
      setPosition: (x: number, y: number, z: number) => {
        camera.position.set(x, y, z);
        this.zoneManager.update(camera.position);
      },
      getVelocity: () => {
        const v = this.controls.getVelocity();
        return {
          x: Math.round(v.x * 1000) / 1000,
          y: Math.round(v.y * 1000) / 1000,
          z: Math.round(v.z * 1000) / 1000
        };
      },
      setVelocity: (x: number, y: number, z: number) => {
        this.controls.setVelocity(new THREE.Vector3(x, y, z));
      },
      getRotation: () => ({
        pitch: Math.round(this.controls.getPitch() * 10000) / 10000,
        yaw: Math.round(this.controls.getYaw() * 10000) / 10000,
        roll: 0
      }),
      setRotation: (pitch: number, yaw: number) => {
        this.controls.setRotation(pitch, yaw);
      },
      teleportTo: (x: number, y: number, z: number, yaw?: number, pitch?: number) => {
        this.controls.teleportTo(x, y, z, yaw, pitch);
        this.zoneManager.update(camera.position);
      },
      teleportToZone: (zoneId: string) => {
        return this.zoneManager.teleportToZone(zoneId, this.controls);
      },
      resetToSpawn: () => {
        this.zoneManager.teleportToZone('zone_plaza', this.controls);
      },
      getCurrentZone: () => this.zoneManager.getCurrentZoneName(),
      getCurrentZoneId: () => this.zoneManager.getCurrentZoneId(),
      isLocked: () => this.controls.isLocked(),
      setLock: (locked: boolean) => {
        if (locked) {
          this.controls.lock();
        } else {
          this.controls.unlock();
        }
      },
      isEnabled: () => this.controls.isEnabled(),
      setEnabled: (enabled: boolean) => {
        this.controls.setEnabled(enabled);
      }
    };

    if (typeof window !== 'undefined') {
      window.__CAMPUS_CAMERA__ = bridge;
      window.__CAMPUS_EVENT_BUS__ = eventBus;
    }
  }

  /**
   * Bind event bus reactions to UI and interaction state.
   */
  private setupEventListeners(): void {
    // Zone changes -> update HUD badge
    eventBus.on('zone:changed', (payload: ZoneEventPayload) => {
      if (this.zoneNameElement) {
        this.zoneNameElement.textContent = `📍 ${payload.zoneName}`;
      }
      
      // Community Places Demo
      if (payload.zoneId === 'zone_cs' || payload.zoneId === 'zone_arts') {
        this.showToast(`Entered ${payload.zoneName} Community Space — Voice Chat Connected`);
      }
    });

    // Pointer lock changes -> update prompt visibility
    eventBus.on('pointerlock:changed', ({ isLocked }) => {
      if (this.pointerLockPrompt) {
        if (isLocked) {
          this.pointerLockPrompt.classList.add('hidden');
        } else {
          this.pointerLockPrompt.classList.remove('hidden');
        }
      }
    });

    // Dismiss loading screen on ready
    eventBus.on('app:ready', () => {
      if (this.loadingScreen) {
        this.loadingScreen.classList.add('fade-out');
        setTimeout(() => {
          if (this.loadingScreen) this.loadingScreen.classList.add('hidden');
        }, 500);
      }
    });

    // Keyboard shortcuts for quick diagnostics or teleport
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (e: KeyboardEvent) => {
        // Ignore hotkeys when typing in input/textarea
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
          return;
        }

        if (e.code === 'Digit1') this.zoneManager.teleportToZone('zone_plaza', this.controls);
        if (e.code === 'Digit2') this.zoneManager.teleportToZone('zone_cs', this.controls);
        if (e.code === 'Digit3') this.zoneManager.teleportToZone('zone_arts', this.controls);
        if (e.code === 'Digit4') this.zoneManager.teleportToZone('zone_science', this.controls);
        if (e.code === 'Digit5') this.zoneManager.teleportToZone('zone_admin', this.controls);
        if (e.code === 'Digit6') this.teleportToScenery('koi');
        if (e.code === 'Digit7') this.teleportToScenery('spaceport');
        if (e.code === 'Digit8') this.teleportToScenery('market');
        if (e.code === 'Digit9') this.teleportToScenery('paleo');
      });
    }

    // Landing Dashboard Logic
    const dashboard = document.getElementById('landing-dashboard');
    const enterBtn = document.getElementById('enter-campus-btn');
    
    // Initially, show the dashboard
    if (dashboard) {
      dashboard.classList.remove('hidden');
    }

    if (enterBtn && dashboard) {
      enterBtn.addEventListener('click', () => {
        dashboard.classList.add('hidden');
        // Optionally request pointer lock immediately
        this.canvas.requestPointerLock();
      });
    }
  }

  /**
   * Display a temporary toast message in the UI
   */
  private showToast(message: string): void {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('toast-container');
    if (!container) return;

    while (container.children.length >= 1) {
      container.firstElementChild?.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  /**
   * Handle responsive viewport resizing.
   */
  private setupResizeHandling(): void {
    if (typeof window === 'undefined') return;

    const onResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      this.scene.onResize(width, height);
    };

    window.addEventListener('resize', onResize);

    const appEl = document.getElementById('app');
    if (appEl && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => onResize());
      this.resizeObserver.observe(appEl);
    }
  }

  private teleportToScenery(key: string): void {
    const spots: Record<string, { x: number; y: number; z: number; yaw: number; pitch: number; label: string }> = {
      koi: { x: 20.5, y: 4.4, z: -20.5, yaw: -Math.PI / 4, pitch: -0.15, label: 'NE Zen Koi Lagoon & Wildlife Grove' },
      spaceport: { x: -20.5, y: 4.4, z: -20.5, yaw: Math.PI / 4, pitch: -0.15, label: 'NW Aero-Robotics Spaceport' },
      market: { x: 20.5, y: 4.4, z: 20.5, yaw: -Math.PI * 0.75, pitch: -0.15, label: 'SE Autumn Sculpture Plaza & Market' },
      paleo: { x: -20.5, y: 4.4, z: 20.5, yaw: Math.PI * 0.75, pitch: -0.15, label: 'SW Paleontology Park & Conservatory' },
    };
    const spot = spots[key];
    if (!spot) return;
    this.controls.teleportTo(spot.x, spot.y, spot.z, spot.yaw, spot.pitch);
    this.zoneManager.update(this.scene.getCamera().position);
    this.showToast(`Exploring ${spot.label}`);
  }

  /**
   * Setup UI buttons for quick teleporting & lighting presets.
   */
  private setupQuickTeleports(): void {
    if (typeof document === 'undefined') return;

    const buttons = document.querySelectorAll<HTMLButtonElement>('.teleport-btn[data-zone]');
    buttons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const zoneId = btn.getAttribute('data-zone');
        if (zoneId) {
          this.zoneManager.teleportToZone(zoneId, this.controls);
        }
      });
    });

    const sceneryBtns = document.querySelectorAll<HTMLButtonElement>('.teleport-btn[data-scenery]');
    sceneryBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-scenery');
        if (key) {
          this.teleportToScenery(key);
        }
      });
    });

    const lightBtns = document.querySelectorAll<HTMLButtonElement>('.lighting-btn[data-time]');
    lightBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const preset = btn.getAttribute('data-time') as 'daylight' | 'sunset' | 'twilight' | null;
        if (!preset) return;
        lightBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.scene.setTimeOfDay(preset);
      });
    });
  }

  /**
   * Primary Animation Render Loop.
   */
  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();

    const loop = () => {
      if (!this.isRunning) return;

      this.perfMonitor.beginFrame();

      // Delta clamping to prevent physics exploding on background tab restore
      const rawDelta = this.clock.getDelta();
      const delta = Math.min(rawDelta, 0.1);

      // 1. Update Ghost Navigation
      this.controls.update(delta);

      // 2. Update Spatial Zone Detection
      const cameraPos = this.scene.getCamera().position;
      this.zoneManager.update(cameraPos);

      // 3. Update Procedural Scene Animations
      this.scene.update(delta);

      // 4. Render WebGL Frame
      this.scene.render();

      // 5. Conclude Frame Performance Measurement
      this.perfMonitor.endFrame();

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  /**
   * Teardown loop and listeners (for testing/cleanup).
   */
  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    this.controls.destroy();
    this.scene.dispose();
  }

  public getScene(): CampusScene {
    return this.scene;
  }

  public getControls(): GhostControls {
    return this.controls;
  }

  public getZoneManager(): ZoneManager {
    return this.zoneManager;
  }

  public getPerformanceMonitor(): PerformanceMonitor {
    return this.perfMonitor;
  }
}

// Auto-bootstrap when DOM content is loaded
if (typeof window !== 'undefined') {
  const bootstrap = () => {
    try {
      const app = new CampusApplication();
      app.start();
      window.__CAMPUS_APP__ = app;
    } catch (err) {
      console.error('[CampusApplication] Fatal initialization failure:', err);
      const loadingStatus = document.getElementById('loading-status');
      if (loadingStatus) {
        loadingStatus.textContent = 'Initialization failed. Check WebGL support.';
        loadingStatus.style.color = '#ef4444';
      }
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
}
