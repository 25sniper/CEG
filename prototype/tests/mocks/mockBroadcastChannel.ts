/**
 * In-memory BroadcastChannel mock for unit and integration testing.
 * Supports cross-instance pub/sub, message events, channel closing,
 * and localStorage StorageEvent fallback simulation.
 */

type MessageListener = (event: MessageEvent) => void;

class ChannelRegistry {
  private channels: Map<string, Set<MockBroadcastChannel>> = new Map();

  register(name: string, instance: MockBroadcastChannel): void {
    if (!this.channels.has(name)) {
      this.channels.set(name, new Set());
    }
    this.channels.get(name)!.add(instance);
  }

  unregister(name: string, instance: MockBroadcastChannel): void {
    const set = this.channels.get(name);
    if (set) {
      set.delete(instance);
      if (set.size === 0) {
        this.channels.delete(name);
      }
    }
  }

  dispatch(source: MockBroadcastChannel, data: any): void {
    const set = this.channels.get(source.name);
    if (!set) return;

    // Deep clone data to simulate structured clone algorithm
    const clonedData = JSON.parse(JSON.stringify(data));

    for (const channel of set) {
      if (channel !== source && !channel.isClosed) {
        const event = {
          data: clonedData,
          type: 'message',
          origin: 'http://localhost:5173',
          target: channel,
          currentTarget: channel,
        } as unknown as MessageEvent;

        // Async dispatch like browser BroadcastChannel
        queueMicrotask(() => {
          if (!channel.isClosed) {
            channel.onmessage?.(event);
            channel.dispatchToListeners(event);
          }
        });
      }
    }
  }

  clearAll(): void {
    this.channels.clear();
  }
}

const registry = new ChannelRegistry();

export class MockBroadcastChannel implements EventTarget {
  readonly name: string;
  public onmessage: MessageListener | null = null;
  public onmessageerror: ((event: MessageEvent) => void) | null = null;
  public isClosed = false;
  private listeners: Map<string, Set<EventListenerOrEventListenerObject>> = new Map();

  constructor(name: string) {
    if (!name) {
      throw new TypeError("Failed to construct 'BroadcastChannel': 1 argument required, but only 0 present.");
    }
    this.name = name;
    registry.register(name, this);
  }

  postMessage(message: any): void {
    if (this.isClosed) {
      throw new DOMException("Failed to execute 'postMessage' on 'BroadcastChannel': Channel is closed", 'InvalidStateError');
    }
    registry.dispatch(this, message);
  }

  close(): void {
    if (!this.isClosed) {
      this.isClosed = true;
      registry.unregister(this.name, this);
      this.listeners.clear();
    }
  }

  addEventListener(type: string, callback: EventListenerOrEventListenerObject | null): void {
    if (!callback) return;
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(callback);
  }

  removeEventListener(type: string, callback: EventListenerOrEventListenerObject | null): void {
    if (!callback) return;
    const set = this.listeners.get(type);
    if (set) {
      set.delete(callback);
    }
  }

  dispatchEvent(event: Event): boolean {
    this.dispatchToListeners(event as unknown as MessageEvent);
    return true;
  }

  dispatchToListeners(event: MessageEvent): void {
    const set = this.listeners.get('message');
    if (set) {
      for (const listener of set) {
        if (typeof listener === 'function') {
          listener(event);
        } else if (listener && typeof listener.handleEvent === 'function') {
          listener.handleEvent(event);
        }
      }
    }
  }
}

export function resetMockBroadcastChannels(): void {
  registry.clearAll();
}

/**
 * Simulates localStorage StorageEvent fallback for cross-tab sync
 */
export class StorageFallbackSimulator {
  private store: Map<string, string> = new Map();
  private listeners: Set<(event: { key: string; newValue: string | null; oldValue: string | null }) => void> = new Set();

  setItem(key: string, value: string): void {
    const oldValue = this.store.get(key) || null;
    this.store.set(key, value);
    for (const listener of this.listeners) {
      listener({ key, newValue: value, oldValue });
    }
  }

  getItem(key: string): string | null {
    return this.store.get(key) || null;
  }

  removeItem(key: string): void {
    const oldValue = this.store.get(key) || null;
    this.store.delete(key);
    for (const listener of this.listeners) {
      listener({ key, newValue: null, oldValue });
    }
  }

  clear(): void {
    this.store.clear();
  }

  subscribe(listener: (event: { key: string; newValue: string | null; oldValue: string | null }) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
