// Minimal typed pub/sub: realtime events are dispatched by `type` to subscribers.
export class EventBus {
  #handlers = new Map();

  on(type, handler) {
    if (!this.#handlers.has(type)) this.#handlers.set(type, new Set());
    this.#handlers.get(type).add(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    this.#handlers.get(type)?.delete(handler);
  }

  emit(type, payload) {
    // Copy so handlers can unsubscribe while being called
    [...(this.#handlers.get(type) ?? [])].forEach((handler) => {
      try {
        handler(payload);
      } catch (error) {
        console.error(`Realtime handler for "${type}" failed`, error);
      }
    });
  }

  clear() {
    this.#handlers.clear();
  }
}
