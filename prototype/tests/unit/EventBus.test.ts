import { describe, it, expect, vi } from 'vitest';

/**
 * EventBus & State Coordination Unit Tests
 * Covers F9 (Pointer Lock & UI State Coordination)
 * Authoritative source: PROJECT.md § 2. EventBus & State Coordination Contract
 */

export type EventHandler<T = any> = (payload: T) => void;

export class EventBus {
  private events: Map<string, Set<EventHandler>> = new Map();

  on<T = any>(event: string, handler: EventHandler<T>): () => void {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event)!.add(handler as EventHandler);
    return () => this.off(event, handler);
  }

  once<T = any>(event: string, handler: EventHandler<T>): () => void {
    const wrappedHandler: EventHandler<T> = (payload: T) => {
      this.off(event, wrappedHandler);
      handler(payload);
    };
    return this.on(event, wrappedHandler);
  }

  off<T = any>(event: string, handler: EventHandler<T>): void {
    const handlers = this.events.get(event);
    if (handlers) {
      handlers.delete(handler as EventHandler);
      if (handlers.size === 0) {
        this.events.delete(event);
      }
    }
  }

  emit<T = any>(event: string, payload?: T): void {
    const handlers = this.events.get(event);
    if (handlers) {
      // Create a shallow copy in case handlers unsubscribe during execution
      for (const handler of Array.from(handlers)) {
        try {
          handler(payload);
        } catch (err) {
          console.error(`[EventBus] Error in handler for event "${event}":`, err);
        }
      }
    }
  }

  listenerCount(event: string): number {
    return this.events.get(event)?.size ?? 0;
  }

  clear(): void {
    this.events.clear();
  }
}

describe('EventBus & State Coordination', () => {
  // Tier 1: Feature Coverage (F9)
  describe('Tier 1: Feature Coverage', () => {
    it('T1.F9.1: Registers listener and receives emitted event with payload', () => {
      const bus = new EventBus();
      const callback = vi.fn();

      bus.on('test:event', callback);
      bus.emit('test:event', { foo: 'bar' });

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith({ foo: 'bar' });
    });

    it('T1.F9.2: Contract: modal:opened event emits departmentId and triggers UI lock release', () => {
      const bus = new EventBus();
      let navigationDisabled = false;
      let exitPointerLockCalled = false;

      // Mock navigation coordinator subscribing to modal:opened
      bus.on<{ departmentId: string }>('modal:opened', (data) => {
        expect(data.departmentId).toBe('computer-science');
        navigationDisabled = true;
        exitPointerLockCalled = true;
      });

      bus.emit('modal:opened', { departmentId: 'computer-science' });
      expect(navigationDisabled).toBe(true);
      expect(exitPointerLockCalled).toBe(true);
    });

    it('T1.F9.3: Contract: modal:closed event restores navigation state', () => {
      const bus = new EventBus();
      let navigationActive = false;
      let reticleVisible = false;

      bus.on('modal:closed', () => {
        navigationActive = true;
        reticleVisible = true;
      });

      bus.emit('modal:closed', {});
      expect(navigationActive).toBe(true);
      expect(reticleVisible).toBe(true);
    });

    it('T1.F9.4: Contract: chat:focus suspends navigation; chat:blur resumes navigation', () => {
      const bus = new EventBus();
      let navSuspended = false;

      bus.on('chat:focus', () => {
        navSuspended = true;
      });
      bus.on('chat:blur', () => {
        navSuspended = false;
      });

      bus.emit('chat:focus', {});
      expect(navSuspended).toBe(true);

      bus.emit('chat:blur', {});
      expect(navSuspended).toBe(false);
    });

    it('T1.F9.5: Contract: zone:changed event broadcasts new spatial zone name to HUD', () => {
      const bus = new EventBus();
      let currentHUDZone = 'Centennial Plaza';

      bus.on<{ zoneName: string }>('zone:changed', ({ zoneName }) => {
        currentHUDZone = zoneName;
      });

      bus.emit('zone:changed', { zoneName: 'Computer Science & Engineering Hall' });
      expect(currentHUDZone).toBe('Computer Science & Engineering Hall');

      bus.emit('zone:changed', { zoneName: 'Arts & Humanities Pavilion' });
      expect(currentHUDZone).toBe('Arts & Humanities Pavilion');
    });
  });

  // Tier 2: Boundary & Corner Cases (F9)
  describe('Tier 2: Boundary & Corner Cases', () => {
    it('T2.F9.b1: Unsubscribe function successfully removes listener without side effects', () => {
      const bus = new EventBus();
      const fn = vi.fn();
      const unsubscribe = bus.on('ping', fn);

      bus.emit('ping', 1);
      expect(fn).toHaveBeenCalledTimes(1);

      unsubscribe();
      bus.emit('ping', 2);
      expect(fn).toHaveBeenCalledTimes(1); // Not called again
      expect(bus.listenerCount('ping')).toBe(0);
    });

    it('T2.F9.b2: once() listener executes only on first trigger and auto-unsubscribes', () => {
      const bus = new EventBus();
      const fn = vi.fn();

      bus.once('single-fire', fn);
      bus.emit('single-fire', 'first');
      bus.emit('single-fire', 'second');

      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith('first');
      expect(bus.listenerCount('single-fire')).toBe(0);
    });

    it('T2.F9.b3: Throwing error inside one handler does not prevent subsequent handlers from firing', () => {
      const bus = new EventBus();
      const faultyHandler = vi.fn(() => {
        throw new Error('Uncaught handler error');
      });
      const safeHandler = vi.fn();

      bus.on('error-test', faultyHandler);
      bus.on('error-test', safeHandler);

      expect(() => bus.emit('error-test', { ok: true })).not.toThrow();
      expect(faultyHandler).toHaveBeenCalledTimes(1);
      expect(safeHandler).toHaveBeenCalledTimes(1);
    });

    it('T2.F9.b4: Emitting events with no registered listeners is a safe no-op', () => {
      const bus = new EventBus();
      expect(() => bus.emit('unregistered:event', { any: 'data' })).not.toThrow();
      expect(bus.listenerCount('unregistered:event')).toBe(0);
    });

    it('T2.F9.b5: clear() removes all registered listeners across all event types', () => {
      const bus = new EventBus();
      bus.on('e1', vi.fn());
      bus.on('e2', vi.fn());
      bus.on('e3', vi.fn());

      expect(bus.listenerCount('e1')).toBe(1);
      bus.clear();
      expect(bus.listenerCount('e1')).toBe(0);
      expect(bus.listenerCount('e2')).toBe(0);
      expect(bus.listenerCount('e3')).toBe(0);
    });

    it('T2.F9.b6: Re-entrant emit inside listener handles execution safely', () => {
      const bus = new EventBus();
      const eventsSequence: string[] = [];

      bus.on('first', () => {
        eventsSequence.push('first');
        bus.emit('second', {});
      });

      bus.on('second', () => {
        eventsSequence.push('second');
      });

      bus.emit('first', {});
      expect(eventsSequence).toEqual(['first', 'second']);
    });
  });
});
