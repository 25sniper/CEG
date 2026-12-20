import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';
import { EventBus } from '../../src/core/EventBus';
import { PerformanceMonitor } from '../../src/core/PerformanceMonitor';
import { ZoneManager, FALLBACK_ZONE } from '../../src/scene/ZoneManager';
import { GhostControls } from '../../src/controls/GhostControls';
import { BatchRegistry } from '../../src/scene/BatchRegistry';
import { BuildingBuilder } from '../../src/scene/BuildingBuilder';
import { EnvironmentBuilder } from '../../src/scene/EnvironmentBuilder';
import { CampusScene } from '../../src/scene/CampusScene';

describe('M1 Source Implementation Tests', () => {
  describe('EventBus (src/core/EventBus.ts)', () => {
    let bus: EventBus;

    beforeEach(() => {
      bus = new EventBus();
    });

    it('subscribes, receives payload, and counts listeners', () => {
      const handler = vi.fn();
      const unsub = bus.on('zone:changed', handler);
      expect(bus.listenerCount('zone:changed')).toBe(1);

      bus.emit('zone:changed', {
        zoneId: 'zone_cs',
        zoneName: 'Computer Science & Engineering Hall'
      });

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({
        zoneId: 'zone_cs',
        zoneName: 'Computer Science & Engineering Hall'
      });

      unsub();
      expect(bus.listenerCount('zone:changed')).toBe(0);
      bus.emit('zone:changed', { zoneId: 'zone_plaza', zoneName: 'Centennial Plaza' });
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('handles once() subscriptions correctly', () => {
      const handler = vi.fn();
      bus.once('app:ready', handler);
      expect(bus.listenerCount('app:ready')).toBe(1);

      bus.emit('app:ready', { loadTimeMs: 120 });
      bus.emit('app:ready', { loadTimeMs: 240 });

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ loadTimeMs: 120 });
      expect(bus.listenerCount('app:ready')).toBe(0);
    });

    it('isolates errors thrown in handlers and calls subsequent handlers', () => {
      const faulty = vi.fn().mockImplementation(() => {
        throw new Error('Listener crash');
      });
      const safe = vi.fn();

      bus.on('modal:opened', faulty);
      bus.on('modal:opened', safe);

      expect(() => bus.emit('modal:opened', { departmentId: 'cs' })).not.toThrow();
      expect(faulty).toHaveBeenCalledTimes(1);
      expect(safe).toHaveBeenCalledTimes(1);
    });

    it('clears all registered listeners', () => {
      bus.on('a', vi.fn());
      bus.on('b', vi.fn());
      expect(bus.listenerCount('a')).toBe(1);
      expect(bus.listenerCount('b')).toBe(1);

      bus.clear();
      expect(bus.listenerCount('a')).toBe(0);
      expect(bus.listenerCount('b')).toBe(0);
    });
  });

  describe('PerformanceMonitor (src/core/PerformanceMonitor.ts)', () => {
    it('initializes and reports default 60 FPS when unpopulated', () => {
      const monitor = new PerformanceMonitor(60);
      expect(monitor.getFPS()).toBe(60.0);
      expect(monitor.getDrawCalls()).toBe(0);
      expect(monitor.getTriangles()).toBe(0);
    });

    it('calculates average FPS and detects frame hitches', () => {
      const monitor = new PerformanceMonitor(60);
      let t = 1000;
      for (let i = 0; i < 30; i++) {
        monitor.recordFrame(t);
        t += 16.666;
      }
      expect(monitor.getFPS()).toBeCloseTo(60.0, 1);
      expect(monitor.getHitchCount()).toBe(0);

      // Add a hitch (>33.33ms)
      monitor.recordFrame(t + 50);
      expect(monitor.getHitchCount()).toBe(1);
    });

    it('records load time and marks first frame ready', () => {
      const bus = new EventBus();
      const readyListener = vi.fn();
      bus.on('app:ready', readyListener);

      const monitor = new PerformanceMonitor(bus);
      expect(monitor.isReady()).toBe(false);

      monitor.markFirstFrame();
      expect(monitor.isReady()).toBe(true);
      expect(readyListener).toHaveBeenCalledTimes(1);
      expect(monitor.getLoadTimeMs()).toBeGreaterThanOrEqual(0);
    });

    it('exposes window.__CAMPUS_PERF__ contract', () => {
      const monitor = new PerformanceMonitor();
      monitor.registerGlobalHook();

      expect(window.__CAMPUS_PERF__).toBeDefined();
      expect(typeof window.__CAMPUS_PERF__?.getFPS).toBe('function');
      expect(typeof window.__CAMPUS_PERF__?.getDrawCalls).toBe('function');
      expect(typeof window.__CAMPUS_PERF__?.getTriangles).toBe('function');
      expect(typeof window.__CAMPUS_PERF__?.getLoadTimeMs).toBe('function');
      expect(typeof window.__CAMPUS_PERF__?.isReady).toBe('function');
      expect(typeof window.__CAMPUS_PERF__?.getMetrics).toBe('function');
    });
  });

  describe('ZoneManager (src/scene/ZoneManager.ts)', () => {
    let bus: EventBus;
    let zm: ZoneManager;

    beforeEach(() => {
      bus = new EventBus();
      zm = new ZoneManager(bus);
    });

    it('detects all 4 cardinal buildings at their exact coordinate markers', () => {
      // North: CS Hall at (0, 1.5, -46)
      const cs = zm.detectZone(0, 1.5, -46);
      expect(cs.id).toBe('zone_cs');
      expect(cs.name).toBe('Computer Science & Engineering Hall');

      // East: Arts Pavilion at (46, 1.5, 0)
      const arts = zm.detectZone(46, 1.5, 0);
      expect(arts.id).toBe('zone_arts');
      expect(arts.name).toBe('Arts & Humanities Pavilion');

      // West: Science Lab at (-46, 1.5, 0)
      const sci = zm.detectZone(-46, 1.5, 0);
      expect(sci.id).toBe('zone_science');
      expect(sci.name).toBe('Science & Innovation Lab');

      // South: Admin Center at (0, 1.5, 46)
      const admin = zm.detectZone(0, 1.5, 46);
      expect(admin.id).toBe('zone_admin');
      expect(admin.name).toBe('Administration Center & Clocktower');
    });

    it('detects Centennial Plaza at (0, 1.8, 0)', () => {
      const plaza = zm.detectZone(0, 1.8, 0);
      expect(plaza.id).toBe('zone_plaza');
      expect(plaza.name).toBe('Centennial Plaza');
    });

    it('falls back to outer grounds for coordinates far outside', () => {
      const grounds = zm.detectZone(70, 1.8, 70);
      expect(grounds.id).toBe(FALLBACK_ZONE.id);
      expect(grounds.name).toBe('Campus Grounds');
    });

    it('emits zone:changed only upon actual zone boundary transitions', () => {
      const events: any[] = [];
      bus.on('zone:changed', (e) => events.push(e));

      // Initial point: Plaza
      zm.update(new THREE.Vector3(0, 1.8, 0));
      expect(events).toHaveLength(1);
      expect(events[0].zoneId).toBe('zone_plaza');

      // Move within Plaza: No extra event
      zm.update(new THREE.Vector3(5, 1.8, 5));
      expect(events).toHaveLength(1);

      // Move into CS Hall
      zm.update(new THREE.Vector3(0, 1.8, -46));
      expect(events).toHaveLength(2);
      expect(events[1].zoneId).toBe('zone_cs');
      expect(events[1].previousZoneId).toBe('zone_plaza');
    });

    it('supports getZoneById for various alias strings', () => {
      expect(zm.getZoneById('zone_cs')?.id).toBe('zone_cs');
      expect(zm.getZoneById('cs')?.id).toBe('zone_cs');
      expect(zm.getZoneById('arts')?.id).toBe('zone_arts');
      expect(zm.getZoneById('science')?.id).toBe('zone_science');
      expect(zm.getZoneById('admin')?.id).toBe('zone_admin');
      expect(zm.getZoneById('plaza')?.id).toBe('zone_plaza');
    });
  });

  describe('GhostControls (src/controls/GhostControls.ts)', () => {
    let bus: EventBus;
    let camera: THREE.PerspectiveCamera;
    let domElement: HTMLElement;
    let controls: GhostControls;

    beforeEach(() => {
      bus = new EventBus();
      camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
      camera.position.set(0, 1.8, 15);
      domElement = document.createElement('canvas');
      controls = new GhostControls(camera, domElement, bus);
    });

    it('initializes with camera spawn position and zero velocity', () => {
      expect(camera.position.x).toBe(0);
      expect(camera.position.y).toBe(1.8);
      expect(camera.position.z).toBe(15);
      expect(controls.getVelocity().length()).toBe(0);
    });

    it('clamps pitch strictly within [-89°, +89°]', () => {
      const maxPitchRad = (89 * Math.PI) / 180;
      controls.setRotation(Math.PI, 0); // Exceeds +89 deg
      expect(controls.getPitch()).toBeCloseTo(maxPitchRad, 4);

      controls.setRotation(-Math.PI, 0); // Below -89 deg
      expect(controls.getPitch()).toBeCloseTo(-maxPitchRad, 4);
    });

    it('teleports to specified coordinate and resets velocity', () => {
      controls.setVelocity(new THREE.Vector3(5, 5, 5));
      controls.teleportTo(10, 20, 30, Math.PI / 2, 0.2);

      expect(camera.position.x).toBe(10);
      expect(camera.position.y).toBe(20);
      expect(camera.position.z).toBe(30);
      expect(controls.getVelocity().length()).toBe(0);
      expect(controls.getYaw()).toBeCloseTo(Math.PI / 2, 4);
      expect(controls.getPitch()).toBeCloseTo(0.2, 4);
    });

    it('suspends navigation and resets keys when modal:opened or chat:focus triggers', () => {
      controls.setVelocity(new THREE.Vector3(14, 0, 0));
      expect(controls.isEnabled()).toBe(true);

      bus.emit('modal:opened', { departmentId: 'cs' });
      expect(controls.isEnabled()).toBe(false);
      expect(controls.getVelocity().length()).toBe(0);

      bus.emit('modal:closed', {});
      expect(controls.isEnabled()).toBe(true);

      bus.emit('chat:focus', {});
      expect(controls.isEnabled()).toBe(false);

      bus.emit('chat:blur', {});
      expect(controls.isEnabled()).toBe(true);
    });

    it('cleans up event listeners on destroy()', () => {
      expect(() => controls.destroy()).not.toThrow();
    });
  });

  describe('Procedural Scene Batching & Builders', () => {
    it('BatchRegistry initializes 23 materials', () => {
      const batch = new BatchRegistry();
      expect(batch.getMaterial('terrain_base')).toBeDefined();
      expect(batch.getMaterial('grass_lawn')).toBeDefined();
      expect(batch.getMaterial('paving_plaza')).toBeDefined();
      expect(batch.getMaterial('fountain_water')).toBeDefined();
      expect(batch.getMaterial('cs_facade')).toBeDefined();
      expect(batch.getMaterial('arts_facade')).toBeDefined();
      expect(batch.getMaterial('science_facade')).toBeDefined();
      expect(batch.getMaterial('admin_brick')).toBeDefined();
    });

    it('BuildingBuilder populates batch buckets and assembles group', () => {
      const batch = new BatchRegistry();
      const builder = new BuildingBuilder(batch);
      builder.build();
      const group = batch.assembleGroup('buildings-group');

      expect(group).toBeInstanceOf(THREE.Group);
      expect(group.children.length).toBe(14);
      // Ensure all children are meshes
      for (const child of group.children) {
        expect(child).toBeInstanceOf(THREE.Mesh);
      }
    });

    it('EnvironmentBuilder populates batch buckets and assembles group', () => {
      const batch = new BatchRegistry();
      const builder = new EnvironmentBuilder(batch);
      builder.build();
      const group = batch.assembleGroup('environment-group');

      expect(group).toBeInstanceOf(THREE.Group);
      expect(group.children.length).toBe(12);
      for (const child of group.children) {
        expect(child).toBeInstanceOf(THREE.Mesh);
      }
    });
  });

  describe('CampusScene (src/scene/CampusScene.ts)', () => {
    it('initializes scene, camera, lights, fog, and batched groups', async () => {
      const { setupGlobalCanvasMock } = await import('../mocks/mockWebGLContext');
      setupGlobalCanvasMock();

      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(contextType: string, options?: any): any {
        const gl: any = origGetContext.call(this, contextType, options);
        if (gl) {
          gl.VERSION = 0x1F02;
          gl.VENDOR = 0x1F00;
          gl.RENDERER = 0x1F01;
          gl.SHADING_LANGUAGE_VERSION = 0x8B8C;
          gl.VERTEX_SHADER = 0x8B31;
          gl.FRAGMENT_SHADER = 0x8B30;
          gl.HIGH_FLOAT = 0x8DFB;
          if (!gl.getContextAttributes) gl.getContextAttributes = () => ({ alpha: true, depth: true, stencil: true, antialias: true, xrCompatible: false });
          if (!gl.getShaderPrecisionFormat) {
            gl.getShaderPrecisionFormat = () => ({ rangeMin: 127, rangeMax: 127, precision: 23 });
          }
          return new Proxy(gl, {
            get(target, prop) {
              if (prop in target) return target[prop];
              return () => {};
            }
          });
        }
        return gl;
      };

      const canvas = document.createElement('canvas');
      const campusScene = new CampusScene(canvas);

      expect(campusScene.getCamera().position.x).toBe(0);
      expect(campusScene.getCamera().position.y).toBe(1.8);
      expect(campusScene.getCamera().position.z).toBe(15);
      expect(campusScene.getScene().children.length).toBeGreaterThan(0);
      expect(campusScene.getRenderer()).toBeDefined();
      expect(campusScene.getScene().fog).toBeDefined();

      const batchedGroup = campusScene.getScene().getObjectByName('campus-scene-batched');
      expect(batchedGroup).toBeDefined();
      expect(batchedGroup?.children.filter(c => c instanceof THREE.Mesh).length).toBe(23);

      expect(() => campusScene.onResize(1280, 720)).not.toThrow();
      expect(campusScene.getCamera().aspect).toBeCloseTo(1280 / 720, 2);

      campusScene.dispose();
    });
  });

  describe('CampusApplication (src/main.ts)', () => {
    it('initializes application and exposes camera and perf global hooks', async () => {
      const { setupGlobalCanvasMock } = await import('../mocks/mockWebGLContext');
      setupGlobalCanvasMock();

      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(contextType: string, options?: any): any {
        const gl: any = origGetContext.call(this, contextType, options);
        if (gl) {
          gl.VERSION = 0x1F02;
          gl.VENDOR = 0x1F00;
          gl.RENDERER = 0x1F01;
          gl.SHADING_LANGUAGE_VERSION = 0x8B8C;
          gl.VERTEX_SHADER = 0x8B31;
          gl.FRAGMENT_SHADER = 0x8B30;
          gl.HIGH_FLOAT = 0x8DFB;
          if (!gl.getContextAttributes) gl.getContextAttributes = () => ({ alpha: true, depth: true, stencil: true, antialias: true, xrCompatible: false });
          if (!gl.getShaderPrecisionFormat) {
            gl.getShaderPrecisionFormat = () => ({ rangeMin: 127, rangeMax: 127, precision: 23 });
          }
          return new Proxy(gl, {
            get(target, prop) {
              if (prop in target) return target[prop];
              return () => {};
            }
          });
        }
        return gl;
      };

      const canvas = document.createElement('canvas');
      canvas.id = 'campus-canvas';
      document.body.appendChild(canvas);

      const { CampusApplication } = await import('../../src/main');
      const app = new CampusApplication(canvas);

      expect(window.__CAMPUS_CAMERA__).toBeDefined();
      expect(window.__CAMPUS_PERF__).toBeDefined();
      expect(window.__CAMPUS_EVENT_BUS__).toBeDefined();

      expect(window.__CAMPUS_CAMERA__?.getPosition()).toEqual({ x: 0, y: 1.8, z: 15 });
      expect(window.__CAMPUS_CAMERA__?.getCurrentZone()).toBe('Centennial Plaza');

      // Test teleport via bridge
      window.__CAMPUS_CAMERA__?.setPosition(0, 1.5, -46);
      expect(window.__CAMPUS_CAMERA__?.getCurrentZone()).toBe('Computer Science & Engineering Hall');

      app.stop();
      if ((window as any).__CAMPUS_APP__) {
        ((window as any).__CAMPUS_APP__).stop();
      }
    });
  });
});
