import type * as THREE from 'three';
import type { CampusPerfMetrics, CampusPerfTracker } from '../types';
import type { EventBus } from './EventBus';

/**
 * Tracks FPS, draw calls, triangle count, hitches, and load time.
 * Populates window.__CAMPUS_PERF__ and updates the HUD overlay at 4Hz.
 */
export class PerformanceMonitor implements CampusPerfTracker {
  private startTime: number;
  private firstFrameTime: number = 0;
  private isAppReady: boolean = false;

  private frameDeltas: number[] = [];
  private windowSize: number;
  private lastFrameTimestamp: number = 0;
  private currentFrameTimeMs: number = 0;
  private totalFrameCount: number = 0;
  private hitchCount: number = 0;

  private manualLoadTimeMs: number = 0;
  private manualDrawCalls: number = 0;
  private manualTriangles: number = 0;

  private renderer: THREE.WebGLRenderer | null = null;
  private eventBus: EventBus | null = null;

  // DOM Elements for throttled HUD updates
  private fpsElement: HTMLElement | null = null;
  private drawCallsElement: HTMLElement | null = null;
  private trianglesElement: HTMLElement | null = null;
  private frameTimeElement: HTMLElement | null = null;
  private lastDomUpdateTime: number = 0;
  private readonly domUpdateIntervalMs: number = 250; // 4Hz

  constructor(eventBusOrWindowSize?: EventBus | number, maybeWindowSize?: number) {
    if (typeof eventBusOrWindowSize === 'number') {
      this.windowSize = eventBusOrWindowSize;
      this.eventBus = null;
    } else {
      this.eventBus = eventBusOrWindowSize || null;
      this.windowSize = maybeWindowSize ?? 60;
    }

    this.startTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    this.initDomElements();
  }

  private initDomElements(): void {
    if (typeof document === 'undefined') return;
    this.fpsElement = document.getElementById('perf-fps');
    this.drawCallsElement = document.getElementById('perf-drawcalls');
    this.trianglesElement = document.getElementById('perf-triangles');
    this.frameTimeElement = document.getElementById('perf-frametime');
  }

  public setRenderer(renderer: THREE.WebGLRenderer): void {
    this.renderer = renderer;
  }

  public recordLoadTime(ms: number): void {
    this.manualLoadTimeMs = Math.max(0, ms);
    this.isAppReady = true;
  }

  public setRenderStats(drawCalls: number, triangles: number): void {
    this.manualDrawCalls = Math.max(0, drawCalls);
    this.manualTriangles = Math.max(0, triangles);
  }

  public recordFrame(nowTimestamp: number): void {
    this.totalFrameCount++;
    if (this.lastFrameTimestamp > 0) {
      const delta = nowTimestamp - this.lastFrameTimestamp;
      if (delta > 0) {
        this.currentFrameTimeMs = delta;
        this.frameDeltas.push(delta);
        if (this.frameDeltas.length > this.windowSize) {
          this.frameDeltas.shift();
        }
        if (delta > 33.333) {
          this.hitchCount++;
        }
      }
    }
    this.lastFrameTimestamp = nowTimestamp;
  }

  public beginFrame(): void {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    this.recordFrame(now);
  }

  public endFrame(): void {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

    if (!this.isAppReady) {
      this.markFirstFrame();
    }

    if (now - this.lastDomUpdateTime >= this.domUpdateIntervalMs) {
      this.lastDomUpdateTime = now;
      this.updateDom();
    }
  }

  public markFirstFrame(): void {
    if (this.isAppReady && this.firstFrameTime > 0) return;
    this.firstFrameTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    this.isAppReady = true;

    if (this.eventBus) {
      this.eventBus.emit('app:ready', { loadTimeMs: this.getLoadTimeMs() });
    }
  }

  public getFPS(): number {
    if (this.frameDeltas.length === 0) return 60.0;
    const sum = this.frameDeltas.reduce((acc, val) => acc + val, 0);
    if (sum <= 0) return 60.0;
    return Math.round(((this.frameDeltas.length * 1000) / sum) * 10) / 10;
  }

  public get5thPercentileFPS(): number {
    if (this.frameDeltas.length === 0) return 60.0;
    const fpsList = this.frameDeltas
      .map(d => (d > 0 ? 1000 / d : 60.0))
      .sort((a, b) => a - b);
    const p5Index = Math.floor(fpsList.length * 0.05);
    return fpsList[p5Index];
  }

  public getMinFPS(): number {
    if (this.frameDeltas.length === 0) return 60.0;
    const maxDelta = Math.max(...this.frameDeltas);
    return maxDelta > 0 ? 1000 / maxDelta : 60.0;
  }

  public getHitchCount(): number {
    return this.hitchCount;
  }

  public getTotalFrameCount(): number {
    return this.totalFrameCount;
  }

  public getDrawCalls(): number {
    if (this.renderer) {
      return this.renderer.info.render.calls;
    }
    return this.manualDrawCalls;
  }

  public getTriangles(): number {
    if (this.renderer) {
      return this.renderer.info.render.triangles;
    }
    return this.manualTriangles;
  }

  public getLoadTimeMs(): number {
    if (this.manualLoadTimeMs > 0) {
      return this.manualLoadTimeMs;
    }
    if (!this.isAppReady || this.firstFrameTime === 0) {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      return Math.round(now - this.startTime);
    }
    return Math.round(this.firstFrameTime - this.startTime);
  }

  public isReady(): boolean {
    return this.isAppReady;
  }

  public reset(): void {
    this.frameDeltas = [];
    this.lastFrameTimestamp = 0;
    this.hitchCount = 0;
    this.totalFrameCount = 0;
  }

  public getMetrics(): CampusPerfMetrics {
    return {
      fps: this.getFPS(),
      frameTimeMs: Math.round(this.currentFrameTimeMs * 10) / 10,
      drawCalls: this.getDrawCalls(),
      triangles: this.getTriangles(),
      loadTimeMs: this.getLoadTimeMs(),
      isReady: this.isReady(),
      geometries: this.renderer?.info.memory.geometries,
      textures: this.renderer?.info.memory.textures,
      hitchCount: this.getHitchCount(),
      minFps: this.getMinFPS()
    };
  }

  private updateDom(): void {
    const fps = this.getFPS();
    const calls = this.getDrawCalls();
    const triangles = this.getTriangles();
    const frameTime = Math.round(this.currentFrameTimeMs * 10) / 10;

    if (this.fpsElement) this.fpsElement.textContent = fps > 0 ? fps.toFixed(0) : '--';
    if (this.drawCallsElement) this.drawCallsElement.textContent = calls.toString();
    if (this.trianglesElement) this.trianglesElement.textContent = triangles.toLocaleString();
    if (this.frameTimeElement) this.frameTimeElement.textContent = `${frameTime} ms`;

    if (this.eventBus) {
      this.eventBus.emit('perf:updated', this.getMetrics());
    }
  }

  public registerGlobalHook(): void {
    if (typeof window !== 'undefined') {
      window.__CAMPUS_PERF__ = {
        getFPS: () => this.getFPS(),
        getDrawCalls: () => this.getDrawCalls(),
        getTriangles: () => this.getTriangles(),
        getLoadTimeMs: () => this.getLoadTimeMs(),
        isReady: () => this.isReady(),
        getMetrics: () => this.getMetrics()
      };
    }
  }
}
