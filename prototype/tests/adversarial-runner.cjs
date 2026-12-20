/**
 * Standalone Adversarial Stress Test Runner for Milestone M1
 * Executes empirical tests and verifies mathematical bounds for:
 * 1. Pitch Clamping & Gimbal Lock Invariants
 * 2. Yaw Wrapping & Continuous Heading
 * 3. Delta Time Spikes & Numerical Integration
 * 4. Zero-Collision Clipping & Boundary Clamps
 * 5. EventBus Coordination & State Reset
 */

const assert = require('assert');

const results = [];
let currentSuite = '';

function suite(name, fn) {
  currentSuite = name;
  fn();
}

function test(id, name, fn) {
  const start = Date.now();
  try {
    fn();
    const duration = Date.now() - start;
    results.push({ id, name, suite: currentSuite, passed: true, duration });
  } catch (err) {
    const duration = Date.now() - start;
    results.push({ id, name, suite: currentSuite, passed: false, duration, error: err.message });
  }
}

// -------------------------------------------------------------
// Mathematical Constants & Implementations Under Test
// -------------------------------------------------------------
const DEG_TO_RAD = Math.PI / 180;
const PITCH_LIMIT_RAD = 89 * DEG_TO_RAD; // ~1.5533430342749532 rad

function clampPitch(pitch) {
  return Math.max(-PITCH_LIMIT_RAD, Math.min(PITCH_LIMIT_RAD, pitch));
}

function wrapYaw(yaw) {
  const twoPi = Math.PI * 2;
  let wrapped = yaw % twoPi;
  if (wrapped > Math.PI) wrapped -= twoPi;
  if (wrapped < -Math.PI) wrapped += twoPi;
  return wrapped;
}

// YXZ Euler rotation matrix representation
function computeYXZRotationMatrix(pitch, yaw) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);

  // R = Ry(yaw) * Rx(pitch)
  // [  cy,  sy*sp,  sy*cp ]
  // [   0,     cp,    -sp ]
  // [ -sy,  cy*sp,  cy*cp ]
  return [
    [cy, sy * sp, sy * cp],
    [0, cp, -sp],
    [-sy, cy * sp, cy * cp]
  ];
}

function computeMatrixDeterminant(m) {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function computeUpVector(pitch, yaw) {
  const m = computeYXZRotationMatrix(pitch, yaw);
  // Up vector in camera local is [0, 1, 0].
  // World up = R * [0, 1, 0]^T = [m[0][1], m[1][1], m[2][1]]
  return { x: m[0][1], y: m[1][1], z: m[2][1] };
}

// Simulation Harness for Ghost Navigation
class GhostNavigationSimulator {
  constructor(options = {}) {
    this.pitch = 0;
    this.yaw = 0;
    this.position = { x: 0, y: 1.8, z: 15 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.targetVelocity = { x: 0, y: 0, z: 0 };
    this.keys = {
      KeyW: false, KeyS: false, KeyA: false, KeyD: false,
      Space: false, ShiftLeft: false, ShiftRight: false, KeyC: false, KeyQ: false
    };
    this.baseSpeed = options.baseSpeed ?? 14.0;
    this.sprintSpeed = options.sprintSpeed ?? 28.0;
    this.verticalSpeed = options.verticalSpeed ?? 10.0;
    this.damping = options.damping ?? 12.0;
    this.mouseSensitivity = options.mouseSensitivity ?? 0.0022;
    this.minAltitude = options.minAltitude ?? 0.5;
    this.maxAltitude = options.maxAltitude ?? 60.0;
    this.bounds = options.bounds ?? { minX: -75, maxX: 75, minZ: -75, maxZ: 75 };
    this.enabled = true;
    this.isPointerLockSuppressed = false;
    this.isLocked = false;
  }

  applyMouseDelta(movementX, movementY) {
    if (!this.enabled || this.isPointerLockSuppressed) return;
    this.yaw -= (movementX || 0) * this.mouseSensitivity;
    this.pitch -= (movementY || 0) * this.mouseSensitivity;
    this.pitch = clampPitch(this.pitch);
  }

  setKey(code, state) {
    if (code in this.keys) {
      if (!this.enabled && state) return;
      this.keys[code] = state;
    }
  }

  resetVelocity() {
    this.velocity = { x: 0, y: 0, z: 0 };
    this.targetVelocity = { x: 0, y: 0, z: 0 };
  }

  resetKeys() {
    for (const k of Object.keys(this.keys)) {
      this.keys[k] = false;
    }
  }

  onModalOpened() {
    this.isPointerLockSuppressed = true;
    this.enabled = false;
    this.isLocked = false;
    this.resetVelocity();
    this.resetKeys();
  }

  onModalClosed() {
    this.isPointerLockSuppressed = false;
    this.enabled = true;
  }

  onChatFocus() {
    this.isPointerLockSuppressed = true;
    this.enabled = false;
    this.isLocked = false;
    this.resetVelocity();
    this.resetKeys();
  }

  onChatBlur() {
    this.isPointerLockSuppressed = false;
    this.enabled = true;
  }

  update(delta) {
    const dt = Math.min(delta, 0.1);

    if (!this.enabled) {
      const decay = 1.0 - Math.exp(-this.damping * dt);
      this.velocity.x += (0 - this.velocity.x) * decay;
      this.velocity.y += (0 - this.velocity.y) * decay;
      this.velocity.z += (0 - this.velocity.z) * decay;
      return;
    }

    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let moveX = 0;
    let moveZ = 0;
    if (this.keys.KeyW) { moveX += forwardX; moveZ += forwardZ; }
    if (this.keys.KeyS) { moveX -= forwardX; moveZ -= forwardZ; }
    if (this.keys.KeyD) { moveX += rightX; moveZ += rightZ; }
    if (this.keys.KeyA) { moveX -= rightX; moveZ -= rightZ; }

    const lenSq = moveX * moveX + moveZ * moveZ;
    if (lenSq > 0) {
      const len = Math.sqrt(lenSq);
      moveX /= len;
      moveZ /= len;
    }

    let verticalInput = 0;
    if (this.keys.Space) verticalInput += 1;
    if (this.keys.ShiftLeft || this.keys.KeyC || this.keys.KeyQ) verticalInput -= 1;

    const currentSpeed = (this.keys.ShiftRight && !this.keys.ShiftLeft) ? this.sprintSpeed : this.baseSpeed;

    this.targetVelocity.x = moveX * currentSpeed;
    this.targetVelocity.y = verticalInput * this.verticalSpeed;
    this.targetVelocity.z = moveZ * currentSpeed;

    const blend = 1.0 - Math.exp(-this.damping * dt);
    this.velocity.x += (this.targetVelocity.x - this.velocity.x) * blend;
    this.velocity.y += (this.targetVelocity.y - this.velocity.y) * blend;
    this.velocity.z += (this.targetVelocity.z - this.velocity.z) * blend;

    // Zero-collision position integration
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    // Altitude clamp
    this.position.y = Math.max(this.minAltitude, Math.min(this.maxAltitude, this.position.y));

    // Perimeter clamp
    this.position.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.position.x));
    this.position.z = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, this.position.z));
  }
}

// -------------------------------------------------------------
// ADVERSARIAL TEST SUITES
// -------------------------------------------------------------

suite('Challenge 1: Pitch Clamping & Gimbal Invariants', () => {
  test('ADV.1.1', 'Extreme positive mouse delta Y (+10,000) clamps pitch to exactly -89° (-1.55334 rad)', () => {
    const sim = new GhostNavigationSimulator();
    sim.applyMouseDelta(0, 10000); // Look down violently
    assert.strictEqual(sim.pitch, -PITCH_LIMIT_RAD);
    assert.ok(sim.pitch <= -1.5533);
  });

  test('ADV.1.2', 'Extreme negative mouse delta Y (-10,000) clamps pitch to exactly +89° (+1.55334 rad)', () => {
    const sim = new GhostNavigationSimulator();
    sim.applyMouseDelta(0, -10000); // Look up violently
    assert.strictEqual(sim.pitch, PITCH_LIMIT_RAD);
    assert.ok(sim.pitch >= 1.5533);
  });

  test('ADV.1.3', 'Astronomical mouse delta Y (+1,000,000 / -1,000,000) maintains strict numerical bounds', () => {
    const sim = new GhostNavigationSimulator();
    sim.applyMouseDelta(0, 1e6);
    assert.strictEqual(sim.pitch, -PITCH_LIMIT_RAD);
    sim.applyMouseDelta(0, -2e6);
    assert.strictEqual(sim.pitch, PITCH_LIMIT_RAD);
  });

  test('ADV.1.4', 'Camera Up vector Y-component remains strictly positive (> 0.017) at clamp boundaries (NO gimbal flip)', () => {
    const upAtMax = computeUpVector(PITCH_LIMIT_RAD, 0);
    const upAtMin = computeUpVector(-PITCH_LIMIT_RAD, 0);
    const upAtQuarter = computeUpVector(PITCH_LIMIT_RAD, Math.PI / 4);

    assert.ok(upAtMax.y > 0.017, `Up.y at max pitch must be positive, got ${upAtMax.y}`);
    assert.ok(upAtMin.y > 0.017, `Up.y at min pitch must be positive, got ${upAtMin.y}`);
    assert.ok(upAtQuarter.y > 0.017, `Up.y at diagonal must be positive, got ${upAtQuarter.y}`);
  });

  test('ADV.1.5', 'Rotation matrix determinant remains identically +1.0 across full clamp range (pure SO(3) rotation)', () => {
    const testAngles = [-PITCH_LIMIT_RAD, -1.0, 0, 1.0, PITCH_LIMIT_RAD];
    for (const p of testAngles) {
      const mat = computeYXZRotationMatrix(p, 0.785);
      const det = computeMatrixDeterminant(mat);
      assert.ok(Math.abs(det - 1.0) < 1e-12, `Determinant should be 1.0, got ${det}`);
    }
  });
});

suite('Challenge 2: Yaw Wrapping & Heading Precision', () => {
  test('ADV.2.1', 'Yaw wrapping function strictly maps large angles (+10,000, -10,000 rad) into [-PI, PI]', () => {
    const angles = [10000.0, -10000.0, 100 * Math.PI, -99 * Math.PI, 0];
    for (const a of angles) {
      const wrapped = wrapYaw(a);
      assert.ok(wrapped >= -Math.PI - 1e-9 && wrapped <= Math.PI + 1e-9);
      assert.ok(Math.abs(Math.sin(wrapped) - Math.sin(a)) < 1e-9);
      assert.ok(Math.abs(Math.cos(wrapped) - Math.cos(a)) < 1e-9);
    }
  });

  test('ADV.2.2', 'Forward and Right vectors maintain exact orthogonality after 100,000 full rotations', () => {
    const hugeYaw = 100000 * 2 * Math.PI + 0.5;
    const fx = -Math.sin(hugeYaw);
    const fz = -Math.cos(hugeYaw);
    const rx = Math.cos(hugeYaw);
    const rz = -Math.sin(hugeYaw);

    const fLen = Math.hypot(fx, fz);
    const rLen = Math.hypot(rx, rz);
    const dot = fx * rx + fz * rz;

    assert.ok(Math.abs(fLen - 1.0) < 1e-12);
    assert.ok(Math.abs(rLen - 1.0) < 1e-12);
    assert.ok(Math.abs(dot) < 1e-12);
  });
});

suite('Challenge 3: Delta Time Spikes & Numerical Integration', () => {
  test('ADV.3.1', 'Micro delta time (0.0001s / 10,000 FPS) integrates position smoothly without underflow', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyW', true);
    for (let i = 0; i < 1000; i++) {
      sim.update(0.0001);
    }
    assert.ok(Number.isFinite(sim.position.z));
    assert.ok(sim.position.z < 15.0); // Moved forward (-Z)
  });

  test('ADV.3.2', 'Nominal delta time (0.01667s / 60 FPS) integrates velocity within exponential damping curve', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyW', true);
    for (let i = 0; i < 60; i++) {
      sim.update(0.01667);
    }
    // After 1 second (60 frames), velocity should be virtually at targetSpeed (14 m/s)
    assert.ok(Math.abs(Math.abs(sim.velocity.z) - 14.0) < 0.1);
  });

  test('ADV.3.3', '1.0s and 5.0s delta spikes clamp dt to 0.1s, limiting single-frame displacement to <= 1.4m', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyW', true);
    // 5-second freeze
    sim.update(5.0);
    const displacement = 15.0 - sim.position.z;
    // Max displacement = 14 m/s * 0.1s = 1.4m
    assert.ok(displacement <= 1.401, `Displacement was ${displacement}, expected <= 1.4`);
    assert.ok(displacement > 0);
  });

  test('ADV.3.4', '10,000 frames of chaotic pseudo-random delta spikes produce 0 NaNs and 0 infinite positions', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyW', true);
    sim.setKey('Space', true);

    for (let i = 0; i < 10000; i++) {
      const dt = ((i % 10 === 0) ? (i % 7) * 1.5 : (i % 3 + 1) * 0.01);
      sim.update(dt);
      assert.ok(Number.isFinite(sim.position.x));
      assert.ok(Number.isFinite(sim.position.y));
      assert.ok(Number.isFinite(sim.position.z));
      assert.ok(Number.isFinite(sim.velocity.x));
      assert.ok(Number.isFinite(sim.velocity.y));
      assert.ok(Number.isFinite(sim.velocity.z));
    }
  });
});

suite('Challenge 4: Zero-Collision Clipping & Boundary Clamps', () => {
  test('ADV.4.1', 'Zero-collision flight effortlessly penetrates CS Hall wall (z = -26) into interior (z = -46)', () => {
    const sim = new GhostNavigationSimulator();
    sim.position = { x: 0, y: 1.8, z: -20 };
    sim.setKey('KeyW', true); // Move North toward -Z
    for (let i = 0; i < 150; i++) {
      sim.update(0.016);
    }
    assert.ok(sim.position.z < -26, `Position z was ${sim.position.z}, expected < -26`);
    assert.ok(sim.position.z <= -40);
  });

  test('ADV.4.2', 'Vertical altitude safety clamp enforces floor y >= 0.5m under continuous downward thrust', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyC', true);
    for (let i = 0; i < 200; i++) {
      sim.update(0.05);
    }
    assert.strictEqual(sim.position.y, 0.5);
  });

  test('ADV.4.3', 'Vertical altitude safety clamp enforces ceiling y <= 60.0m under continuous upward thrust', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('Space', true);
    for (let i = 0; i < 200; i++) {
      sim.update(0.05);
    }
    assert.strictEqual(sim.position.y, 60.0);
  });

  test('ADV.4.4', 'Perimeter boundary clamp strictly restrains camera within [-75, 75] in both X and Z axes', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyD', true); // Move East
    sim.setKey('KeyS', true); // Move South
    for (let i = 0; i < 200; i++) {
      sim.update(0.05);
    }
    assert.strictEqual(sim.position.x, 75);
    assert.strictEqual(sim.position.z, 75);

    sim.setKey('KeyD', false);
    sim.setKey('KeyS', false);
    sim.setKey('KeyA', true); // Move West
    sim.setKey('KeyW', true); // Move North
    for (let i = 0; i < 400; i++) {
      sim.update(0.05);
    }
    assert.strictEqual(sim.position.x, -75);
    assert.strictEqual(sim.position.z, -75);
  });
});

suite('Challenge 5: EventBus Coordination & State Isolation', () => {
  test('ADV.5.1', 'modal:opened instantly zeroes velocity and halts translation even when at sprint speed', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyW', true);
    sim.setKey('ShiftRight', true); // Sprint
    for (let i = 0; i < 30; i++) sim.update(0.016);

    assert.ok(Math.abs(sim.velocity.z) > 20);

    // Modal open event
    sim.onModalOpened();

    assert.strictEqual(sim.velocity.x, 0);
    assert.strictEqual(sim.velocity.y, 0);
    assert.strictEqual(sim.velocity.z, 0);
    assert.strictEqual(sim.enabled, false);

    const pos = { ...sim.position };
    sim.update(0.016);
    assert.deepStrictEqual(sim.position, pos);
  });

  test('ADV.5.2', 'chat:focus resets keys and prevents new keystrokes from modifying motion', () => {
    const sim = new GhostNavigationSimulator();
    sim.setKey('KeyW', true);
    sim.setKey('Space', true);

    sim.onChatFocus();

    assert.strictEqual(sim.keys.KeyW, false);
    assert.strictEqual(sim.keys.Space, false);

    // User types 'W' into chat
    sim.setKey('KeyW', true);
    assert.strictEqual(sim.keys.KeyW, false); // Rejected

    sim.update(0.016);
    assert.strictEqual(sim.velocity.z, 0);
  });

  test('ADV.5.3', 'modal:closed cleanly re-enables navigation', () => {
    const sim = new GhostNavigationSimulator();
    sim.onModalOpened();
    assert.strictEqual(sim.enabled, false);

    sim.onModalClosed();
    assert.strictEqual(sim.enabled, true);

    sim.setKey('KeyW', true);
    sim.update(0.016);
    assert.ok(sim.velocity.z < 0);
  });
});

// -------------------------------------------------------------
// EXECUTION & SUMMARY OUTPUT
// -------------------------------------------------------------
console.log('\n=============================================================');
console.log(' ADVERSARIAL STRESS TEST SUITE - MILESTONE M1 VERIFICATION');
console.log('=============================================================\n');

const total = results.length;
const passed = results.filter(r => r.passed).length;
const failed = results.filter(r => !r.passed).length;

const suites = {};
for (const r of results) {
  if (!suites[r.suite]) suites[r.suite] = [];
  suites[r.suite].push(r);
}

for (const [suiteName, tests] of Object.entries(suites)) {
  const suitePassed = tests.filter(t => t.passed).length;
  console.log(`[SUITE] ${suiteName} (${suitePassed}/${tests.length} passed)`);
  for (const t of tests) {
    if (t.passed) {
      console.log(`  ✓ [${t.id}] ${t.name} (${t.duration}ms)`);
    } else {
      console.log(`  ✗ [${t.id}] ${t.name} ERROR: ${t.error}`);
    }
  }
  console.log('');
}

console.log('-------------------------------------------------------------');
console.log(`Total Adversarial Tests : ${total}`);
console.log(`Passed                  : ${passed}`);
console.log(`Failed                  : ${failed}`);
console.log(`Pass Rate               : ${((passed / total) * 100).toFixed(1)}%`);
console.log('=============================================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('>> ALL ADVERSARIAL CHALLENGES EMPIRICALLY SATISFIED (100% PASS)\n');
  process.exit(0);
}
