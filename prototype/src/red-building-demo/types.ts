export type LightingPreset = 'daylight' | 'sunset' | 'night';
export type ViewportRenderMode = 'pbr' | 'wireframe' | 'clay';
export type SignageStyle = 'classic' | 'modern';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  matchedRefId?: string;
}

export interface ReferencePhoto {
  id: string;
  title: string;
  angleLabel: string;
  url: string;
  source: string;
  resolution: string;
  cameraPresetId: string;
  detectedFeatures: string[];
  notes: string;
}

export interface ArchitecturalFeatureSpec {
  id: string;
  name: string;
  category: 'Volume' | 'Opening' | 'Tower' | 'Ornament' | 'Material' | 'Roof';
  countOrDimension: string;
  provenance: 'verified_osm' | 'verified_photo' | 'estimated' | 'ai_inferred';
  confidence: number;
  description: string;
}

export interface ReconstructionParams {
  buildingScale: number;        // 1.0 = exact 154m x 79m OSM scale
  towerHeightScale: number;     // 1.0 = 32.5m real tower height
  domeRoundness: number;        // 0.7..1.35 vertical dome ratio
  wingFloors: 2;
  brickHueShift: number;        // -0.08..+0.08
  brickSaturation: number;      // 0.6..1.35
  brickRoughness: number;       // 0.55..0.98
  stoneBrightness: number;      // 0.8..1.15
  signageStyle: SignageStyle;
  showGrounds: boolean;
  showTreesAndProps: boolean;
}

export interface ComponentGroupInfo {
  id: string;
  label: string;
  description: string;
  visible: boolean;
  meshCount: number;
  triangleCount: number;
  provenance: 'verified_osm' | 'verified_photo' | 'estimated';
}

export interface QAReport {
  valid: boolean;
  meshCount: number;
  componentCount: number;
  triangleCount: number;
  vertexCount: number;
  boundingBoxMeters: [number, number, number];
  allNormalsFinite: boolean;
  allUVsPresent: boolean;
  pbrMaterialCount: number;
  textureCount: number;
  verifiedPct: number;
  estimatedPct: number;
  aiInferredPct: number;
  uncertainNotes: string[];
}

export interface RefinementActionResult {
  applied: boolean;
  summary: string;
  updatedParams?: Partial<ReconstructionParams>;
  renderMode?: ViewportRenderMode;
  lighting?: LightingPreset;
  focusComponentId?: string;
  isolateComponentId?: string | null;
}
