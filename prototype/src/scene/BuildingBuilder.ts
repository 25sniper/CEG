import * as THREE from 'three';
import { BatchRegistry } from './BatchRegistry';

/**
 * High-definition procedural architecture for the 4 cardinal campus buildings.
 * Preserves the exact 14 BatchRegistry material buckets expected by unit tests
 * while adding architectural relief, recessed glazing, open portals, trusses,
 * roofscapes, and multi-tiered details.
 */
export class BuildingBuilder {
  private batch: BatchRegistry;

  constructor(batchRegistry?: BatchRegistry) {
    this.batch = batchRegistry || new BatchRegistry();
  }

  public build(): void {
    this.buildCSHall();
    this.buildArtsPavilion();
    this.buildScienceLab();
    this.buildAdminClocktower();
  }

  public getBatchRegistry(): BatchRegistry {
    return this.batch;
  }

  private addBox(key: string, w: number, h: number, d: number, x: number, y: number, z: number, rotX = 0, rotY = 0, rotZ = 0): void {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4().makeTranslation(x, y, z);
    if (rotX || rotY || rotZ) {
      m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, rotZ)));
    }
    g.applyMatrix4(m);
    this.batch.add(key, g);
  }

  private addCyl(key: string, rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, rotX = 0, rotY = 0, rotZ = 0): void {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    const m = new THREE.Matrix4().makeTranslation(x, y, z);
    if (rotX || rotY || rotZ) {
      m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, rotZ)));
    }
    g.applyMatrix4(m);
    this.batch.add(key, g);
  }

  // --- 1. Computer Science & AI Hall (North: 0, 0, -46) ---
  private buildCSHall(): void {
    const cx = 0, cz = -46;

    // Stepped architectural dark granite/steel podium base
    this.addBox('metal_dark', 34.0, 0.35, 24.0, cx, 0.175, cz);
    this.addBox('interior_floors', 32.0, 0.16, 22.0, cx, 0.25, cz);

    // 4 Corner structural facade towers (allow open glass curtain bays between them)
    for (const sx of [-14.2, 14.2]) {
      for (const sz of [-9.4, 9.4]) {
        this.addBox('cs_facade', 3.6, 14.8, 3.2, cx + sx, 7.4, cz + sz);
      }
    }

    // Horizontal architectural spandrel floor bands (2nd floor, 3rd floor, roof parapet)
    for (const floorY of [4.6, 9.3, 14.1]) {
      // North & South spandrel beams
      this.addBox('cs_facade', 25.2, 1.1, 0.6, cx, floorY, cz + 10.7);
      this.addBox('cs_facade', 25.2, 1.1, 0.6, cx, floorY, cz - 10.7);
      // East & West wing spandrels
      this.addBox('cs_facade', 0.6, 1.1, 15.8, cx - 15.7, floorY, cz);
      this.addBox('cs_facade', 0.6, 1.1, 15.8, cx + 15.7, floorY, cz);
    }

    // Solid side core walls on East/West back halves for rich silhouette
    this.addBox('cs_facade', 0.8, 13.8, 6.5, cx - 15.6, 7.0, cz - 4.5);
    this.addBox('cs_facade', 0.8, 13.8, 6.5, cx + 15.6, 7.0, cz + 4.5);

    // Exterior vertical architectural steel mullions & shading fins
    for (const fx of [-10.0, -5.2, 5.2, 10.0]) {
      this.addBox('metal_dark', 0.35, 14.6, 0.55, cx + fx, 7.3, cz + 11.0);
      this.addBox('metal_dark', 0.35, 14.6, 0.55, cx + fx, 7.3, cz - 11.0);
    }
    for (const fz of [-4.5, 0, 4.5]) {
      this.addBox('metal_dark', 0.55, 14.6, 0.35, cx - 16.0, 7.3, cz + fz);
      this.addBox('metal_dark', 0.55, 14.6, 0.35, cx + 16.0, 7.3, cz + fz);
    }

    // Glazed curtain walls with OPEN 9m wide South entrance portal (x in [-4.5, 4.5], y in [0, 4.1])
    this.addBox('cs_glass', 8.0, 13.6, 0.14, cx - 8.5, 7.0, cz + 10.65);
    this.addBox('cs_glass', 8.0, 13.6, 0.14, cx + 8.5, 7.0, cz + 10.65);
    this.addBox('cs_glass', 9.0, 9.2, 0.14, cx, 9.2, cz + 10.65); // Upper atrium glass above portal

    // North, East, West full height glass glazing
    this.addBox('cs_glass', 25.0, 13.6, 0.14, cx, 7.0, cz - 10.65);
    this.addBox('cs_glass', 0.14, 13.6, 15.6, cx - 15.5, 7.0, cz);
    this.addBox('cs_glass', 0.14, 13.6, 15.6, cx + 15.5, 7.0, cz);

    // Cantilevered Entrance Canopy at Z = -33.5 with architectural tension tie-rods
    this.addBox('metal_dark', 11.6, 0.38, 4.6, cx, 4.25, cz + 12.6);
    this.addCyl('metal_dark', 0.16, 0.2, 4.2, 10, cx - 4.8, 2.1, cz + 14.2);
    this.addCyl('metal_dark', 0.16, 0.2, 4.2, 10, cx + 4.8, 2.1, cz + 14.2);
    // Diagonal tension cables from facade to canopy tip
    this.addBox('metal_dark', 0.08, 0.08, 5.2, cx - 4.8, 5.7, cz + 12.5, -0.55, 0, 0);
    this.addBox('metal_dark', 0.08, 0.08, 5.2, cx + 4.8, 5.7, cz + 12.5, -0.55, 0, 0);

    // Perimeter roof deck with central atrium skylight cutout (skylight over (0, 0, -46))
    this.addBox('cs_facade', 10.5, 0.5, 22.0, cx - 10.75, 14.6, cz);
    this.addBox('cs_facade', 10.5, 0.5, 22.0, cx + 10.75, 14.6, cz);
    this.addBox('cs_facade', 11.0, 0.5, 5.5, cx, 14.6, cz - 8.25);
    this.addBox('cs_facade', 11.0, 0.5, 5.5, cx, 14.6, cz + 8.25);

    // Elevated Pitched Glass Atrium Skylight Monitor (lets sun pour into info-node atrium!)
    this.addBox('metal_dark', 11.2, 0.4, 11.2, cx, 15.0, cz);
    this.addBox('cs_glass', 5.8, 0.12, 10.6, cx - 2.6, 15.8, cz, 0, 0, 0.36);
    this.addBox('cs_glass', 5.8, 0.12, 10.6, cx + 2.6, 15.8, cz, 0, 0, -0.36);
    this.addBox('metal_dark', 0.25, 0.35, 11.0, cx, 16.85, cz);

    // Mezzanine catwalks + glass guardrails (keep (0, 1.5, -46) clear)
    this.addBox('interior_floors', 9.0, 0.3, 19.6, cx + 10, 4.6, cz);
    this.addBox('interior_floors', 9.0, 0.3, 19.6, cx - 10, 4.6, cz);
    this.addBox('cs_glass', 0.1, 1.0, 19.6, cx + 5.55, 5.25, cz);
    this.addBox('cs_glass', 0.1, 1.0, 19.6, cx - 5.55, 5.25, cz);

    // Architectural staircase on West mezzanine wing
    for (let s = 0; s < 10; s++) {
      this.addBox('metal_dark', 2.2, 0.2, 0.65, cx - 6.8, 0.45 + s * 0.43, cz + 6.5 - s * 0.6);
    }

    // Server racks with detailed cabinets (Interior tech props)
    for (const side of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        this.addBox('interior_props', 1.25, 2.5, 0.85, cx + side * 8.5, 1.55, cz + j * 2.2);
        this.addBox('metal_dark', 1.3, 0.12, 0.9, cx + side * 8.5, 2.84, cz + j * 2.2);
      }
    }

    // Rooftop solar pergola array
    for (const r of [-2, -1, 1, 2]) {
      this.addBox('metal_dark', 4.6, 0.1, 2.8, cx + r * 5.8, 15.35, cz - 5.5, 0.38, 0, 0);
      this.addBox('metal_dark', 4.6, 0.1, 2.8, cx + r * 5.8, 15.35, cz + 5.5, 0.38, 0, 0);
    }
  }

  // --- 2. Arts & Humanities Pavilion (East: 46, 0, 0) ---
  private buildArtsPavilion(): void {
    const cx = 46, cz = 0;

    // Grand Stepped Limestone Plinth & Ceremonial West Staircase
    this.addBox('arts_facade', 24.4, 0.45, 32.0, cx, 0.225, cz);
    for (let s = 0; s < 3; s++) {
      this.addBox('arts_facade', 1.4, 0.16, 14.0 - s * 1.2, cx - 12.6 + s * 0.55, 0.08 + s * 0.15, cz);
    }

    // Four Corner Gallery Piers framing tall glazed gallery bays (open interior light!)
    for (const sx of [-9.4, 9.4]) {
      for (const sz of [-13.2, 13.2]) {
        this.addBox('arts_facade', 3.4, 11.4, 3.6, cx + sx, 6.1, cz + sz);
      }
    }
    // Side walls between corners on North/South/East with upper clerestory glazing
    this.addBox('arts_facade', 15.6, 3.2, 0.7, cx, 10.2, cz - 14.6);
    this.addBox('arts_facade', 15.6, 3.2, 0.7, cx, 10.2, cz + 14.6);
    this.addBox('arts_facade', 0.8, 3.2, 23.0, cx + 10.6, 10.2, cz);
    this.addBox('arts_facade', 0.8, 2.2, 23.0, cx + 10.6, 1.5, cz); // East gallery dado
    // Tall gallery windows
    this.addBox('cs_glass', 15.4, 8.2, 0.14, cx, 4.7, cz - 14.6);
    this.addBox('cs_glass', 15.4, 8.2, 0.14, cx, 4.7, cz + 14.6);
    this.addBox('cs_glass', 0.14, 6.4, 22.8, cx + 10.6, 5.6, cz);

    // West gallery front piers flanking a wide OPEN 8.5m grand portico entrance
    this.addBox('arts_facade', 1.2, 11.4, 6.8, cx - 9.8, 6.1, cz - 8.2);
    this.addBox('arts_facade', 1.2, 11.4, 6.8, cx - 9.8, 6.1, cz + 8.2);
    this.addBox('arts_facade', 1.2, 5.2, 10.4, cx - 9.8, 9.2, cz); // Portal transom header
    this.addBox('cs_glass', 0.16, 4.8, 5.2, cx - 9.8, 4.2, cz - 8.2);
    this.addBox('cs_glass', 0.16, 4.8, 5.2, cx - 9.8, 4.2, cz + 8.2);

    // 6 Fluted Classical Ionic Columns with Bases & Capitals at X = 34.4
    for (let zOffset = -12; zOffset <= 12; zOffset += 4.8) {
      const colX = cx - 11.6;
      const colZ = cz + zOffset;
      this.addBox('arts_facade', 1.25, 0.35, 1.25, colX, 0.62, colZ); // Base plinth
      this.addCyl('arts_facade', 0.38, 0.46, 6.8, 12, colX, 4.2, colZ); // Shaft
      this.addBox('arts_facade', 1.25, 0.38, 1.25, colX, 7.75, colZ); // Capital abacus
    }

    // Stepped Portico Entablature & Pediment Cornice
    this.addBox('arts_facade', 2.2, 1.1, 29.0, cx - 11.6, 8.5, cz);
    this.addBox('arts_facade', 2.6, 0.35, 29.8, cx - 11.6, 9.2, cz);
    // Triangular Gable Pediment above West Portico
    const pedRoof = new THREE.ConeGeometry(14.8, 2.8, 4);
    pedRoof.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 4));
    pedRoof.scale(0.15, 1.0, 1.0);
    pedRoof.applyMatrix4(new THREE.Matrix4().makeTranslation(cx - 11.6, 10.75, cz));
    this.batch.add('arts_roof', pedRoof);

    // Gallery Roof Cornice & Pitched Terracotta Roof + Glass Lantern Cupola
    this.addBox('arts_facade', 23.4, 0.7, 31.4, cx, 11.95, cz);
    const roofGeom = new THREE.ConeGeometry(18.5, 4.4, 4);
    const roofRot = new THREE.Matrix4().makeRotationY(Math.PI / 4);
    const roofTrans = new THREE.Matrix4().makeTranslation(cx, 14.4, cz);
    roofGeom.applyMatrix4(roofTrans.multiply(roofRot));
    this.batch.add('arts_roof', roofGeom);

    // Skylight Cupola crowning the terracotta roof
    this.addBox('arts_facade', 6.4, 1.6, 8.4, cx, 15.8, cz);
    this.addBox('cs_glass', 5.8, 1.1, 7.8, cx, 15.9, cz);
    this.addCyl('arts_roof', 0.4, 5.2, 2.2, 4, cx, 17.7, cz, 0, Math.PI / 4, 0);

    // Warm Parquet Interior Floor
    this.addBox('wood_bench', 20.6, 0.14, 28.6, cx, 0.45, cz);

    // Refined Exhibition Pedestals & Modern Sculptures inside gallery (away from (46, 1.5, 0))
    this.addCyl('arts_facade', 0.75, 0.9, 1.1, 14, cx - 4.5, 1.0, cz - 7.2);
    const sculpture1 = new THREE.IcosahedronGeometry(0.72, 1);
    sculpture1.applyMatrix4(new THREE.Matrix4().makeTranslation(cx - 4.5, 2.25, cz - 7.2));
    this.batch.add('paving_accent', sculpture1);

    this.addCyl('arts_facade', 0.75, 0.9, 1.1, 14, cx - 4.5, 1.0, cz + 7.2);
    const sculpture2 = new THREE.TorusKnotGeometry(0.58, 0.17, 36, 10);
    sculpture2.applyMatrix4(new THREE.Matrix4().makeTranslation(cx - 4.5, 2.25, cz + 7.2));
    this.batch.add('paving_accent', sculpture2);
  }

  // --- 3. Science & Innovation Research Lab (West: -46, 0, 0) ---
  private buildScienceLab(): void {
    const cx = -46, cz = 0;

    // Grounded architectural slab & East plaza stairs
    this.addBox('science_facade', 25.4, 0.36, 29.4, cx, 0.18, cz);
    for (let s = 0; s < 2; s++) {
      this.addBox('interior_floors', 1.2, 0.15, 10.0 - s * 1.0, cx + 13.0 - s * 0.55, 0.08 + s * 0.15, cz);
    }

    // Two articulated structural concrete wings (North & South labs) joined by glazed atrium
    this.addBox('science_facade', 23.6, 12.8, 9.2, cx, 6.7, cz - 9.2);
    this.addBox('science_facade', 23.6, 12.8, 9.2, cx, 6.7, cz + 9.2);
    // Upper central bridge connecting wings (leaves Ground floor East->center open!)
    this.addBox('science_facade', 23.6, 5.2, 9.4, cx, 10.5, cz);
    // Back West core wall
    this.addBox('science_facade', 2.2, 12.8, 10.0, cx - 10.7, 6.7, cz);

    // Cobalt Blue Architectural Exoskeleton Fins & Hollow Perimeter Belt Bands
    for (const bandY of [4.3, 8.6, 13.0]) {
      this.addBox('science_accent', 24.4, 0.52, 0.6, cx, bandY, cz - 13.9);
      this.addBox('science_accent', 24.4, 0.52, 0.6, cx, bandY, cz + 13.9);
      this.addBox('science_accent', 0.6, 0.52, 28.4, cx - 11.9, bandY, cz);
      this.addBox('science_accent', 0.6, 0.52, 28.4, cx + 11.9, bandY, cz);
    }
    for (const bz of [-13.6, -4.6, 4.6, 13.6]) {
      this.addBox('science_accent', 0.45, 13.0, 0.45, cx + 12.1, 6.7, cz + bz);
      this.addBox('science_accent', 0.45, 13.0, 0.45, cx - 12.1, 6.7, cz + bz);
    }

    // Expansive Translucent Lab Curtain Windows & Open East Lobby Portal
    this.addBox('cs_glass', 0.18, 3.6, 8.6, cx + 11.75, 6.0, cz); // Upper atrium lobby glass
    this.addBox('cs_glass', 0.18, 2.2, 7.5, cx + 11.85, 6.2, cz - 9.2);
    this.addBox('cs_glass', 0.18, 2.2, 7.5, cx + 11.85, 6.2, cz + 9.2);
    this.addBox('cs_glass', 20.0, 2.4, 0.18, cx, 6.2, cz - 13.85);
    this.addBox('cs_glass', 20.0, 2.4, 0.18, cx, 6.2, cz + 13.85);

    // Cantilevered Observation Sky-Deck projecting East toward Plaza with steel V-struts
    this.addBox('science_facade', 4.6, 0.42, 13.6, cx + 14.0, 6.2, cz);
    this.addBox('cs_glass', 0.12, 1.1, 13.6, cx + 16.25, 6.95, cz);
    this.addBox('cs_glass', 4.6, 1.1, 0.12, cx + 14.0, 6.95, cz - 6.75);
    this.addBox('cs_glass', 4.6, 1.1, 0.12, cx + 14.0, 6.95, cz + 6.75);
    this.addBox('metal_dark', 0.25, 3.4, 0.25, cx + 13.2, 4.7, cz - 4.8, 0, 0, -0.58);
    this.addBox('metal_dark', 0.25, 3.4, 0.25, cx + 13.2, 4.7, cz + 4.8, 0, 0, -0.58);

    // Rooftop Research Greenhouse Monitor Pod
    this.addBox('metal_dark', 12.0, 0.35, 10.0, cx, 13.4, cz);
    this.addBox('cs_glass', 11.2, 2.0, 9.2, cx, 14.5, cz);
    this.addBox('science_accent', 11.6, 0.3, 9.6, cx, 15.6, cz);

    // Epoxied interior lab floor
    this.addBox('interior_floors', 22.8, 0.12, 27.0, cx, 0.42, cz);

    // Glowing Bio-Specimen Columns + Lab Workbenches inside
    this.addCyl('cs_glass', 0.85, 0.85, 3.2, 16, cx + 4.5, 2.0, cz - 6.2);
    this.addCyl('metal_dark', 0.95, 1.0, 0.4, 16, cx + 4.5, 0.65, cz - 6.2);
    this.addCyl('metal_dark', 0.95, 1.0, 0.3, 16, cx + 4.5, 3.7, cz - 6.2);

    this.addCyl('metal_dark', 0.9, 1.05, 0.8, 12, cx + 4.5, 0.8, cz + 6.2);
    this.addBox('science_accent', 0.32, 1.8, 0.32, cx + 4.8, 1.85, cz + 6.2, 0, 0, 0.48);
    this.addBox('interior_props', 4.5, 0.9, 1.2, cx - 5.0, 0.9, cz - 7.0);
    this.addBox('interior_props', 4.5, 0.9, 1.2, cx - 5.0, 0.9, cz + 7.0);
  }

  // --- 4. Administration Center & Clocktower (South: 0, 0, 46) ---
  private buildAdminClocktower(): void {
    const cx = 0, cz = 46;

    // Stone podium & Grand North Ceremonial Portico Staircase
    this.addBox('admin_stone', 31.6, 0.45, 21.6, cx, 0.225, cz);
    for (let s = 0; s < 3; s++) {
      this.addBox('admin_stone', 11.0 - s * 0.8, 0.16, 3.2 - s * 0.6, cx, 0.08 + s * 0.15, cz - 11.2 - s * 0.45);
    }

    // Collegiate Georgian Brick Wings (Left/Right of central open vaulted lobby!)
    this.addBox('admin_brick', 11.0, 15.6, 20.0, cx - 9.5, 8.2, cz);
    this.addBox('admin_brick', 11.0, 15.6, 20.0, cx + 9.5, 8.2, cz);
    // Upper central brick facade above 4.8m high grand entrance archway
    this.addBox('admin_brick', 8.4, 11.2, 19.6, cx, 10.4, cz);

    // Grand Limestone Entrance Portico Columns & Pediment at Z = 35.0
    for (const px of [-3.8, -2.0, 2.0, 3.8]) {
      this.addCyl('admin_stone', 0.34, 0.42, 5.2, 12, cx + px, 3.05, cz - 11.2);
    }
    this.addBox('admin_stone', 9.8, 0.9, 2.6, cx, 6.0, cz - 11.0);
    this.addBox('admin_stone', 10.2, 0.35, 2.9, cx, 6.6, cz - 11.0);

    // Sandstone String Courses & Entablature Cornice (clear of 1st floor entrance arch!)
    this.addBox('admin_stone', 11.4, 0.55, 20.5, cx - 9.55, 1.8, cz);
    this.addBox('admin_stone', 11.4, 0.55, 20.5, cx + 9.55, 1.8, cz);
    for (const qy of [5.4, 9.0, 12.6, 15.0]) {
      this.addBox('admin_stone', 30.5, 0.55, 20.5, cx, qy, cz);
    }
    this.addBox('admin_stone', 31.2, 0.95, 21.2, cx, 16.4, cz);

    // Recessed Georgian Windows across 3 floors on North & South facades
    for (const wy of [3.4, 7.2, 11.0]) {
      for (const wx of [-12.2, -9.2, -6.2, 6.2, 9.2, 12.2]) {
        this.addBox('admin_stone', 2.0, 2.5, 0.3, cx + wx, wy, cz - 10.05);
        this.addBox('cs_glass', 1.5, 2.0, 0.36, cx + wx, wy, cz - 10.06);
        this.addBox('admin_stone', 2.0, 2.5, 0.3, cx + wx, wy, cz + 10.05);
        this.addBox('cs_glass', 1.5, 2.0, 0.36, cx + wx, wy, cz + 10.06);
      }
    }

    // Hipped Slate Roof over main wings
    const mainRoof = new THREE.ConeGeometry(19.5, 3.8, 4);
    mainRoof.applyMatrix4(
      new THREE.Matrix4().makeTranslation(cx, 18.6, cz).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4))
    );
    this.batch.add('paving_accent', mainRoof);

    // Multi-tiered Central Clocktower rising at (cx, y, cz - 5) -> Z = 41
    const tz = cz - 5;
    // Stage 1: Brick shaft
    this.addBox('admin_brick', 7.2, 8.2, 7.2, cx, 20.2, tz);
    // Stage 2: Sandstone clock chamber pilasters & cornice
    this.addBox('admin_stone', 7.8, 0.65, 7.8, cx, 24.4, tz);
    this.addBox('admin_stone', 7.6, 0.45, 7.6, cx, 19.6, tz);

    // 4 Illuminated Clock Bezels & Faces at Y = 21.8m
    const clockFaces: { pos: [number, number, number]; rotY: number }[] = [
      { pos: [cx, 21.8, tz - 3.68], rotY: 0 },
      { pos: [cx, 21.8, tz + 3.68], rotY: Math.PI },
      { pos: [cx + 3.68, 21.8, tz], rotY: Math.PI / 2 },
      { pos: [cx - 3.68, 21.8, tz], rotY: -Math.PI / 2 },
    ];
    for (const cf of clockFaces) {
      // Ornamental dark bronze outer bezel ring
      const bezel = new THREE.CylinderGeometry(1.45, 1.45, 0.14, 24);
      bezel.applyMatrix4(
        new THREE.Matrix4()
          .makeTranslation(cf.pos[0], cf.pos[1], cf.pos[2])
          .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2, cf.rotY, 0, 'YXZ')))
      );
      this.batch.add('metal_dark', bezel);

      const dial = new THREE.CylinderGeometry(1.25, 1.25, 0.18, 24);
      dial.applyMatrix4(
        new THREE.Matrix4()
          .makeTranslation(cf.pos[0], cf.pos[1], cf.pos[2])
          .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2, cf.rotY, 0, 'YXZ')))
      );
      this.batch.add('clock_face', dial);
    }

    // Stage 3: Open Lantern Belfry Cupola (4 corner sandstone piers)
    for (const sx of [-2.4, 2.4]) {
      for (const sz of [-2.4, 2.4]) {
        this.addBox('admin_stone', 0.9, 3.2, 0.9, cx + sx, 26.2, tz + sz);
      }
    }
    this.addBox('admin_stone', 6.4, 0.5, 6.4, cx, 28.0, tz);

    // Tall Pyramidal Copper-Slate Spire + Finial
    const towerCap = new THREE.ConeGeometry(4.4, 5.4, 4);
    towerCap.applyMatrix4(
      new THREE.Matrix4().makeTranslation(cx, 30.8, tz).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4))
    );
    this.batch.add('paving_accent', towerCap);
    this.addCyl('metal_dark', 0.05, 0.15, 2.2, 8, cx, 34.2, tz);

    // Grand Marble Interior Lobby & Wood Reception Desk (keeping (0, 1.5, 46) clear)
    this.addBox('interior_floors', 28.5, 0.14, 18.6, cx, 0.45, cz);
    this.addBox('wood_bench', 5.2, 1.15, 1.4, cx, 1.0, cz + 4.5);
  }
}
