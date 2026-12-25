import type {
  ArchitecturalFeatureSpec,
  CameraPreset,
  ReconstructionParams,
  ReferencePhoto
} from './types';

export const DEFAULT_PARAMS: ReconstructionParams = {
  buildingScale: 1.0,
  towerHeightScale: 1.0,
  domeRoundness: 1.0,
  wingFloors: 2,
  brickHueShift: 0.0,
  brickSaturation: 1.0,
  brickRoughness: 0.82,
  stoneBrightness: 1.0,
  signageStyle: 'classic',
  showGrounds: true,
  showTreesAndProps: true
};

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'front-plaza',
    label: 'Front Plaza Hero',
    position: [19.5, 10.6, 49.5],
    target: [0, 13.4, 3],
    fov: 40,
    matchedRefId: 'ref-01'
  },
  {
    id: 'aerial-front',
    label: 'Aerial Front & Wings',
    position: [4, 46, 106],
    target: [0, 8, -10],
    fov: 44,
    matchedRefId: 'ref-02'
  },
  {
    id: 'aerial-drone',
    label: 'Drone Courtyard Overview',
    position: [-14, 56, 90],
    target: [0, 7, -14],
    fov: 45,
    matchedRefId: 'ref-03'
  },
  {
    id: 'plaza-oblique',
    label: 'SE Forecourt Oblique',
    position: [32, 9.5, 46],
    target: [0, 12, 3],
    fov: 41,
    matchedRefId: 'ref-04'
  },
  {
    id: 'west-corner',
    label: 'West Twin-Turret Corner',
    position: [-91, 6.8, 22],
    target: [-66.5, 7.2, -1],
    fov: 39,
    matchedRefId: 'ref-05'
  },
  {
    id: 'arch-corridor',
    label: 'Veranda Arch Corridor',
    position: [-45, 1.95, -1.72],
    target: [-10, 2.1, -1.72],
    fov: 46,
    matchedRefId: 'ref-06'
  },
  {
    id: 'rear-north',
    label: 'North Rear Facade',
    position: [26, 11, -82],
    target: [-4, 8, -50],
    fov: 42,
    matchedRefId: 'ref-07'
  },
  {
    id: 'inner-courtyard',
    label: 'Inner Quad & Arcade',
    position: [26, 12, -17],
    target: [-26, 7, -34],
    fov: 45,
    matchedRefId: 'ref-08'
  },
  {
    id: 'clocktower-detail',
    label: 'Clocktower & Dome',
    position: [14, 21.5, 27],
    target: [0, 23.2, 2],
    fov: 38,
    matchedRefId: 'ref-11'
  }
];

export const REFERENCE_PHOTOS: ReferencePhoto[] = [
  {
    id: 'ref-01',
    title: 'Central Clocktower & Porte-Cochère',
    angleLabel: 'Front Oblique (SE)',
    url: './assets/ceg-references/01-front-clocktower-closeup.jpg',
    source: 'Wikimedia Commons (CC BY-SA)',
    resolution: '1280×1044',
    cameraPresetId: 'front-plaza',
    detectedFeatures: [
      'Projecting 3-arch Porte-Cochère with alternating voussoirs',
      'Turned stone terrace balustrade',
      '2nd floor triple-arch loggia (blind-open-blind)',
      'COLLEGE OF ENGINEERING GUINDY parapet signboard',
      'Octagonal clocktower: red cardinal clock faces + cream chamfer panels',
      'Overhanging octagonal eaves with modillion corbels + white dome'
    ],
    notes: 'Primary front geometric benchmark for the central pavilion, balustrade density, and octagonal tower contrast.'
  },
  {
    id: 'ref-02',
    title: 'Aerial Full Elevation & Double Range',
    angleLabel: 'High Front Aerial',
    url: './assets/ceg-references/02-aerial-front-wings.jpg',
    source: 'ceg.annauniv.edu (Official)',
    resolution: '1280×569',
    cameraPresetId: 'aerial-front',
    detectedFeatures: [
      'Symmetrical 154m front South arcade wings',
      'Intermediate pedimented risalit bay on South wings',
      'Triple narrow clerestory windows on tower square neck',
      'Pitched clay-tile roofs nested behind wing parapets',
      'Full 2-story North rear arcade wing visible behind courtyard'
    ],
    notes: 'Establishes the E/quad footprint symmetry, wing bay counts, and clocktower position behind front parapet.'
  },
  {
    id: 'ref-03',
    title: 'High Drone Courtyard & Roofscape',
    angleLabel: 'Elevated Drone View',
    url: './assets/ceg-references/03-aerial-drone-overview.jpg',
    source: 'Google Maps Aerial',
    resolution: '888×704',
    cameraPresetId: 'aerial-drone',
    detectedFeatures: [
      'Mangalore terracotta roof slope texture across front & rear ranges',
      'NE & NW corner block projections',
      'Courtyard canopy & paved drive-through entrance forecourt'
    ],
    notes: 'Used to calibrate roof pitch, ridge alignment, and rear range depth.'
  },
  {
    id: 'ref-04',
    title: 'Plaza Fountain & Front Facade',
    angleLabel: 'Front Plaza SE',
    url: './assets/ceg-references/04-plaza-fountain-angle.jpg',
    source: 'Wikimedia Commons',
    resolution: '1280×960',
    cameraPresetId: 'plaza-oblique',
    detectedFeatures: [
      'Rusticated alternating red/cream corner quoins',
      'Side 2x2 multi-pane white casement windows',
      'Flanking stairwell balcony bay with circular oculus bullseye'
    ],
    notes: 'Verifies sunlit terracotta brick color (#a63930) and stone quoin spacing.'
  },
  {
    id: 'ref-05',
    title: 'West Twin-Turret Corner Pavilion',
    angleLabel: 'SW Corner Elevation',
    url: './assets/ceg-references/05-west-twin-turret-corner.jpg',
    source: 'Google Maps Place Photo',
    resolution: '1280×960',
    cameraPresetId: 'west-corner',
    detectedFeatures: [
      'Dual square brick corner turrets with vertical slit windows',
      'Circular 4-keystone cream oculus medallions near turret tops',
      'Central recessed triangular pediment + triple upper loggia',
      'Ground voussoir arch above stone steps'
    ],
    notes: 'Critical corner-wing reference defining all four outer pavilion facades.'
  },
  {
    id: 'ref-06',
    title: 'Ground Floor Shaded Arch Corridor',
    angleLabel: 'Interior Colonnade',
    url: './assets/ceg-references/06-veranda-arch-corridor.jpg',
    source: 'Google Maps Place Photo',
    resolution: '960×1280',
    cameraPresetId: 'arch-corridor',
    detectedFeatures: [
      '3.6m deep continuous shaded brick arcade veranda',
      'Square brick piers with molded cream impost blocks',
      'Blue-grey timber louvered double shutter doors with arched transoms',
      'Paved stone/concrete corridor floor'
    ],
    notes: 'Drives interior colonnade depth, pier thickness, and inner corridor door textures.'
  },
  {
    id: 'ref-07',
    title: 'Rear Wing Brick & Window Elevation',
    angleLabel: 'North Rear Wing',
    url: './assets/ceg-references/07-rear-facade-windows.jpg',
    source: 'Wikimedia Commons',
    resolution: '960×1280',
    cameraPresetId: 'rear-north',
    detectedFeatures: [
      'Multi-pane white casement windows on 2 floors',
      'Angled rain-chajja awnings over ground & 2nd floor windows',
      'Upper square transom vents in cream stone frames',
      'Eaves corbel brackets along rear roofline'
    ],
    notes: 'Ensures rear North/East/West facades are accurately detailed rather than left blank.'
  },
  {
    id: 'ref-08',
    title: 'Inner Courtyard Veranda Colonnade',
    angleLabel: 'Courtyard Interior',
    url: './assets/ceg-references/08-inner-courtyard-wings.jpg',
    source: 'YouTube CEG Campus Tour Frame',
    resolution: '1280×720',
    cameraPresetId: 'inner-courtyard',
    detectedFeatures: [
      'Continuous 2-story courtyard-facing arch colonnade',
      'Paired [II] square mezzanine vents over ground voussoir arches',
      'Cream-arched 2nd-floor loggia with turned balusters',
      'Brick walkway & manicured courtyard grass quads'
    ],
    notes: 'Establishes the courtyard-facing inner elevation symmetry.'
  },
  {
    id: 'ref-09',
    title: 'West Wing Colonnade & Side Entrance',
    angleLabel: 'Outer Wing Walk',
    url: './assets/ceg-references/09-side-wing-colonnade.jpg',
    source: 'Wikimedia Commons',
    resolution: '1280×960',
    cameraPresetId: 'west-corner',
    detectedFeatures: [
      'White louvered shutters inside shaded colonnade',
      'Intermediate quoined entrance portal break',
      'Consistent paired square mezzanine vents'
    ],
    notes: 'Confirms outer wing window/shutter rhythm and stone base plinth height.'
  },
  {
    id: 'ref-10',
    title: 'SAP Architectural Scale Model',
    angleLabel: '3D Structural Reference',
    url: './assets/ceg-references/10-architectural-scale-model.jpg',
    source: 'Google Maps (CEG Main Hall)',
    resolution: '1280×960',
    cameraPresetId: 'aerial-drone',
    detectedFeatures: [
      'Complete quad perimeter + front/rear corner pavilions',
      'Intermediate pedimented wing risalits',
      'Symmetrical twin-courtyard / central spine relationship'
    ],
    notes: 'Cross-checks global wing massing and roof-terrace proportions.'
  },
  {
    id: 'ref-11',
    title: 'Clocktower & Dome Heritage Detail',
    angleLabel: 'Clocktower Close-up',
    url: './assets/ceg-references/11-clocktower-night-banner.jpg',
    source: 'ceg.annauniv.edu (Official)',
    resolution: '1280×277',
    cameraPresetId: 'clocktower-detail',
    detectedFeatures: [
      'Roman-numeral circular clock dial with checkered minute track',
      'Corbelled octagonal eaves overhang',
      'Cream sandstone chamfered blind-arch corner panels',
      'Triple neck windows & spire flagpole'
    ],
    notes: 'Drives exact clock dial SVG/texture and octagonal corbel spacing.'
  },
  {
    id: 'ref-12',
    title: 'Pediment, Triple Loggia & Oculus',
    angleLabel: 'Pavilion Elevation',
    url: './assets/ceg-references/12-pediment-oculus-detail.jpg',
    source: 'Wikimedia Commons',
    resolution: '1280×853',
    cameraPresetId: 'west-corner',
    detectedFeatures: [
      'Carved limestone oculus with 4 cardinal keystones',
      'Turned stone balusters on upper triple arch',
      'Brick & cream dentil bracket molding under cornice'
    ],
    notes: 'Used to model exact oculus ring proportions and turned baluster profile.'
  }
];

export const ARCHITECTURAL_FEATURES: ArchitecturalFeatureSpec[] = [
  {
    id: 'feat-footprint',
    name: 'Closed Quad Footprint Envelope',
    category: 'Volume',
    countOrDimension: '154.0 m × 79.2 m (2 stories)',
    provenance: 'verified_osm',
    confidence: 0.99,
    description: 'Extracted from OSM multipolygon relation/2451721 rotated 8.01° to canonical building axes.'
  },
  {
    id: 'feat-porte',
    name: 'Drive-Through Porte-Cochère',
    category: 'Volume',
    countOrDimension: '8.8 m × 7.8 m × 7.45 m',
    provenance: 'verified_osm',
    confidence: 0.98,
    description: '3 semicircular voussoir arches (S, E, W) with turned stone terrace balustrade and vaulted soffit.'
  },
  {
    id: 'feat-clocktower',
    name: 'Octagonal Clocktower & Hemispherical Dome',
    category: 'Tower',
    countOrDimension: '32.5 m apex height, Ø 10.4 m drum',
    provenance: 'verified_photo',
    confidence: 0.96,
    description: 'Red brick neck + 4 red cardinal clock faces alternating with 4 cream chamfered blind-arch pilasters + white dome.'
  },
  {
    id: 'feat-corners',
    name: 'Twin-Turret Corner Pavilions',
    category: 'Volume',
    countOrDimension: '4 pavilions (SW, SE, NW, NE)',
    provenance: 'verified_photo',
    confidence: 0.97,
    description: 'Paired quoined brick turrets with slit windows & oculus medallions framing a recessed pedimented arch loggia.'
  },
  {
    id: 'feat-arches',
    name: 'Radiating Voussoir Arcade Colonnades',
    category: 'Opening',
    countOrDimension: '100+ ground & upper arch bays',
    provenance: 'verified_photo',
    confidence: 0.95,
    description: 'Alternating red brick & cream limestone 3D wedge voussoirs with paired [II] mezzanine vents above arch crowns.'
  },
  {
    id: 'feat-quoins',
    name: 'Rusticated Corner Quoins & String Courses',
    category: 'Ornament',
    countOrDimension: '0.42 m alternating stone courses',
    provenance: 'verified_photo',
    confidence: 0.98,
    description: 'Madras lime sandstone corner blocks wrapping all pavilion towers, risalits, and porte-cochère piers.'
  },
  {
    id: 'feat-roof',
    name: 'Mangalore Clay-Tile Pitched Wing Roofs',
    category: 'Roof',
    countOrDimension: '2.2 m gable pitch behind parapets',
    provenance: 'verified_photo',
    confidence: 0.91,
    description: 'Terracotta clay-tile gable roofs nestled inside stepped brick & limestone parapets with dentil corbels.'
  },
  {
    id: 'feat-windows',
    name: 'Casement Windows, Louvered Shutters & Chajjas',
    category: 'Opening',
    countOrDimension: '2×2 pavilion grids + corridor shutters',
    provenance: 'estimated',
    confidence: 0.87,
    description: '6-pane white casement windows on central pavilion and rear walls; blue-grey timber louvers inside verandas.'
  },
  {
    id: 'feat-materials',
    name: 'Photo-Calibrated Heritage Brick & Stone PBR',
    category: 'Material',
    countOrDimension: '1024px Diffuse + Normal + Roughness',
    provenance: 'verified_photo',
    confidence: 0.95,
    description: 'Terracotta red brick (#a63930) + Madras lime sandstone (#e6dfd2) + white lime dome (#f2f4f6).'
  },
  {
    id: 'feat-courtyard',
    name: 'Twin Inner Courtyard Quads & Spine',
    category: 'Volume',
    countOrDimension: '113 m × 28 m inner courtyard',
    provenance: 'ai_inferred',
    confidence: 0.82,
    description: 'Central garden courtyard with brick walkways and lawn quads framed by 2-story inner arched galleries.'
  }
];
