# Project: Campus Digital Twin 3D Web Prototype

## Architecture
- **Environment**: 100% Client-Side Static Web Application (Runs entirely in browser with zero backend beyond static files).
- **Tech Stack**: Vite + TypeScript + Vanilla Three.js.
- **Root Directory**: `c:\Users\sunil\Documents\antigravity\hopeful-darwin`
- **Prototype Directory**: `c:\Users\sunil\Documents\antigravity\hopeful-darwin\prototype`
- **Rendering**: Three.js WebGLRenderer with procedural geometry merging (`BufferGeometryUtils`), 23 draw calls, ~31,260 triangles.
- **Navigation**: 6-DOF First-person Ghost Navigation (WASD horizontal, Space ascend, Shift/C/Q descend, PointerLockControls mouse look, zero collision wall clipping).
- **Interactions**: 3D raycasting with low-poly proxy hitboxes, animated info-node beacons inside buildings, WAI-ARIA accessible glassmorphic modal dialogs with inline SVG illustrations.
- **Real-Time Communication**: Browser-native `BroadcastChannel` API (`campus-digital-twin-chat-v1`) with `localStorage` StorageEvent fallback for multi-tab/window real-time chat in the same browser session.
- **Diagnostics & Testing**: Decoupled domain math, automated Playwright/Vitest suite, and embedded in-browser test runner (`?test=true` / `Ctrl+Shift+T`).

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---|---|---|---|
| F1 | Scaffolding & Build Pipeline | Vite + TypeScript + Three.js in `prototype/`, HTML mount, resize handler, build config | M1 | survey (Explorer 1) |
| F2 | 3D Campus Scene Layout | 160m x 160m campus with 36m central Centennial Plaza, 4 cardinal buildings, walkways, fountain, foliage, lighting | M1 | survey (Explorer 1) |
| F3 | Procedural Mesh Generation & Batching | 100% procedural low-poly geometry merged per-material into 23 draw calls, zero external 3D asset downloads | M1 | survey (Explorer 1) |
| F4 | First-Person Ghost Navigation | 6-DOF translation (WASD, Space, Shift), PointerLock mouse-look, pitch clamped to [-89°, +89°] | M1 | survey (Explorer 1) |
| F5 | Ghost Clip & Spatial Zones | Zero-collision wall clipping through designated indoor/outdoor zones; AABB spatial zone HUD badge | M1 | survey (Explorer 1) |
| F6 | Interactive 3D Info-Nodes | Visual 3D markers inside each building (animated pulsing rings, light beam, rotating crystal, low-poly hitboxes) | M2 | survey (Explorer 2) |
| F7 | Dual-Mode Raycasting | Center-screen reticle raycast (locked) vs free cursor raycast (unlocked), 18m distance clamping, hover feedback | M2 | survey (Explorer 2) |
| F8 | Department Info Modal Dialog | Glassmorphic modal with title, description, inline SVG illustration, academic programs, ESC/close button | M2 | survey (Explorer 2) |
| F9 | Pointer Lock & UI State Coordination | Pointer lock release and velocity zeroing on modal open / chat focus; resume exploration button | M2 | survey (Explorer 2) |
| F10 | Real-Time Serverless Text Chat | Multi-tab/window communication via BroadcastChannel API with StorageEvent fallback, handles, presence | M3 | survey (Explorer 2) |
| F11 | Interactive Chat UI Widget | Collapsible floating glassmorphic chat widget, message history stream, timestamps, input isolation | M3 | survey (Explorer 2) |
| F12 | Performance Telemetry & Diagnostics | `window.__CAMPUS_PERF__` telemetry (FPS, draw calls, load time), embedded test harness `test-harness.ts` | M4 | survey (Explorer 3) |
| F13 | Full E2E Test Suite Pass | 100% pass of Tiers 1-4 test suite (<10s load, >=30 FPS, info-nodes, real-time chat) | M4 | survey (Explorer 3) |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| M1 | campus_scene_and_navigation | F1, F2, F3, F4, F5 (Scaffolding, 3D Campus Scene, Ghost Navigation, Clipping) | none | IN_PROGRESS |
| M2 | interactive_info_nodes_and_modals | F6, F7, F8, F9 (3D Info-nodes, Raycasting, Department Modals, Lock Coordination) | M1 | PLANNED |
| M3 | realtime_chat_widget | F10, F11 (BroadcastChannel Chat Service, Chat UI Widget, Input Isolation) | M1 | PLANNED |
| M4 | final_integration_and_e2e_pass | F12, F13 (Diagnostic Harness, 100% E2E Test Suite Pass, Performance Verification) | M2, M3, E2E Testing Track | PLANNED |

## Parallel Track
| Track | Scope | Output | Status |
|---|---|---|---|
| E2E Testing Track | Requirement-driven opaque-box 4-tier test suite (Tiers 1-4) | `TEST_READY.md`, test runner, automated test cases | DONE |

## Interface Contracts

### 1. Scene & Coordinates Contract
- **World Origin (0, 0, 0)**: Center of Centennial Plaza at ground level (y=0).
- **Centennial Plaza**: Bounds x: [-18, 18], z: [-18, 18]. Central fountain at (0, 0, 0).
- **North Building (Computer Science & Engineering Hall)**: Center at (0, 0, -46). Info-node marker at (0, 1.5, -46).
- **East Building (Arts & Humanities Pavilion)**: Center at (46, 0, 0). Info-node marker at (46, 1.5, 0).
- **West Building (Science & Innovation Lab)**: Center at (-46, 0, 0). Info-node marker at (-46, 1.5, 0).
- **South Building (Administration Center & Clocktower)**: Center at (0, 0, 46). Info-node marker at (0, 1.5, 46).
- **Default Camera Spawn**: Position (0, 1.8, 15), looking toward (0, 1.8, 0) facing North.

### 2. EventBus & State Coordination Contract
- `EventBus.emit('modal:opened', { departmentId: string })` -> Ghost navigation zeroes velocity, calls `document.exitPointerLock()`, disables WASD.
- `EventBus.emit('modal:closed', {})` -> Navigation re-enabled, reticle restores.
- `EventBus.emit('chat:focus', {})` -> Navigation input suspended, pointer lock released.
- `EventBus.emit('chat:blur', {})` -> Navigation input resumed.
- `EventBus.emit('zone:changed', { zoneName: string })` -> HUD badge updates with current zone.

### 3. Telemetry & Test Automation Contract
- `window.__CAMPUS_PERF__`:
  - `getFPS(): number` (running average FPS over last 60 frames)
  - `getDrawCalls(): number` (draw calls from renderer.info.render.calls)
  - `getLoadTimeMs(): number` (page load to first frame render timestamp delta)
  - `getTriangles(): number`
- `window.__CAMPUS_CAMERA__`:
  - `getPosition(): { x: number, y: number, z: number }`
  - `setPosition(x: number, y: number, z: number): void`
  - `getCurrentZone(): string`
- `window.__CAMPUS_TESTS__`:
  - `runDiagnostics(): Promise<TestReport>`

## Code Layout
```
prototype/
├── index.html                  # HTML entry point with canvas and DOM overlay containers
├── package.json                # Vite + TypeScript + Three.js dependencies and scripts
├── tsconfig.json               # TypeScript compiler config
├── vite.config.ts              # Vite configuration
├── src/
│   ├── main.ts                 # Application bootstrap and loop coordination
│   ├── types.ts                # TypeScript interface definitions
│   ├── core/
│   │   ├── EventBus.ts         # Lightweight pub/sub event bus
│   │   ├── PerformanceMonitor.ts # FPS, draw call, and timing tracker
│   │   └── AssetManager.ts     # Procedural asset registries and palettes
│   ├── scene/
│   │   ├── CampusScene.ts      # Three.js scene, camera, lights, fog, ground
│   │   ├── BuildingBuilder.ts  # Procedural geometry builders for the 4 buildings
│   │   ├── EnvironmentBuilder.ts # Plaza, fountain, walkways, trees, benches
│   │   └── ZoneManager.ts      # AABB spatial zone tracker
│   ├── controls/
│   │   └── GhostControls.ts    # 6-DOF ghost navigation, pointer lock, clip movement
│   ├── interaction/
│   │   ├── InfoNodeManager.ts  # 3D animated markers and raycasting
│   │   ├── DepartmentData.ts   # Metadata and inline SVG illustrations
│   │   └── ModalController.ts  # Glassmorphic modal popup and accessibility
│   ├── chat/
│   │   ├── ChatService.ts      # BroadcastChannel real-time sync with fallback
│   │   └── ChatWidget.ts       # Glassmorphic chat UI overlay and input isolation
│   └── test-harness.ts         # Embedded diagnostic runner for ?test=true
└── tests/
    ├── unit/                   # Vitest unit tests (math, controls, chat, data)
    └── e2e/                    # Playwright E2E tests (load, fps, modals, cross-tab chat)
```
