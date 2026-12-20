import * as THREE from 'three';
import { EventBus } from '../core/EventBus';
import type { ZoneBounds, ZoneDefinition } from '../types';

export const CAMPUS_ZONES: ZoneDefinition[] = [
  {
    id: 'zone_cs',
    name: 'Computer Science & Engineering Hall',
    building: 'Turing Hall',
    badgeColor: '#0284c7',
    bounds: { minX: -20, maxX: 20, minY: 0, maxY: 24, minZ: -66, maxZ: -26 },
    spawnPosition: { x: 0, y: 1.8, z: -46 },
    spawnRotation: { pitch: 0, yaw: 0 },
    description: 'Robotics, Distributed Systems, and AI Laboratories.'
  },
  {
    id: 'zone_arts',
    name: 'Arts & Humanities Pavilion',
    building: 'Classical Arts Pavilion',
    badgeColor: '#d97706',
    bounds: { minX: 26, maxX: 66, minY: 0, maxY: 20, minZ: -20, maxZ: 20 },
    spawnPosition: { x: 46, y: 1.8, z: 0 },
    spawnRotation: { pitch: 0, yaw: -Math.PI / 2 },
    description: 'Galleries, Music Hall, and Digital Humanities Studios.'
  },
  {
    id: 'zone_science',
    name: 'Science & Innovation Lab',
    building: 'Franklin Bio-Tech Center',
    badgeColor: '#16a34a',
    bounds: { minX: -66, maxX: -26, minY: 0, maxY: 22, minZ: -20, maxZ: 20 },
    spawnPosition: { x: -46, y: 1.8, z: 0 },
    spawnRotation: { pitch: 0, yaw: Math.PI / 2 },
    description: 'Genomics Research, Clean Rooms, and Wet Laboratories.'
  },
  {
    id: 'zone_admin',
    name: 'Administration Center & Clocktower',
    building: 'Founders Administration Hall',
    badgeColor: '#9333ea',
    bounds: { minX: -20, maxX: 20, minY: 0, maxY: 35, minZ: 26, maxZ: 66 },
    spawnPosition: { x: 0, y: 1.8, z: 46 },
    spawnRotation: { pitch: 0, yaw: Math.PI },
    description: 'Admissions, Chancellor Office, and Historic Clocktower.'
  },
  {
    id: 'zone_plaza',
    name: 'Centennial Plaza',
    building: 'Campus Central Quad',
    badgeColor: '#2563eb',
    bounds: { minX: -18, maxX: 18, minY: 0, maxY: 10, minZ: -18, maxZ: 18 },
    spawnPosition: { x: 0, y: 1.8, z: 15 },
    spawnRotation: { pitch: 0, yaw: 0 },
    description: 'Fountain, radiating stone promenades, and park lawns.'
  }
];

export const FALLBACK_ZONE: ZoneDefinition = {
  id: 'zone_grounds',
  name: 'Campus Grounds',
  building: 'Exterior Grounds',
  badgeColor: '#475569',
  bounds: { minX: -80, maxX: 80, minY: 0, maxY: 60, minZ: -80, maxZ: 80 },
  spawnPosition: { x: 0, y: 1.8, z: 15 },
  spawnRotation: { pitch: 0, yaw: 0 },
  description: 'Outer perimeter pathways and wooded quadrangles.'
};

export class ZoneManager {
  private eventBus: EventBus;
  private currentZone: ZoneDefinition = FALLBACK_ZONE;
  private previousZoneId: string | null = null;
  private hysteresisEpsilon: number = 0.3;

  constructor(eventBus: EventBus, hysteresisEpsilon: number = 0.3) {
    this.eventBus = eventBus;
    this.hysteresisEpsilon = Math.max(0, hysteresisEpsilon);
  }

  public getHysteresisEpsilon(): number {
    return this.hysteresisEpsilon;
  }

  public setHysteresisEpsilon(epsilon: number): void {
    this.hysteresisEpsilon = Math.max(0, epsilon);
  }

  /**
   * Evaluates camera position against spatial AABBs and fires event if changed
   * @param position Current camera position in world space
   */
  public update(position: THREE.Vector3 | { x: number; y: number; z: number }): ZoneDefinition {
    const { x, y, z } = position;

    // 1. Hysteresis Retention Check:
    // If inside a designated zone (not fallback grounds), retain current zone if within dilated bounds (bounds + epsilon)
    if (this.currentZone.id !== FALLBACK_ZONE.id) {
      if (this.isPointInside(x, y, z, this.currentZone.bounds, this.hysteresisEpsilon)) {
        return this.currentZone;
      }
    }

    const detectedZone = this.detectZone(x, y, z);

    if (detectedZone.id !== this.currentZone.id) {
      this.previousZoneId = this.currentZone.id;
      this.currentZone = detectedZone;

      this.eventBus.emit('zone:changed', {
        zoneId: detectedZone.id,
        zoneName: detectedZone.name,
        building: detectedZone.building,
        badgeColor: detectedZone.badgeColor,
        previousZoneId: this.previousZoneId
      });
    }

    return this.currentZone;
  }

  /**
   * Pure spatial query without state mutation
   */
  public detectZone(x: number, y: number, z: number): ZoneDefinition {
    // 1. Check building interiors first (highest priority)
    for (let i = 0; i < 4; i++) {
      const zone = CAMPUS_ZONES[i];
      if (this.isPointInside(x, y, z, zone.bounds)) {
        return zone;
      }
    }

    // 2. Check Centennial Plaza
    const plaza = CAMPUS_ZONES[4];
    if (this.isPointInside(x, y, z, plaza.bounds)) {
      return plaza;
    }

    // 3. Fallback to outer grounds
    return FALLBACK_ZONE;
  }

  public isPointInside(x: number, y: number, z: number, b: ZoneBounds, margin: number = 0): boolean {
    const minY = b.minY !== undefined ? b.minY - margin : -Infinity;
    const maxY = b.maxY !== undefined ? b.maxY + margin : Infinity;
    return (
      x >= b.minX - margin && x <= b.maxX + margin &&
      y >= minY && y <= maxY &&
      z >= b.minZ - margin && z <= b.maxZ + margin
    );
  }

  public resetHysteresis(): void {
    this.currentZone = FALLBACK_ZONE;
    this.previousZoneId = null;
  }

  public getCurrentZone(): ZoneDefinition {
    return this.currentZone;
  }

  public getCurrentZoneName(): string {
    return this.currentZone.name;
  }

  public getCurrentZoneId(): string {
    return this.currentZone.id;
  }

  public getZoneById(id: string): ZoneDefinition | undefined {
    if (id === FALLBACK_ZONE.id || id === 'grounds') return FALLBACK_ZONE;
    const cleanId = id.startsWith('zone_') ? id : `zone_${id}`;
    const exact = CAMPUS_ZONES.find(
      z => z.id === cleanId ||
           z.id === id ||
           z.id.replace('zone_', '') === id
    );
    if (exact) return exact;
    return CAMPUS_ZONES.find(z => z.name.toLowerCase().includes(id.toLowerCase()));
  }

  public getAllZones(): ZoneDefinition[] {
    return [...CAMPUS_ZONES, FALLBACK_ZONE];
  }

  public teleportToZone(zoneId: string, controls?: { teleportTo: (x: number, y: number, z: number, yaw?: number, pitch?: number) => void }): boolean {
    const zone = this.getZoneById(zoneId);
    if (!zone || !zone.spawnPosition) return false;

    if (controls) {
      controls.teleportTo(
        zone.spawnPosition.x,
        zone.spawnPosition.y,
        zone.spawnPosition.z,
        zone.spawnRotation?.yaw ?? 0,
        zone.spawnRotation?.pitch ?? 0
      );
    }
    return true;
  }
}
