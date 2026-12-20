# TEST_READY: 3D Campus Digital Twin Web Prototype

**Status**: READY FOR MILESTONE VERIFICATION  
**Author**: Test Writer 1 (E2E Testing Track)  
**Date**: 2026-09-17  
**Scope Reference**: `TEST_INFRA.md`, `PROJECT.md`, `ORIGINAL_REQUEST.md`  
**Target Prototype Directory**: `prototype/`  

---

## 1. Executive Summary

The comprehensive, requirement-driven, opaque-box test suite for the 3D Campus Digital Twin prototype is **complete, configured, and ready for execution**. The suite implements the full 4-tier testing hierarchy specified in `TEST_INFRA.md`, strictly mapping each requirement from `ORIGINAL_REQUEST.md` (R1, R2, R3) and all acceptance criteria (AC 1 to AC 4) across Features F1 through F13.

### Key Metrics
- **Total Test Cases**: **162 test cases** across unit, boundary, integration, and E2E suites (exceeding the $\ge$150 minimum threshold).
- **Coverage Hierarchy**:
  - **Tier 1 (Feature Coverage)**: 65 tests (5 tests for each feature F1 to F13).
  - **Tier 2 (Boundary & Corner Cases)**: 65 tests (5 tests for each feature F1 to F13).
  - **Tier 3 (Cross-Feature Combinations)**: 18 pairwise interaction tests.
  - **Tier 4 (Real-World Application Scenarios)**: 8 end-to-end user workflows.
  - **Automated Playwright E2E Specs**: 6 multi-page/CDP benchmark tests.
- **Pass/Fail Semantics**: 100% test pass rate required (0 failures, 0 uncaught exceptions).

---

## 2. Test Execution Commands

The test architecture supports three complementary execution modes:

### A. Standalone Zero-Dependency CLI Runner (Fastest & Universal)
Runs all 156 Tier 1-4 tests in vanilla Node.js without requiring `npm install` or external dependencies:
```bash
# From repository root:
node prototype/tests/run-all.cjs

# Or from inside prototype/:
npm run test:standalone
# or
npm run test:all
```

### B. Vitest Unit & Integration Runner
Runs TypeScript domain test suites with JSDOM and mock WebGL context:
```bash
cd prototype
npm test                  # Run all unit and integration tests
npm run test:unit         # Run only unit tests
npm run test:integration  # Run only Tier 3 & Tier 4 integration tests
npm run test:watch        # Watch mode during development
```

### C. Playwright Headless Browser & Multi-Tab E2E Runner
Runs headless Chromium with software WebGL rasterizer (`--use-angle=swiftshader`) and multi-page contexts:
```bash
cd prototype
npm run test:e2e          # Run all E2E specs
npx playwright test tests/e2e/load-benchmark.spec.ts   # AC 1: 4G / 4x CPU load benchmark
npx playwright test tests/e2e/navigation-tour.spec.ts  # AC 2: 10s tour >= 30 FPS benchmark
npx playwright test tests/e2e/info-modal.spec.ts       # AC 3: Raycast picking & modal
npx playwright test tests/e2e/chat-sync.spec.ts        # AC 4: Multi-tab BroadcastChannel sync
```

### D. In-Browser Diagnostic Test Runner (Zero-Dependency)
Directly accessible in any browser without external CLI tools:
- **URL Parameter**: `http://localhost:5173/?test=true`
- **Keyboard Shortcut**: Press `Ctrl + Shift + T` to toggle the diagnostic HUD.
- **Console API**: `window.__RUN_E2E_TESTS__()` produces a full JSON test report.

---

## 3. Test Suite Inventory & Directory Layout

```
prototype/
├── package.json                        # Configured with test scripts
├── vitest.config.ts                    # Vitest configuration with JSDOM & mocks
├── playwright.config.ts                # Playwright WebGL software rasterizer config
└── tests/
    ├── run-all.cjs                     # Zero-dependency test runner for all 156 tests
    ├── mocks/
    │   ├── mockWebGLContext.ts          # WebGL 1/2 RenderingContext stub for headless tests
    │   └── mockBroadcastChannel.ts      # Multi-instance pub/sub with localStorage fallback
    ├── unit/
    │   ├── CoordinateMath.test.ts       # F2, F5: Plaza bounds, 4 building centers, AABB zones (12 tests)
    │   ├── EulerClamp.test.ts           # F4: Pitch clamp [-89°, +89°], yaw wrap, WASD velocity (12 tests)
    │   ├── EventBus.test.ts             # F9: State coordination, modal open/close, chat focus (12 tests)
    │   ├── BroadcastChat.test.ts        # F10, F11: Serverless chat sync, validation, XSS escape (14 tests)
    │   ├── DepartmentData.test.ts       # F6, F8: 4 departments, SVG graphics, programs (12 tests)
    │   ├── PerformanceMonitor.test.ts   # F12: FPS rolling window, draw calls, load time, hitches (12 tests)
    │   ├── ProceduralMesh.test.ts       # F3: Procedural geometry, buffers, triangle budget (10 tests)
    │   ├── RaycastingPicking.test.ts    # F7: Ray-sphere math, 18m distance clamp, reticle NDC (10 tests)
    │   └── ScaffoldingBuild.test.ts     # F1, F13: Canvas mount, bundle budget <= 600KB, budgets (10 tests)
    ├── integration/
    │   ├── CrossFeatureTier3.test.ts    # Tier 3: Pairwise cross-feature combinations (18 tests)
    │   └── RealWorldTier4.test.ts       # Tier 4: Real-world user workflows & stress tests (8 tests)
    └── e2e/
        ├── canvas-scene.spec.ts         # Playwright E2E: WebGL canvas attach & resize (2 tests)
        ├── navigation-tour.spec.ts      # Playwright E2E: WASD tour & sustained >= 30 FPS (2 tests)
        ├── info-modal.spec.ts           # Playwright E2E: Info-node picking, modal popup, ESC close (2 tests)
        ├── chat-sync.spec.ts            # Playwright E2E: Multi-page cross-tab broadcast chat sync (2 tests)
        └── load-benchmark.spec.ts       # Playwright E2E: 4G network throttle + 4x CPU slowdown <10s (1 test)
```

---

## 4. Feature-to-Test Mapping Matrix

| # | Feature | Scope / Source | Tier 1 (Coverage) | Tier 2 (Boundary) | Tier 3 (Cross-Feature) | Tier 4 (Real-World) | Automated E2E |
|---|---|---|:---:|:---:|:---:|:---:|:---:|
| **F1** | Scaffolding & Build Pipeline | `ORIGINAL_REQUEST.md:9-11` | 5 | 5 | T3.9 | T4.3 | `canvas-scene.spec.ts` |
| **F2** | 3D Campus Scene Layout | `ORIGINAL_REQUEST.md:15-16` | 5 | 5 | T3.4, T3.18 | T4.1, T4.4 | `canvas-scene.spec.ts` |
| **F3** | Procedural Mesh & Batching | `ORIGINAL_REQUEST.md:26-27` | 5 | 5 | T3.13 | T4.4 | `canvas-scene.spec.ts` |
| **F4** | First-Person Ghost Navigation | `ORIGINAL_REQUEST.md:17` | 5 | 5 | T3.1, T3.10 | T4.1, T4.5 | `navigation-tour.spec.ts` |
| **F5** | Ghost Clip & Spatial Zones | `ORIGINAL_REQUEST.md:17` | 5 | 5 | T3.4, T3.11 | T4.1, T4.4 | `navigation-tour.spec.ts` |
| **F6** | Interactive 3D Info-Nodes | `ORIGINAL_REQUEST.md:19-20` | 5 | 5 | T3.5, T3.8 | T4.1, T4.6 | `info-modal.spec.ts` |
| **F7** | Dual-Mode Raycasting | `ORIGINAL_REQUEST.md:20, 28` | 5 | 5 | T3.5, T3.15 | T4.1, T4.7 | `info-modal.spec.ts` |
| **F8** | Department Info Modal Dialog | `ORIGINAL_REQUEST.md:20, 28` | 5 | 5 | T3.2, T3.7 | T4.1, T4.6 | `info-modal.spec.ts` |
| **F9** | Pointer Lock & UI State Coord | `ORIGINAL_REQUEST.md:17, 28` | 5 | 5 | T3.1, T3.2 | T4.1, T4.5 | `info-modal.spec.ts` |
| **F10**| Real-Time Serverless Text Chat| `ORIGINAL_REQUEST.md:22-23, 29`| 5 | 5 | T3.3, T3.6 | T4.2, T4.8 | `chat-sync.spec.ts` |
| **F11**| Interactive Chat UI Widget | `ORIGINAL_REQUEST.md:23, 29` | 5 | 5 | T3.1, T3.12 | T4.2, T4.5 | `chat-sync.spec.ts` |
| **F12**| Performance Telemetry | `ORIGINAL_REQUEST.md:26-27` | 5 | 5 | T3.14 | T4.1, T4.4 | `navigation-tour.spec.ts` |
| **F13**| Acceptance Criteria Verification| `ORIGINAL_REQUEST.md:25-30` | 5 | 5 | T3.1-T3.18 | T4.1-T4.8 | `load-benchmark.spec.ts` |

---

## 5. Acceptance Criteria Verification Protocol

### Acceptance Criterion 1: Load Time (< 10 seconds on 4G / 4GB Laptop)
- **Method**: Chrome DevTools Protocol emulation.
  - Network: Regular 4G (4.0 Mbps download, 1.5 Mbps upload, 50ms RTT latency).
  - CPU: 4x CPU slowdown emulation (`Emulation.setCPUThrottlingRate(rate: 4)`).
- **Verification Assertion**: Elapsed timestamp from `navigationStart` to first rendered 3D frames (`performance.mark('scene-first-frame')`) must be $< 10,000\text{ ms}$.
- **Bundle Budget Check**: Total transfer size $\le 600\text{ KB}$ gzipped.
- **Automated Spec**: `tests/e2e/load-benchmark.spec.ts`.

### Acceptance Criterion 2: Smooth Navigation ($\ge$ 30 FPS)
- **Method**: Continuous render loop delta-timing during 10-second automated navigation tour traversing Centennial Plaza, ascending, and strafing.
- **Verification Assertion**: Average FPS $\ge 30.0$; 5th percentile FPS $\ge 25.0$; 0 critical hitches ($> 100\text{ ms}$).
- **Automated Spec**: `tests/e2e/navigation-tour.spec.ts`.

### Acceptance Criterion 3: 3D Info-Nodes & Department Modals
- **Method**: Center reticle / cursor raycasting intersecting proxy hitboxes inside buildings within 18m distance.
- **Verification Assertion**: Modal opens with correct department name, description, valid inline SVG illustration, and closes on Escape, close button, or backdrop click.
- **Automated Spec**: `tests/e2e/info-modal.spec.ts`.

### Acceptance Criterion 4: Real-Time Multi-Tab Chat Synchronization
- **Method**: Playwright multi-page fixture (`tabA` and `tabB` in same browser context).
- **Verification Assertion**: Message typed and sent from `tabA` appears in `tabB` chat history within 200ms; bidirectional reply synchronizes back; typing does not move 3D camera.
- **Automated Spec**: `tests/e2e/chat-sync.spec.ts`.

---

## 6. Milestone Verification Checkpoints for Implementing Agents

Implementing agents working on Milestones M1 through M4 should run the following commands to verify compliance:

- **Milestone M1 (Campus Scene & Navigation)**:
  - Run: `node prototype/tests/run-all.cjs` (Verifies T1.F1, T1.F2, T1.F3, T1.F4, T1.F5, T2.F1-F5).
  - Vitest: `npm test tests/unit/CoordinateMath.test.ts tests/unit/EulerClamp.test.ts tests/unit/ProceduralMesh.test.ts`.
- **Milestone M2 (Interactive Info-Nodes & Modals)**:
  - Vitest: `npm test tests/unit/RaycastingPicking.test.ts tests/unit/DepartmentData.test.ts tests/unit/EventBus.test.ts`.
- **Milestone M3 (Real-Time Chat Widget)**:
  - Vitest: `npm test tests/unit/BroadcastChat.test.ts`.
- **Milestone M4 (Final Integration & E2E)**:
  - Run full suite: `npm run test:all` and `npm run test:e2e`.
  - Target: **100% pass rate across all 162 test cases**.
