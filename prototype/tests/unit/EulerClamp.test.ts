import { describe, it, expect } from 'vitest';

/**
 * Euler Angles, Pitch Clamping, and Ghost Navigation Controls Unit Tests
 * Covers F4 (First-Person Ghost Navigation)
 * Authoritative source: PROJECT.md § Architecture (Ghost Navigation) & § Feature Inventory F4
 */

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

export const PITCH_LIMIT_DEG = 89;
export const PITCH_LIMIT_RAD = PITCH_LIMIT_DEG * DEG_TO_RAD; // ~1.553343034 rad

export interface CameraOrientation {
  pitch: number; // Rotation around X-axis (elevation look up/down)
  yaw: number;   // Rotation around Y-axis (heading left/right)
}

export interface NavigationState {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  orientation: CameraOrientation;
  normalSpeed: number;  // 14 m/s
  sprintSpeed: number;  // 28 m/s
  sensitivity: number;  // 0.002 rad/pixel
  isSprinting: boolean;
}

export function createInitialNavigationState(): NavigationState {
  return {
    position: { x: 0, y: 1.8, z: 15 },
    velocity: { x: 0, y: 0, z: 0 },
    orientation: { pitch: 0, yaw: 0 },
    normalSpeed: 14.0,
    sprintSpeed: 28.0,
    sensitivity: 0.002,
    isSprinting: false,
  };
}

export function clampPitch(pitch: number): number {
  return Math.max(-PITCH_LIMIT_RAD, Math.min(PITCH_LIMIT_RAD, pitch));
}

export function wrapYaw(yaw: number): number {
  const twoPi = Math.PI * 2;
  let wrapped = yaw % twoPi;
  if (wrapped > Math.PI) wrapped -= twoPi;
  if (wrapped < -Math.PI) wrapped += twoPi;
  return wrapped;
}

export function applyMouseLook(
  orientation: CameraOrientation,
  movementX: number,
  movementY: number,
  sensitivity = 0.002
): CameraOrientation {
  const newPitch = clampPitch(orientation.pitch - movementY * sensitivity);
  const newYaw = wrapYaw(orientation.yaw - movementX * sensitivity);
  return { pitch: newPitch, yaw: newYaw };
}

export interface KeyInputs {
  forward?: boolean;  // W
  backward?: boolean; // S
  left?: boolean;     // A
  right?: boolean;    // D
  up?: boolean;       // Space
  down?: boolean;     // Shift
}

export function computeMovementVelocity(
  inputs: KeyInputs,
  yaw: number,
  speed: number
): { x: number; y: number; z: number } {
  let moveX = 0;
  let moveZ = 0;
  let moveY = 0;

  if (inputs.forward) moveZ -= 1;
  if (inputs.backward) moveZ += 1;
  if (inputs.left) moveX -= 1;
  if (inputs.right) moveX += 1;
  if (inputs.up) moveY += 1;
  if (inputs.down) moveY -= 1;

  // Horizontal input normalization
  const horizontalLen = Math.hypot(moveX, moveZ);
  let dirX = 0;
  let dirZ = 0;
  if (horizontalLen > 0) {
    dirX = moveX / horizontalLen;
    dirZ = moveZ / horizontalLen;
  }

  // Rotate heading by yaw
  // Camera forward (-Z) transformed by yaw:
  // vx = dirX * cos(yaw) + dirZ * sin(yaw)
  // vz = -dirX * sin(yaw) + dirZ * cos(yaw)
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);

  const worldVx = (dirX * cosYaw + dirZ * sinYaw) * speed;
  const worldVz = (-dirX * sinYaw + dirZ * cosYaw) * speed;
  const worldVy = moveY * speed;

  return { x: worldVx, y: worldVy, z: worldVz };
}

export function integrateNavigationStep(
  state: NavigationState,
  inputs: KeyInputs,
  deltaTimeSec: number
): NavigationState {
  // Clamp delta time to max 0.1s to prevent teleportation on tab freeze/lag spike
  const dt = Math.min(deltaTimeSec, 0.1);
  const currentSpeed = state.isSprinting ? state.sprintSpeed : state.normalSpeed;
  const targetVelocity = computeMovementVelocity(inputs, state.orientation.yaw, currentSpeed);

  const newPosition = {
    x: state.position.x + targetVelocity.x * dt,
    y: state.position.y + targetVelocity.y * dt,
    z: state.position.z + targetVelocity.z * dt,
  };

  return {
    ...state,
    position: newPosition,
    velocity: targetVelocity,
  };
}

describe('Euler Clamping & Ghost Controls Navigation', () => {
  // Tier 1: Feature Coverage (F4)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F4.1: Pitch clamp strictly enforces [-89°, +89°] range in radians', () => {
      expect(clampPitch(0)).toBe(0);
      expect(clampPitch(PITCH_LIMIT_RAD)).toBeCloseTo(PITCH_LIMIT_RAD, 5);
      expect(clampPitch(-PITCH_LIMIT_RAD)).toBeCloseTo(-PITCH_LIMIT_RAD, 5);

      // Overshoot beyond +89 degrees
      const overshootUp = 90 * DEG_TO_RAD;
      expect(clampPitch(overshootUp)).toBeCloseTo(PITCH_LIMIT_RAD, 5);

      // Overshoot below -89 degrees
      const overshootDown = -95 * DEG_TO_RAD;
      expect(clampPitch(overshootDown)).toBeCloseTo(-PITCH_LIMIT_RAD, 5);
    });

    it('T1.F4.2: Mouse look updates pitch and yaw proportionally to sensitivity', () => {
      const initial: CameraOrientation = { pitch: 0, yaw: 0 };
      // Move mouse down (movementY = 100) -> Pitch tilts down (negative)
      const afterLook = applyMouseLook(initial, 50, 100, 0.002);
      expect(afterLook.pitch).toBeCloseTo(-0.2, 4);
      expect(afterLook.yaw).toBeCloseTo(-0.1, 4);
    });

    it('T1.F4.3: WASD movement translates along camera heading vector', () => {
      const state = createInitialNavigationState(); // yaw = 0, looking facing North (-Z)
      const inputs: KeyInputs = { forward: true };
      const updated = integrateNavigationStep(state, inputs, 1.0); // 1 sec at 14 m/s

      expect(updated.position.x).toBeCloseTo(0, 3);
      expect(updated.position.y).toBeCloseTo(1.8, 3); // Eye level unchanged
      expect(updated.position.z).toBeCloseTo(15 - 14, 3); // Forward along -Z
    });

    it('T1.F4.4: Vertical elevation: Space moves up (+Y) and Shift moves down (-Y)', () => {
      const state = createInitialNavigationState();
      
      const upState = integrateNavigationStep(state, { up: true }, 0.5);
      expect(upState.position.y).toBeCloseTo(1.8 + 7.0, 3);

      const downState = integrateNavigationStep(state, { down: true }, 0.5);
      expect(downState.position.y).toBeCloseTo(1.8 - 7.0, 3);
    });

    it('T1.F4.5: Sprint modifier doubles translation velocity', () => {
      const state = createInitialNavigationState();
      const normal = integrateNavigationStep(state, { forward: true }, 1.0);

      const sprintState = { ...state, isSprinting: true };
      const sprinting = integrateNavigationStep(sprintState, { forward: true }, 1.0);

      const normalDist = Math.abs(normal.position.z - state.position.z);
      const sprintDist = Math.abs(sprinting.position.z - state.position.z);

      expect(normalDist).toBeCloseTo(14.0, 2);
      expect(sprintDist).toBeCloseTo(28.0, 2);
      expect(sprintDist).toBeCloseTo(normalDist * 2, 2);
    });
  });

  // Tier 2: Boundary & Corner Cases (F4)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F4.b1: Delta time is clamped to <= 0.1s to prevent teleportation on lag spikes', () => {
      const state = createInitialNavigationState();
      // Massive 5-second frame spike (e.g. background tab)
      const spiked = integrateNavigationStep(state, { forward: true }, 5.0);
      const dist = Math.abs(spiked.position.z - state.position.z);
      
      // Should be clamped to 0.1s * 14 m/s = 1.4m, NOT 70m!
      expect(dist).toBeCloseTo(1.4, 2);
    });

    it('T2.F4.b2: Opposing simultaneous key inputs cancel to zero velocity', () => {
      const state = createInitialNavigationState();
      // Press W and S simultaneously
      const forwardBackward = integrateNavigationStep(state, { forward: true, backward: true }, 1.0);
      expect(forwardBackward.velocity.z).toBe(0);
      expect(forwardBackward.position.z).toBe(state.position.z);

      // Press A and D simultaneously
      const leftRight = integrateNavigationStep(state, { left: true, right: true }, 1.0);
      expect(leftRight.velocity.x).toBe(0);
      expect(leftRight.position.x).toBe(state.position.x);

      // Press Space and Shift simultaneously
      const upDown = integrateNavigationStep(state, { up: true, down: true }, 1.0);
      expect(upDown.velocity.y).toBe(0);
      expect(upDown.position.y).toBe(state.position.y);
    });

    it('T2.F4.b3: Diagonal movement is normalized (no speed cheat)', () => {
      const state = createInitialNavigationState();
      const diagonal = integrateNavigationStep(state, { forward: true, right: true }, 1.0);
      const horizontalSpeed = Math.hypot(diagonal.velocity.x, diagonal.velocity.z);
      
      // Horizontal speed must equal normalSpeed (14 m/s), NOT 14 * sqrt(2) (~19.8 m/s)
      expect(horizontalSpeed).toBeCloseTo(14.0, 3);
    });

    it('T2.F4.b4: Extreme mouse input (+100,000 pixels) clamps safely without NaN or infinite pitch', () => {
      const orientation: CameraOrientation = { pitch: 0, yaw: 0 };
      const extremeLook = applyMouseLook(orientation, 50000, -100000, 0.002);

      expect(extremeLook.pitch).toBeCloseTo(PITCH_LIMIT_RAD, 5);
      expect(Number.isFinite(extremeLook.pitch)).toBe(true);
      expect(Number.isFinite(extremeLook.yaw)).toBe(true);
      expect(Math.abs(extremeLook.yaw)).toBeLessThanOrEqual(Math.PI);
    });

    it('T2.F4.b5: Yaw wraps continuously around [-PI, PI] without discontinuity jumps', () => {
      // Rotate 370 degrees (slightly more than full circle)
      const yaw370 = wrapYaw(370 * DEG_TO_RAD);
      expect(yaw370).toBeCloseTo(10 * DEG_TO_RAD, 4);

      // Rotate -370 degrees
      const yawNeg370 = wrapYaw(-370 * DEG_TO_RAD);
      expect(yawNeg370).toBeCloseTo(-10 * DEG_TO_RAD, 4);
    });

    it('T2.F4.b6: Inactive inputs produce zero velocity and stationary position', () => {
      const state = createInitialNavigationState();
      const idle = integrateNavigationStep(state, {}, 1.0);
      expect(idle.velocity).toEqual({ x: 0, y: 0, z: 0 });
      expect(idle.position).toEqual(state.position);
    });
  });
});
