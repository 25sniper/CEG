import type { EventMap } from '../types';

export type EventHandler<T = any> = (payload: T) => void;

/**
 * Type-Safe Pub/Sub Event Bus for cross-component coordination.
 * Guarantees zero-coupling between 3D scene, controls, HUD, modals, and chat.
 */
export class EventBus {
  private events: Map<string, Set<EventHandler>> = new Map();

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   */
  public on<K extends keyof EventMap>(event: K, handler: EventHandler<EventMap[K]>): () => void;
  public on<T = any>(event: string, handler: EventHandler<T>): () => void;
  public on(event: string, handler: EventHandler<any>): () => void {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event)!.add(handler);
    return () => this.off(event, handler);
  }

  /**
   * Subscribe to an event for a single invocation only.
   */
  public once<K extends keyof EventMap>(event: K, handler: EventHandler<EventMap[K]>): () => void;
  public once<T = any>(event: string, handler: EventHandler<T>): () => void;
  public once(event: string, handler: EventHandler<any>): () => void {
    const wrappedHandler: EventHandler<any> = (payload: any) => {
      this.off(event, wrappedHandler);
      handler(payload);
    };
    return this.on(event, wrappedHandler);
  }

  /**
   * Unsubscribe a specific handler from an event.
   */
  public off<K extends keyof EventMap>(event: K, handler: EventHandler<EventMap[K]>): void;
  public off<T = any>(event: string, handler: EventHandler<T>): void;
  public off(event: string, handler: EventHandler<any>): void {
    const handlers = this.events.get(event);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.events.delete(event);
      }
    }
  }

  /**
   * Emit an event with payload. Includes exception isolation so an error in one listener
   * does not disrupt other subscribers or crash the render loop.
   */
  public emit<K extends keyof EventMap>(event: K, payload?: EventMap[K]): void;
  public emit<T = any>(event: string, payload?: T): void;
  public emit(event: string, payload?: any): void {
    const handlers = this.events.get(event);
    if (!handlers || handlers.size === 0) return;

    // Iterate over shallow copy to safely allow unsubscription during emit
    const handlerList = Array.from(handlers);
    for (const handler of handlerList) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[EventBus] Unhandled exception in listener for event "${event}":`, err);
      }
    }
  }

  /**
   * Returns count of active listeners for an event.
   */
  public listenerCount(event: string): number {
    return this.events.get(event)?.size ?? 0;
  }

  /**
   * Clear all registered listeners.
   */
  public clear(): void {
    this.events.clear();
  }
}

// Export singleton instance as default for direct application usage
export const eventBus = new EventBus();
