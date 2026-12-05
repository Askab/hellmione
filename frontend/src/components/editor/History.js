// Undo/redo for the editor: snapshots of { html, start, end } (selection as offsets).
// Typing within `mergeMs` of the previous change is merged into one undo step.

export class History {
  #undo = [];
  #redo = [];
  #current;
  #lastChange = 0;
  #lastWasTyping = false;

  constructor(initial, { limit = 100, mergeMs = 1000, now = () => Date.now() } = {}) {
    this.#current = initial;
    this.limit = limit;
    this.mergeMs = mergeMs;
    this.now = now;
  }

  get current() {
    return this.#current;
  }

  // Record the state after a change
  push(snapshot, { typing = false } = {}) {
    if (snapshot.html === this.#current.html) {
      this.#current = snapshot;
      return;
    }

    const time = this.now();
    const merge = typing && this.#lastWasTyping && time - this.#lastChange < this.mergeMs;

    if (!merge) {
      this.#undo.push(this.#current);
      if (this.#undo.length > this.limit) this.#undo.shift();
    }

    this.#current = snapshot;
    this.#redo = [];
    this.#lastChange = time;
    this.#lastWasTyping = typing;
  }

  undo() {
    if (!this.#undo.length) return null;
    this.#redo.push(this.#current);
    this.#current = this.#undo.pop();
    this.#lastWasTyping = false;
    return this.#current;
  }

  redo() {
    if (!this.#redo.length) return null;
    this.#undo.push(this.#current);
    this.#current = this.#redo.pop();
    this.#lastWasTyping = false;
    return this.#current;
  }

  reset(snapshot) {
    this.#undo = [];
    this.#redo = [];
    this.#current = snapshot;
    this.#lastWasTyping = false;
  }
}
