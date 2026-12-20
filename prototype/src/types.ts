import type { EventBus } from './core/EventBus';

// ==========================================================================
// 1. Spatial Zoning Types (Feature F5)
// ==========================================================================
export interface ZoneBounds {
  minX: number;
  maxX: number;
  minY?: number;
  maxY?: number;
  minZ: number;
  maxZ: number;
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw?: number;
  pitch?: number;
}

export interface ZoneDefinition {
  id: string;
  name: string;
  building: string;
  badgeColor?: string;
  bounds: ZoneBounds;
  spawnPosition?: { x: number; y: number; z: number };
  spawnRotation?: { pitch: number; yaw: number };
  spawnPoint?: SpawnPoint;
  description?: string;
}

export interface ZoneEventPayload {
  zoneId: string;
  zoneName: string;
  building?: string;
  badgeColor?: string;
  previousZoneId?: string | null;
}

// ==========================================================================
// 2. Performance Telemetry Types (Feature F12 & window.__CAMPUS_PERF__)
// ==========================================================================
export interface CampusPerfMetrics {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  loadTimeMs: number;
  isReady: boolean;
  geometries?: number;
  textures?: number;
  hitchCount?: number;
  minFps?: number;
}

export interface CampusPerfTracker {
  getFPS(): number;
  getDrawCalls(): number;
  getTriangles(): number;
  getLoadTimeMs(): number;
  isReady(): boolean;
  getMetrics(): CampusPerfMetrics;
}

// ==========================================================================
// 3. Camera Bridge & Test Automation Types (window.__CAMPUS_CAMERA__)
// ==========================================================================
export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

export interface CampusCameraBridge {
  getPosition(): Vector3Like;
  setPosition(x: number, y: number, z: number): void;
  getVelocity?(): Vector3Like;
  setVelocity?(x: number, y: number, z: number): void;
  getRotation(): Vector3Like | { pitch: number; yaw: number; roll: number };
  setRotation?(pitch: number, yaw: number): void;
  teleportTo(x: number, y: number, z: number, yaw?: number, pitch?: number): void;
  teleportToZone?(zoneId: string): boolean;
  resetToSpawn?(): void;
  getCurrentZone(): string;
  getCurrentZoneId?(): string;
  isLocked(): boolean;
  setLock?(locked: boolean): void;
  isEnabled?(): boolean;
  setEnabled?(enabled: boolean): void;
}

// ==========================================================================
// 4. Decoupled EventBus Event Map
// ==========================================================================
export interface EventMap {
  // Spatial & Zone transitions
  'zone:changed': ZoneEventPayload;

  // Pointer lock & UI lifecycle coordination
  'pointerlock:changed': { isLocked: boolean };
  'controls:lock': { isLocked: boolean };
  'controls:teleport': { zoneId: string };
  'teleport:request': { target: string };

  // Milestone M2 contracts
  'modal:opened': { departmentId: string };
  'modal:closed': Record<string, never> | Record<string, unknown>;
  'interact:target': { targetId: string | null; targetName?: string; distance?: number };

  // Milestone M3 contracts
  'chat:focus': Record<string, never> | Record<string, unknown>;
  'chat:blur': Record<string, never> | Record<string, unknown>;

  // Performance and Application lifecycle
  'perf:updated': CampusPerfMetrics;
  'app:ready': { loadTimeMs: number };

  // Allow custom arbitrary events
  [key: string]: unknown;
}

// ==========================================================================
// 5. Global Window Augmentation for Test Automation & E2E
// ==========================================================================
declare global {
  interface Window {
    __CAMPUS_PERF__?: CampusPerfTracker;
    __CAMPUS_CAMERA__?: CampusCameraBridge;
    __CAMPUS_EVENT_BUS__?: EventBus;
    __CAMPUS_APP__?: unknown;
    __CAMPUS_DEBUG__?: Record<string, unknown>;
    __CAMPUS_TESTS__?: {
      runDiagnostics?: () => Promise<unknown>;
    };
  }
}
