import * as THREE from 'three';
import { EventBus } from '../core/EventBus';

export interface GhostControlsOptions {
  baseSpeed?: number;
  sprintSpeed?: number;
  verticalSpeed?: number;
  damping?: number;
  mouseSensitivity?: number;
  minAltitude?: number;
  maxAltitude?: number;
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export class GhostControls {
  private camera: THREE.PerspectiveCamera;
  private domElement: HTMLElement;
  private eventBus: EventBus;

  // Configuration
  private baseSpeed: number;
  private sprintSpeed: number;
  private verticalSpeed: number;
  private damping: number;
  private mouseSensitivity: number;
  private minAltitude: number;
  private maxAltitude: number;
  private bounds: { minX: number; maxX: number; minZ: number; maxZ: number };

  // State flags
  private _isLocked: boolean = false;
  private enabled: boolean = true;
  private isPointerLockSuppressed: boolean = false;

  // Euler orientation
  private pitch: number = 0; // Local X rotation (radians)
  private yaw: number = 0;   // World Y rotation (radians)
  private readonly MAX_PITCH: number = (89 * Math.PI) / 180; // ~1.5533 rad

  // Motion vectors
  private velocity: THREE.Vector3 = new THREE.Vector3();
  private targetVelocity: THREE.Vector3 = new THREE.Vector3();
  private forwardVector: THREE.Vector3 = new THREE.Vector3();
  private rightVector: THREE.Vector3 = new THREE.Vector3();
  private moveDirection: THREE.Vector3 = new THREE.Vector3();

  // Key tracking
  private keys: Record<string, boolean> = {
    KeyW: false,
    KeyS: false,
    KeyA: false,
    KeyD: false,
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    Space: false,
    ShiftLeft: false,
    ShiftRight: false,
    KeyC: false,
    KeyQ: false,
  };

  // Bound listeners
  private onKeyDownBound = this.onKeyDown.bind(this);
  private onKeyUpBound = this.onKeyUp.bind(this);
  private onMouseMoveBound = this.onMouseMove.bind(this);
  private onCanvasClickBound = this.onCanvasClick.bind(this);
  private onPointerLockChangeBound = this.onPointerLockChange.bind(this);
  private onWindowBlurBound = this.onWindowBlur.bind(this);

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    eventBus: EventBus,
    options: GhostControlsOptions = {}
  ) {
    this.camera = camera;
    this.domElement = domElement;
    this.eventBus = eventBus;

    this.baseSpeed = options.baseSpeed ?? 14.0;
    this.sprintSpeed = options.sprintSpeed ?? 28.0;
    this.verticalSpeed = options.verticalSpeed ?? 10.0;
    this.damping = options.damping ?? 12.0;
    this.mouseSensitivity = options.mouseSensitivity ?? 0.0022;
    this.minAltitude = options.minAltitude ?? 0.5;
    this.maxAltitude = options.maxAltitude ?? 60.0;
    this.bounds = options.bounds ?? { minX: -75, maxX: 75, minZ: -75, maxZ: 75 };

    // Initial camera Euler synchronization
    this.syncEulerFromCamera();

    // Attach event listeners
    this.attachEventListeners();
    this.setupEventBusSubscriptions();
  }

  private attachEventListeners(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    document.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.domElement.addEventListener('click', this.onCanvasClickBound);
  }

  private setupEventBusSubscriptions(): void {
    this.eventBus.on('modal:opened', () => {
      this.isPointerLockSuppressed = true;
      this.enabled = false;
      this.unlock();
      this.resetVelocity();
      this.resetKeys();
    });

    this.eventBus.on('modal:closed', () => {
      this.isPointerLockSuppressed = false;
      this.enabled = true;
    });

    this.eventBus.on('chat:focus', () => {
      this.isPointerLockSuppressed = true;
      this.enabled = false;
      this.unlock();
      this.resetVelocity();
      this.resetKeys();
    });

    this.eventBus.on('chat:blur', () => {
      this.isPointerLockSuppressed = false;
      this.enabled = true;
    });
  }

  private syncEulerFromCamera(): void {
    const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.pitch = Math.max(-this.MAX_PITCH, Math.min(this.MAX_PITCH, euler.x));
    this.yaw = euler.y;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private onCanvasClick(): void {
    if (!this._isLocked && this.enabled && !this.isPointerLockSuppressed) {
      this.lock();
    }
  }

  public lock(): void {
    if (this.isPointerLockSuppressed) return;
    this._isLocked = true;
    this.eventBus.emit('pointerlock:changed', { isLocked: true });
    this.eventBus.emit('controls:lock', { isLocked: true });
    try {
      if (this.domElement && typeof this.domElement.requestPointerLock === 'function') {
        this.domElement.requestPointerLock();
      }
    } catch {
      // Browser pointer lock denial fallback
    }
  }

  public unlock(): void {
    if (typeof document !== 'undefined' && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
    this._isLocked = false;
    this.eventBus.emit('pointerlock:changed', { isLocked: false });
    this.eventBus.emit('controls:lock', { isLocked: false });
  }

  private onPointerLockChange(): void {
    if (typeof document === 'undefined') return;
    const locked = document.pointerLockElement === this.domElement;
    if (this._isLocked !== locked) {
      this._isLocked = locked;
      this.eventBus.emit('pointerlock:changed', { isLocked: this._isLocked });
      this.eventBus.emit('controls:lock', { isLocked: this._isLocked });
    }
  }

  private onMouseMove(event: MouseEvent): void {
    if (!this._isLocked || !this.enabled) return;

    const movementX = event.movementX || 0;
    const movementY = event.movementY || 0;

    this.yaw -= movementX * this.mouseSensitivity;
    this.pitch -= movementY * this.mouseSensitivity;

    // Strict clamp preventing gimbal lock
    this.pitch = Math.max(-this.MAX_PITCH, Math.min(this.MAX_PITCH, this.pitch));

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.code in this.keys) {
      if (!this.enabled) return;
      this.keys[event.code] = true;

      // Prevent scrolling while pointer is locked
      if (this._isLocked && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    if (event.code in this.keys) {
      this.keys[event.code] = false;
    }
  }

  private onWindowBlur(): void {
    this.resetKeys();
    this.resetVelocity();
  }

  public resetKeys(): void {
    for (const key of Object.keys(this.keys)) {
      this.keys[key] = false;
    }
  }

  public resetVelocity(): void {
    this.velocity.set(0, 0, 0);
    this.targetVelocity.set(0, 0, 0);
  }

  /**
   * Main per-frame update loop called from requestAnimationFrame
   * @param delta Seconds elapsed since previous frame
   */
  public update(delta: number): void {
    const dt = Math.min(delta, 0.1); // Delta clamping

    if (!this.enabled) {
      const decay = 1.0 - Math.exp(-this.damping * dt);
      this.velocity.lerp(new THREE.Vector3(0, 0, 0), decay);
      return;
    }

    // Compute decoupled horizontal forward and right vectors from yaw
    this.forwardVector.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.rightVector.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // Calculate horizontal input direction
    this.moveDirection.set(0, 0, 0);
    if (this.keys.KeyW || this.keys.ArrowUp) this.moveDirection.add(this.forwardVector);
    if (this.keys.KeyS || this.keys.ArrowDown) this.moveDirection.sub(this.forwardVector);
    if (this.keys.KeyD || this.keys.ArrowRight) this.moveDirection.add(this.rightVector);
    if (this.keys.KeyA || this.keys.ArrowLeft) this.moveDirection.sub(this.rightVector);

    if (this.moveDirection.lengthSq() > 0) {
      this.moveDirection.normalize();
    }

    // Vertical flight direction
    let verticalInput = 0;
    if (this.keys.Space) verticalInput += 1;
    if (this.keys.ShiftLeft || this.keys.KeyC || this.keys.KeyQ) verticalInput -= 1;

    // Speed calculation (sprint via ShiftRight)
    const currentSpeed = (this.keys.ShiftRight && !this.keys.ShiftLeft) ? this.sprintSpeed : this.baseSpeed;

    // Formulate target velocity
    this.targetVelocity.set(
      this.moveDirection.x * currentSpeed,
      verticalInput * this.verticalSpeed,
      this.moveDirection.z * currentSpeed
    );

    // Framerate-independent exponential smoothing
    const blend = 1.0 - Math.exp(-this.damping * dt);
    this.velocity.lerp(this.targetVelocity, blend);

    // Integrate position (Zero-collision wall clipping)
    this.camera.position.addScaledVector(this.velocity, dt);

    // Elevation safety clamp
    this.camera.position.y = Math.max(this.minAltitude, Math.min(this.maxAltitude, this.camera.position.y));

    // Perimeter boundary clamp
    this.camera.position.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.camera.position.x));
    this.camera.position.z = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, this.camera.position.z));
  }

  public teleportTo(x: number, y: number, z: number, yaw?: number, pitch?: number): void {
    this.camera.position.set(x, y, z);
    if (yaw !== undefined || pitch !== undefined) {
      this.setRotation(pitch ?? this.pitch, yaw ?? this.yaw);
    }
    this.resetVelocity();
  }

  // Getter / Setter utilities for automation & tests
  public getPitch(): number { return this.pitch; }
  public getYaw(): number { return this.yaw; }
  public setRotation(pitch: number, yaw: number): void {
    this.pitch = Math.max(-this.MAX_PITCH, Math.min(this.MAX_PITCH, pitch));
    this.yaw = yaw;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  public getVelocity(): THREE.Vector3 { return this.velocity.clone(); }
  public setVelocity(v: THREE.Vector3): void { this.velocity.copy(v); }
  public isLocked(): boolean { return this._isLocked; }
  public isPointerLocked(): boolean { return this._isLocked; }
  public setEnabled(enabled: boolean): void { this.enabled = enabled; }
  public isEnabled(): boolean { return this.enabled; }
  public setKey(code: string, pressed: boolean): void {
    this.keys[code] = pressed;
  }

  public setSprinting(sprint: boolean): void {
    this.keys.ShiftRight = sprint;
  }

  public isSprinting(): boolean {
    return this.keys.ShiftRight && !this.keys.ShiftLeft;
  }

  public destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    document.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.domElement.removeEventListener('click', this.onCanvasClickBound);
  }
}
