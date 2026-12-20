# E2E Test Infra: Campus Digital Twin 3D Web Prototype

## Test Philosophy
- Opaque-box, requirement-driven. Derives strictly from `ORIGINAL_REQUEST.md`.
- No dependency on implementation design internals.
- Methodology: Category-Partition + Boundary Value Analysis + Pairwise Combinatorial Testing + Real-World Workload Testing.

## Feature Inventory & Test Mapping
| # | Feature | Source (requirement) | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
|---|---|---|:---:|:---:|:---:|:---:|
| F1 | Scaffolding & Build Pipeline | ORIGINAL_REQUEST.md:9-11 | 5 | 5 | ✓ | ✓ |
| F2 | 3D Campus Scene Layout | ORIGINAL_REQUEST.md:15-16 | 5 | 5 | ✓ | ✓ |
| F3 | Procedural Mesh & Batching | ORIGINAL_REQUEST.md:26-27 | 5 | 5 | ✓ | ✓ |
| F4 | First-Person Ghost Navigation | ORIGINAL_REQUEST.md:17 | 5 | 5 | ✓ | ✓ |
| F5 | Ghost Clip & Spatial Zones | ORIGINAL_REQUEST.md:17 | 5 | 5 | ✓ | ✓ |
| F6 | Interactive 3D Info-Nodes | ORIGINAL_REQUEST.md:19-20 | 5 | 5 | ✓ | ✓ |
| F7 | Dual-Mode Raycasting | ORIGINAL_REQUEST.md:20, 28 | 5 | 5 | ✓ | ✓ |
| F8 | Department Info Modal Dialog | ORIGINAL_REQUEST.md:20, 28 | 5 | 5 | ✓ | ✓ |
| F9 | Pointer Lock & UI State Coordination | ORIGINAL_REQUEST.md:17, 28 | 5 | 5 | ✓ | ✓ |
| F10 | Real-Time Serverless Text Chat | ORIGINAL_REQUEST.md:22-23, 29 | 5 | 5 | ✓ | ✓ |
| F11 | Interactive Chat UI Widget | ORIGINAL_REQUEST.md:23, 29 | 5 | 5 | ✓ | ✓ |
| F12 | Performance Telemetry & Diagnostics | ORIGINAL_REQUEST.md:26-27 | 5 | 5 | ✓ | ✓ |
| F13 | Acceptance Criteria Verification | ORIGINAL_REQUEST.md:25-30 | 5 | 5 | ✓ | ✓ |

## Test Architecture
- **Test Runner (CI/Automated)**: Vitest for fast unit/integration domain tests; Playwright with headless Chromium WebGL software rasterizer for multi-page cross-tab testing.
- **Embedded Diagnostic Runner**: `src/test-harness.ts` available via `?test=true` or `Ctrl+Shift+T` directly in any browser for zero-dependency end-user/auditor verification.
- **Pass/Fail Semantics**: Exit code 0 on test runners; 100% test pass rate required; zero runtime exceptions; strictly meeting all acceptance thresholds (<10s load, >=30 FPS).
- **Directory Layout**:
  - `tests/unit/`: Unit tests (coordinate math, Euler angles, event bus, chat service, department data).
  - `tests/e2e/`: Automated E2E tests (page load, FPS measurement, navigation tour, modal raycast picking, cross-tab BroadcastChannel chat).

## Real-World Application Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|---|---|---|
| 1 | Campus Tour & Info Discovery: Prospective student enters Centennial Plaza, navigates through Computer Science Hall, clicks info-node, inspects department details, closes modal, and flies through Arts Pavilion. | F1, F2, F4, F5, F6, F7, F8, F9 | High |
| 2 | Multi-User Collaborative Chat & Exploration: Two users in separate browser tabs join campus simultaneously, exchange real-time chat messages while navigating between buildings, observing immediate message synchronization. | F1, F2, F4, F10, F11 | High |

## Coverage Thresholds
- **Tier 1 (Feature Coverage)**: ≥5 tests per feature (≥65 test cases).
- **Tier 2 (Boundary & Corner Cases)**: ≥5 tests per feature (≥65 test cases).
- **Tier 3 (Cross-Feature Combinations)**: Pairwise coverage of major feature interactions (≥15 test cases).
- **Tier 4 (Real-World Application Scenarios)**: Realistic student/visitor workflows (≥5 test cases).
- **Total Minimum**: ≥150 test cases across unit, integration, diagnostic, and E2E suites.
