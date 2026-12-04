// These adapters accept only inert, structured-cloneable snapshot DTOs.
export class MemorySubscriptions {
  #rows;

  constructor(rows) {
    this.#rows = new Map(rows.map(row => [row.id, structuredClone(row)]));
  }

  async load(id) {
    if (!this.#rows.has(id)) throw new Error('subscription not found');
    return structuredClone(this.#rows.get(id));
  }

  async save(snapshot) { this.#rows.set(snapshot.id, structuredClone(snapshot)); }
}

export class RecordingNotifier {
  #messages = [];

  async send(snapshot) { this.#messages.push(structuredClone(snapshot)); }

  messages() { return structuredClone(this.#messages); }
}
