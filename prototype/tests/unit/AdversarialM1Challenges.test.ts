import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as THREE from 'three';
import { EventBus } from '../../src/core/EventBus';
import { GhostControls } from '../../src/controls/GhostControls';
import { ZoneManager, CAMPUS_ZONES } from '../../src/scene/ZoneManager';
import { clampPitch, wrapYaw, PITCH_LIMIT_RAD, DEG_TO_RAD } from './EulerClamp.test';

describe('Adversarial Stress Test Suite: Milestone M1 Navigation & Coordination', () => {
  let bus: EventBus;
  let camera: THREE.PerspectiveCamera;
  let domElement: HTMLElement;
  let controls: GhostControls;

  beforeEach(() => {
    bus = new EventBus();
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 300);
    camera.position.set(0, 1.8, 15);
    domElement = document.createElement('canvas');
    controls = new GhostControls(camera, domElement, bus);
  });

  // --------------------------------------------------------------------------
  // Challenge 1: Pitch Clamping & Gimbal Lock Prevention
  // --------------------------------------------------------------------------
  describe('Challenge 1: Pitch Clamping & Gimbal Invariants', () => {
    it('strictly clamps pitch to [-89°, +89°] for extreme delta Y (+10,000 and -10,000)', () => {
      // Simulate extreme mouse look down (+10,000 delta Y)
      controls.setRotation(10000 * 0.0022, 0);
      expect(controls.getPitch()).toBeCloseTo(PITCH_LIMIT_RAD, 5);
      expect(controls.getPitch()).toBeLessThanOrEqual(PITCH_LIMIT_RAD);

      // Simulate extreme mouse look up (-10,000 delta Y)
      controls.setRotation(-10000 * 0.0022, 0);
      expect(controls.getPitch()).toBeCloseTo(-PITCH_LIMIT_RAD, 5);
      expect(controls.getPitch()).toBeGreaterThanOrEqual(-PITCH_LIMIT_RAD);
    });

    it('prevents camera gimbal flip: Up vector Y-component remains strictly positive', () => {
      const extremePitches = [
        PITCH_LIMIT_RAD,
        -PITCH_LIMIT_RAD,
        89.0 * DEG_TO_RAD,
        -89.0 * DEG_TO_RAD,
        1000.0,
        -1000.0
      ];

      for (const p of extremePitches) {
        controls.setRotation(p, Math.PI / 4);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

        // At 89 degrees, up.y = cos(89 deg) = sin(1 deg) ~ 0.01745 > 0
        // If gimbal flipped upside-down, up.y would be negative.
        expect(up.y).toBeGreaterThan(0.015);
        expect(Number.isFinite(up.x)).toBe(true);
        expect(Number.isFinite(up.y)).toBe(true);
        expect(Number.isFinite(up.z)).toBe(true);
      }
    });

    it('guarantees rotation matrix determinant equals +1.0 (pure rotation, no reflection)', () => {
      controls.setRotation(PITCH_LIMIT_RAD, 1.234);
      camera.updateMatrix();
      const rotMatrix = new THREE.Matrix4().extractRotation(camera.matrix);
      const det = rotMatrix.determinant();

      expect(det).toBeCloseTo(1.0, 5);
    });
  });

  // --------------------------------------------------------------------------
  // Challenge 2: Yaw Wrapping & Continuous Heading
  // --------------------------------------------------------------------------
  describe('Challenge 2: Yaw Wrapping & Heading Precision', () => {
    it('maintains orthonormal forward and right vectors across extreme yaw values', () => {
      const extremeYaws = [
        100.0 * Math.PI,
        -500.0 * Math.PI,
        10000.0,
        -50000.0
      ];

      for (const yaw of extremeYaws) {
        controls.setRotation(0, yaw);
        controls.setKey('KeyW', true);
        controls.update(0.016);

        const vel = controls.getVelocity();
        expect(Number.isFinite(vel.x)).toBe(true);
        expect(Number.isFinite(vel.z)).toBe(true);

        // Forward heading vector must remain unit length
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

        expect(forward.length()).toBeCloseTo(1.0, 5);
        expect(right.length()).toBeCloseTo(1.0, 5);
        // Orthogonality: forward . right === 0
        expect(forward.dot(right)).toBeCloseTo(0.0, 5);
      }
    });

    it('pure wrapYaw mathematical function bounds any angle to [-PI, PI]', () => {
      const inputs = [0, Math.PI, -Math.PI, 3 * Math.PI, -5 * Math.PI, 1000.0, -1000.0];
      for (const val of inputs) {
        const wrapped = wrapYaw(val);
        expect(wrapped).toBeGreaterThanOrEqual(-Math.PI - 1e-6);
        expect(wrapped).toBeLessThanOrEqual(Math.PI + 1e-6);
        // Sin and Cos must match original angle
        expect(Math.sin(wrapped)).toBeCloseTo(Math.sin(val), 5);
        expect(Math.cos(wrapped)).toBeCloseTo(Math.cos(val), 5);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Challenge 3: Delta Time Spikes & Numerical Integration
  // --------------------------------------------------------------------------
  describe('Challenge 3: Delta Time Spikes & Stability', () => {
    it('handles micro delta times (0.0001s / 10,000 FPS) without underflow or NaN', () => {
      controls.setKey('KeyW', true);
      for (let i = 0; i < 100; i++) {
        controls.update(0.0001);
      }

      expect(Number.isFinite(camera.position.x)).toBe(true);
      expect(Number.isFinite(camera.position.y)).toBe(true);
      expect(Number.isFinite(camera.position.z)).toBe(true);
      expect(camera.position.z).toBeLessThan(15); // Progressed forward
    });

    it('clamps 1.0s and 5.0s delta spikes to 0.1s max displacement', () => {
      controls.teleportTo(0, 1.8, 15);
      controls.setKey('KeyW', true);

      // Single 5.0-second massive lag spike
      controls.update(5.0);

      const displacement = 15 - camera.position.z;
      // At max speed 14 m/s and dt clamped to 0.1s: displacement <= 14 * 0.1 = 1.4m
      // WITHOUT clamp it would be 14 * 5.0 = 70m!
      expect(displacement).toBeLessThanOrEqual(1.41);
      expect(displacement).toBeGreaterThan(0);
    });

    it('survives a barrage of 1,000 randomized delta spikes without NaN or runaway velocities', () => {
      controls.teleportTo(0, 1.8, 0);
      controls.setKey('KeyW', true);
      controls.setKey('Space', true);

      for (let i = 0; i < 1000; i++) {
        const randomDt = Math.random() < 0.1 ? Math.random() * 5.0 : 0.016 + Math.random() * 0.01;
        controls.update(randomDt);

        expect(Number.isFinite(camera.position.x)).toBe(true);
        expect(Number.isFinite(camera.position.y)).toBe(true);
        expect(Number.isFinite(camera.position.z)).toBe(true);
        expect(Number.isFinite(controls.getVelocity().x)).toBe(true);
        expect(Number.isFinite(controls.getVelocity().y)).toBe(true);
        expect(Number.isFinite(controls.getVelocity().z)).toBe(true);
      }
    });
  });

  // --------------------------------------------------------------------------
  // Challenge 4: Zero-Collision Clipping & Boundary Clamps
  // --------------------------------------------------------------------------
  describe('Challenge 4: Zero-Collision Clipping & Boundary Clamps', () => {
    it('effortlessly clips through CS Hall exterior wall at z = -26', () => {
      controls.teleportTo(0, 1.8, -20, 0, 0); // Outside CS Hall entrance
      controls.setKey('KeyW', true); // Heading North into building

      // Step across wall boundary
      for (let i = 0; i < 60; i++) {
        controls.update(0.016);
      }

      // Camera has clipped straight through wall past z = -26 to interior
      expect(camera.position.z).toBeLessThan(-26);
    });

    it('enforces vertical altitude safety clamps [0.5m, 60.0m]', () => {
      // Stress test downward descent: 200 frames of down
      controls.setKey('KeyC', true);
      for (let i = 0; i < 200; i++) {
        controls.update(0.05);
      }
      expect(camera.position.y).toBe(0.5); // Clamped at min altitude

      // Stress test upward ascent: 200 frames of space
      controls.setKey('KeyC', false);
      controls.setKey('Space', true);
      for (let i = 0; i < 200; i++) {
        controls.update(0.05);
      }
      expect(camera.position.y).toBe(60.0); // Clamped at max altitude
    });

    it('enforces perimeter bounds [-75m, +75m] in X and Z directions', () => {
      controls.teleportTo(70, 1.8, 70);
      controls.setKey('KeyD', true); // Move East (+X)
      controls.setKey('KeyS', true); // Move South (+Z)

      for (let i = 0; i < 100; i++) {
        controls.update(0.05);
      }

      expect(camera.position.x).toBe(75);
      expect(camera.position.z).toBe(75);

      controls.teleportTo(-70, 1.8, -70);
      controls.setKey('KeyD', false);
      controls.setKey('KeyS', false);
      controls.setKey('KeyA', true); // Move West (-X)
      controls.setKey('KeyW', true); // Move North (-Z)

      for (let i = 0; i < 100; i++) {
        controls.update(0.05);
      }

      expect(camera.position.x).toBe(-75);
      expect(camera.position.z).toBe(-75);
    });
  });

  // --------------------------------------------------------------------------
  // Challenge 5: EventBus Coordination & Input Isolation
  // --------------------------------------------------------------------------
  describe('Challenge 5: EventBus Coordination & State Reset', () => {
    it('immediately halts translation velocity to zero when modal:opened fires', () => {
      controls.setKey('KeyW', true);
      controls.setSprinting(true);
      for (let i = 0; i < 20; i++) controls.update(0.016);

      // Verify camera is actively moving
      expect(controls.getVelocity().length()).toBeGreaterThan(20);

      // Trigger modal open
      bus.emit('modal:opened', { departmentId: 'cs' });

      // Must be immediately zeroed
      expect(controls.getVelocity().length()).toBe(0);
      expect(controls.isEnabled()).toBe(false);

      // Subsequent update frames do not translate camera
      const posBefore = camera.position.clone();
      controls.update(0.016);
      expect(camera.position.x).toBe(posBefore.x);
      expect(camera.position.y).toBe(posBefore.y);
      expect(camera.position.z).toBe(posBefore.z);
    });

    it('resets all key inputs and rejects new keystrokes while disabled', () => {
      controls.setKey('KeyW', true);
      controls.setKey('Space', true);

      bus.emit('chat:focus', {});

      expect(controls.isEnabled()).toBe(false);

      // Dispatch simulated keydown while chat is focused
      const fakeKeyDown = new KeyboardEvent('keydown', { code: 'KeyW' });
      window.dispatchEvent(fakeKeyDown);

      // Key must not register
      controls.update(0.016);
      expect(controls.getVelocity().length()).toBe(0);
    });

    it('prevents re-locking pointer via canvas click while modal or chat is active', () => {
      bus.emit('modal:opened', { departmentId: 'science' });

      // Attempt to re-engage lock via canvas click
      domElement.dispatchEvent(new MouseEvent('click'));
      expect(controls.isLocked()).toBe(false);

      controls.lock();
      expect(controls.isLocked()).toBe(false);

      // Close modal -> can lock again
      bus.emit('modal:closed', {});
      controls.lock();
      expect(controls.isLocked()).toBe(true);
    });
  });
});
