import { describe, it, expect } from 'vitest';

/**
 * Performance Monitor & Telemetry Unit Tests
 * Covers F12 (Performance Telemetry & Diagnostics) & AC 2 (FPS Measurement)
 * Authoritative source: ORIGINAL_REQUEST.md:26-27 & PROJECT.md § 3. Telemetry & Test Automation Contract
 */

export class PerformanceMonitor {
  private frameDeltas: number[] = [];
  private windowSize: number;
  private lastFrameTimestamp = 0;
  private totalFrameCount = 0;
  private hitchCount = 0; // Frames taking > 33.33ms (FPS < 30)
  private loadTimeMs = 0;
  private drawCalls = 0;
  private triangles = 0;

  constructor(windowSize = 60) {
    this.windowSize = windowSize;
  }

  recordLoadTime(ms: number): void {
    this.loadTimeMs = Math.max(0, ms);
  }

  getLoadTimeMs(): number {
    return this.loadTimeMs;
  }

  setRenderStats(drawCalls: number, triangles: number): void {
    this.drawCalls = Math.max(0, drawCalls);
    this.triangles = Math.max(0, triangles);
  }

  getDrawCalls(): number {
    return this.drawCalls;
  }

  getTriangles(): number {
    return this.triangles;
  }

  recordFrame(nowTimestamp: number): void {
    this.totalFrameCount++;
    if (this.lastFrameTimestamp > 0) {
      const delta = nowTimestamp - this.lastFrameTimestamp;
      if (delta > 0) {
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

  getFPS(): number {
    if (this.frameDeltas.length === 0) return 60.0;
    const sumDelta = this.frameDeltas.reduce((a, b) => a + b, 0);
    if (sumDelta <= 0) return 60.0;
    return (this.frameDeltas.length * 1000) / sumDelta;
  }

  get5thPercentileFPS(): number {
    if (this.frameDeltas.length === 0) return 60.0;
    // Calculate instantaneous FPS for each frame and sort ascending
    const fpsList = this.frameDeltas.map(d => (d > 0 ? 1000 / d : 60.0)).sort((a, b) => a - b);
    const p5Index = Math.floor(fpsList.length * 0.05);
    return fpsList[p5Index];
  }

  getMinFPS(): number {
    if (this.frameDeltas.length === 0) return 60.0;
    const maxDelta = Math.max(...this.frameDeltas);
    return maxDelta > 0 ? 1000 / maxDelta : 60.0;
  }

  getHitchCount(): number {
    return this.hitchCount;
  }

  getTotalFrameCount(): number {
    return this.totalFrameCount;
  }

  reset(): void {
    this.frameDeltas = [];
    this.lastFrameTimestamp = 0;
    this.hitchCount = 0;
    this.totalFrameCount = 0;
  }
}

describe('PerformanceMonitor & Telemetry Contract', () => {
  // Tier 1: Feature Coverage (F12)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F12.1: Default rolling average FPS starts at 60.0 when unpopulated', () => {
      const monitor = new PerformanceMonitor(60);
      expect(monitor.getFPS()).toBe(60.0);
    });

    it('T1.F12.2: Computes correct rolling FPS for steady 60 FPS frames (16.66ms)', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      for (let i = 0; i < 60; i++) {
        monitor.recordFrame(t);
        t += 16.6667;
      }
      expect(monitor.getFPS()).toBeCloseTo(60.0, 1);
    });

    it('T1.F12.3: Computes correct rolling FPS for steady 30 FPS frames (33.33ms)', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      for (let i = 0; i < 60; i++) {
        monitor.recordFrame(t);
        t += 33.3333;
      }
      expect(monitor.getFPS()).toBeCloseTo(30.0, 1);
    });

    it('T1.F12.4: Records and exposes draw calls and triangles', () => {
      const monitor = new PerformanceMonitor();
      monitor.setRenderStats(23, 31260);

      expect(monitor.getDrawCalls()).toBe(23);
      expect(monitor.getTriangles()).toBe(31260);
    });

    it('T1.F12.5: Records page load time in milliseconds', () => {
      const monitor = new PerformanceMonitor();
      monitor.recordLoadTime(1450); // 1.45s load
      expect(monitor.getLoadTimeMs()).toBe(1450);
    });
  });

  // Tier 2: Boundary & Corner Cases (F12)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F12.b1: Zero elapsed delta (simultaneous frame timestamps) handles division safely', () => {
      const monitor = new PerformanceMonitor();
      monitor.recordFrame(100);
      monitor.recordFrame(100); // delta = 0
      monitor.recordFrame(100);
      expect(monitor.getFPS()).toBe(60.0);
    });

    it('T2.F12.b2: Sliding window retains only latest 60 frames without unbounded growth', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 0;
      for (let i = 0; i < 500; i++) {
        monitor.recordFrame(t);
        t += 16.67;
      }
      expect(monitor.getTotalFrameCount()).toBe(500);
      expect(monitor.getFPS()).toBeCloseTo(60.0, 1);
    });

    it('T2.F12.b3: Detects hitches when individual frames exceed 33.33ms (< 30 FPS)', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      // 20 normal frames at 16ms
      for (let i = 0; i < 20; i++) {
        monitor.recordFrame(t);
        t += 16.67;
      }
      expect(monitor.getHitchCount()).toBe(0);

      // 2 hitch frames taking 50ms and 80ms
      monitor.recordFrame(t);
      t += 50.0;
      monitor.recordFrame(t);
      t += 80.0;

      expect(monitor.getHitchCount()).toBe(2);
      expect(monitor.getMinFPS()).toBeCloseTo(1000 / 80.0, 1); // 12.5 FPS
    });

    it('T2.F12.b4: Calculates 5th percentile FPS under uneven frame distributions', () => {
      const monitor = new PerformanceMonitor(100);
      let t = 0;
      // 95 frames at 16.6ms (60 FPS)
      for (let i = 0; i < 95; i++) {
        monitor.recordFrame(t);
        t += 16.67;
      }
      // 5 frames at 30ms (33.3 FPS)
      for (let i = 0; i < 5; i++) {
        monitor.recordFrame(t);
        t += 30.0;
      }

      const p5 = monitor.get5thPercentileFPS();
      expect(p5).toBeCloseTo(33.3, 1);
    });

    it('T2.F12.b5: Negative delta or out-of-order timestamps are ignored', () => {
      const monitor = new PerformanceMonitor();
      monitor.recordFrame(500);
      monitor.recordFrame(400); // Backwards in time
      expect(monitor.getFPS()).toBe(60.0);
    });

    it('T2.F12.b6: Negative draw calls or triangles clamp to zero', () => {
      const monitor = new PerformanceMonitor();
      monitor.setRenderStats(-5, -100);
      expect(monitor.getDrawCalls()).toBe(0);
      expect(monitor.getTriangles()).toBe(0);
    });
  });
});
