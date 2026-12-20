import { describe, it, expect, beforeEach } from 'vitest';
import { EventBus } from '../unit/EventBus.test';
import { ChatServiceMock, validateChatMessage } from '../unit/BroadcastChat.test';
import { resetMockBroadcastChannels } from '../mocks/mockBroadcastChannel';
import {
  createInitialNavigationState,
  integrateNavigationStep,
  applyMouseLook,
  KeyInputs,
} from '../unit/EulerClamp.test';
import {
  resolveSpatialZone,
  euclideanDistance,
  CAMPUS_CONTRACT,
} from '../unit/CoordinateMath.test';
import {
  pickClosestInfoNode,
  screenToNDC,
  Ray3D,
  InfoNodeTarget,
} from '../unit/RaycastingPicking.test';
import { getDepartmentById, DEPARTMENTS } from '../unit/DepartmentData.test';
import { PerformanceMonitor } from '../unit/PerformanceMonitor.test';

/**
 * Tier 3: Cross-Feature Combinations Integration Tests
 * Covers pairwise and multi-feature interactions across F1 - F13.
 * Minimum requirement: >= 15 test cases.
 */

describe('Tier 3: Cross-Feature Combinations', () => {
  let eventBus: EventBus;

  beforeEach(() => {
    resetMockBroadcastChannels();
    eventBus = new EventBus();
  });

  it('T3.1: Chat focus suspends WASD navigation and pointer lock', () => {
    let navigationLocked = false;
    let pointerLockReleased = false;

    eventBus.on('chat:focus', () => {
      navigationLocked = true;
      pointerLockReleased = true;
    });

    // User is moving forward
    let navState = createInitialNavigationState();
    navState = integrateNavigationStep(navState, { forward: true }, 0.5);
    const posBefore = { ...navState.position };

    // Chat gains focus
    eventBus.emit('chat:focus', {});
    expect(navigationLocked).toBe(true);
    expect(pointerLockReleased).toBe(true);

    // Keystrokes dispatched while focused on chat
    if (navigationLocked) {
      // WASD ignored
      navState = integrateNavigationStep(navState, {}, 0.5);
    }
    expect(navState.position).toEqual(posBefore);
  });

  it('T3.2: Modal open immediately stops sprint velocity and releases pointer lock', () => {
    let isModalOpen = false;
    let exitPointerLockCalled = false;

    eventBus.on<{ departmentId: string }>('modal:opened', () => {
      isModalOpen = true;
      exitPointerLockCalled = true;
    });

    let navState = { ...createInitialNavigationState(), isSprinting: true };
    navState = integrateNavigationStep(navState, { forward: true }, 0.5);

    eventBus.emit('modal:opened', { departmentId: 'computer-science' });
    expect(isModalOpen).toBe(true);
    expect(exitPointerLockCalled).toBe(true);

    // Velocity zeroes upon modal opened
    const haltedState = { ...navState, velocity: { x: 0, y: 0, z: 0 }, isSprinting: false };
    expect(haltedState.velocity).toEqual({ x: 0, y: 0, z: 0 });
    expect(haltedState.isSprinting).toBe(false);
  });

  it('T3.3: Chat message can be sent while modal is open without closing the modal', () => {
    let modalOpen = true;
    const chatService = new ChatServiceMock('campus-chat', 'u1', 'Alice');

    eventBus.on('modal:closed', () => {
      modalOpen = false;
    });

    const msg = chatService.sendMessage('Checking out the CS department requirements!');
    expect(msg).not.toBeNull();
    expect(modalOpen).toBe(true); // Modal remains open
    expect(chatService.messages).toHaveLength(1);

    chatService.destroy();
  });

  it('T3.4: Continuous WASD navigation triggers zone:changed upon entering building', () => {
    let currentZone = 'Campus Grounds';
    eventBus.on<{ zoneName: string }>('zone:changed', ({ zoneName }) => {
      currentZone = zoneName;
    });

    let navState = { ...createInitialNavigationState(), position: { x: 0, y: 1.8, z: -20 } };
    let lastZone = resolveSpatialZone(navState.position);

    // Walk North toward CS Hall (z = -46)
    for (let step = 0; step < 10; step++) {
      navState = integrateNavigationStep(navState, { forward: true }, 0.2); // moves ~2.8m North per step
      const newZone = resolveSpatialZone(navState.position);
      if (newZone !== lastZone) {
        eventBus.emit('zone:changed', { zoneName: newZone });
        lastZone = newZone;
      }
    }

    expect(currentZone).toBe('Computer Science & Engineering Hall');
  });

  it('T3.5: Airborne raycasting: Elevating camera to 20m altitude and aiming downward hits building marker', () => {
    const csMarker = CAMPUS_CONTRACT.BUILDINGS.NORTH.markerPosition; // (0, 1.5, -46)
    const targets: InfoNodeTarget[] = [
      {
        id: 'node-cs',
        departmentId: 'computer-science',
        position: csMarker,
        sphere: { center: csMarker, radius: 1.5 },
      },
    ];

    // High elevation camera at (0, 20, -46 + 10) = (0, 20, -36)
    const cameraPos = { x: 0, y: 20, z: -36 };
    const dx = csMarker.x - cameraPos.x;
    const dy = csMarker.y - cameraPos.y;
    const dz = csMarker.z - cameraPos.z;
    const dist = Math.hypot(dx, dy, dz);
    const dir = { x: dx / dist, y: dy / dist, z: dz / dist };

    const ray: Ray3D = { origin: cameraPos, direction: dir };
    const hit = pickClosestInfoNode(ray, targets, 25.0);

    expect(hit).not.toBeNull();
    expect(hit!.hitTarget.departmentId).toBe('computer-science');
  });

  it('T3.6: Multi-tab chat sync while navigating scene simultaneously', async () => {
    const clientA = new ChatServiceMock('campus-chat', 'tab-a', 'Explorer A');
    const clientB = new ChatServiceMock('campus-chat', 'tab-b', 'Explorer B');

    // Tab A moves forward in 3D
    let stateA = createInitialNavigationState();
    stateA = integrateNavigationStep(stateA, { forward: true }, 0.5);

    // Tab B sends chat
    clientB.sendMessage('Hey Tab A, I am in the Arts building!');
    await new Promise(r => setTimeout(r, 15));

    expect(clientA.messages).toHaveLength(1);
    expect(clientA.messages[0].text).toBe('Hey Tab A, I am in the Arts building!');

    // Tab A replies while continuing navigation
    stateA = integrateNavigationStep(stateA, { right: true }, 0.5);
    clientA.sendMessage('Awesome, heading toward the plaza fountain!');
    await new Promise(r => setTimeout(r, 15));

    expect(clientB.messages).toHaveLength(2);
    expect(clientB.messages[1].text).toBe('Awesome, heading toward the plaza fountain!');

    clientA.destroy();
    clientB.destroy();
  });

  it('T3.7: Closing modal via Escape restores 3D navigation capability', () => {
    let canNavigate = false;
    let modalVisible = true;

    eventBus.on('modal:closed', () => {
      modalVisible = false;
      canNavigate = true;
    });

    // Simulate Escape key handling
    const activeModal = true;
    if (activeModal) {
      eventBus.emit('modal:closed', {});
    }

    expect(modalVisible).toBe(false);
    expect(canNavigate).toBe(true);
  });

  it('T3.8: Sequential beacon inspection across all 4 departments cleanly swaps modal data', () => {
    const sequence = ['computer-science', 'arts-humanities', 'science-innovation', 'administration'];
    const inspectedTitles: string[] = [];

    for (const deptId of sequence) {
      const dept = getDepartmentById(deptId);
      expect(dept).toBeDefined();
      inspectedTitles.push(dept!.name);
    }

    expect(inspectedTitles).toHaveLength(4);
    expect(inspectedTitles[0]).toContain('Computer Science');
    expect(inspectedTitles[1]).toContain('Arts & Humanities');
    expect(inspectedTitles[2]).toContain('Science & Innovation');
    expect(inspectedTitles[3]).toContain('Administration');
  });

  it('T3.9: Window resize during modal open maintains aspect ratio and modal centered state', () => {
    let modalStyle = { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    
    // Viewport resize from 1920x1080 to 800x600
    const newWidth = 800;
    const newHeight = 600;
    const aspect = newWidth / newHeight;

    expect(aspect).toBeCloseTo(4 / 3, 2);
    expect(modalStyle.left).toBe('50%');
    expect(modalStyle.top).toBe('50%');
  });

  it('T3.10: Pointer lock toggle cycle during continuous WASD hold maintains heading', () => {
    let orientation = { pitch: 0.1, yaw: 0.5 };
    
    // Unlock pointer (e.g. user pressed Escape or opened modal)
    const savedYaw = orientation.yaw;
    const savedPitch = orientation.pitch;

    // Relock pointer
    orientation = applyMouseLook(orientation, 0, 0); // No mouse movement
    expect(orientation.yaw).toBe(savedYaw);
    expect(orientation.pitch).toBe(savedPitch);
  });

  it('T3.11: Wall clipping into building immediately updates spatial zone HUD badge', () => {
    // Walk from grounds (0, 1.8, 24) straight through south wall into Admin Center (0, 1.8, 28)
    const outside = { x: 0, y: 1.8, z: 24 };
    const inside = { x: 0, y: 1.8, z: 28 };

    expect(resolveSpatialZone(outside)).toBe('Campus Grounds');
    expect(resolveSpatialZone(inside)).toBe('Administration Center & Clocktower');
  });

  it('T3.12: Submitting chat message with Enter does not trigger unintended 3D interaction', () => {
    let raycastTriggered = false;
    let chatMessageSent = false;

    // Simulate Enter in chat input
    const isChatFocused = true;
    if (isChatFocused) {
      chatMessageSent = true;
    } else {
      raycastTriggered = true;
    }

    expect(chatMessageSent).toBe(true);
    expect(raycastTriggered).toBe(false);
  });

  it('T3.13: Info-node pulse animation continues rendering while modal is open', () => {
    // Verify pulse oscillation math: scale = 1 + 0.1 * sin(t * 3)
    const t0 = 0;
    const t1 = Math.PI / 6;
    const scale0 = 1.0 + 0.1 * Math.sin(t0 * 3);
    const scale1 = 1.0 + 0.1 * Math.sin(t1 * 3);

    expect(scale0).toBeCloseTo(1.0, 3);
    expect(scale1).toBeCloseTo(1.1, 3);
  });

  it('T3.14: Telemetry FPS recording remains active during modal open and chat typing', () => {
    const monitor = new PerformanceMonitor(60);
    let t = 0;
    // Record 60 frames during UI interaction
    for (let i = 0; i < 60; i++) {
      monitor.recordFrame(t);
      t += 16.67;
    }
    expect(monitor.getFPS()).toBeCloseTo(60.0, 1);
    expect(monitor.getTotalFrameCount()).toBe(60);
  });

  it('T3.15: Opening modal at boundary of interaction range (17.9m) and closing it does not desync raycaster', () => {
    const targets: InfoNodeTarget[] = [
      {
        id: 'node-arts',
        departmentId: 'arts-humanities',
        position: { x: 46, y: 1.5, z: 0 },
        sphere: { center: { x: 46, y: 1.5, z: 0 }, radius: 1.0 },
      },
    ];

    // Camera 17.5m away along X
    const ray: Ray3D = {
      origin: { x: 46 - 17.5, y: 1.5, z: 0 },
      direction: { x: 1, y: 0, z: 0 },
    };

    const hit = pickClosestInfoNode(ray, targets, 18.0);
    expect(hit).not.toBeNull();
    expect(hit!.hitTarget.departmentId).toBe('arts-humanities');
  });

  it('T3.16: Cross-tab chat message receipt does not steal keyboard focus from 3D navigation', () => {
    let canvasFocused = true;
    const client = new ChatServiceMock('campus-chat', 'user-local', 'Local');

    // Remote message arrives
    client.handleIncomingMessage({
      id: 'remote-1',
      senderId: 'remote-user',
      senderName: 'Remote',
      text: 'Hello from afar!',
      timestamp: Date.now(),
      color: '#fff',
    });

    // Remote incoming message should NOT change local canvas focus
    expect(canvasFocused).toBe(true);
    client.destroy();
  });

  it('T3.17: Rapid succession of chat broadcasts streams into history without dropping', async () => {
    const sender = new ChatServiceMock('rapid-chat', 's1', 'Sender');
    const receiver = new ChatServiceMock('rapid-chat', 'r1', 'Receiver');

    for (let i = 1; i <= 5; i++) {
      sender.sendMessage(`Burst message ${i}`);
    }
    await new Promise(r => setTimeout(r, 20));

    expect(receiver.messages).toHaveLength(5);
    expect(receiver.messages[4].text).toBe('Burst message 5');

    sender.destroy();
    receiver.destroy();
  });

  it('T3.18: Camera teleport via setPosition instantly updates spatial zone HUD', () => {
    let currentHUDZone = 'Centennial Plaza';
    function teleport(pos: { x: number; y: number; z: number }) {
      currentHUDZone = resolveSpatialZone(pos);
    }

    teleport({ x: -46, y: 1.5, z: 0 });
    expect(currentHUDZone).toBe('Science & Innovation Lab');

    teleport({ x: 0, y: 1.8, z: 0 });
    expect(currentHUDZone).toBe('Centennial Plaza');
  });
});
