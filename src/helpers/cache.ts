type Entry<T> = {
  value: T;
  storedAt: number;
};

export class TtlCache<T> {
  private entries: Map<string, Entry<T>> = new Map();

  constructor(private freshMs: number = 30_000, private staleMs: number = 3_600_000) {}

  public set(key: string, value: T): void {
    this.entries.set(key, {value, storedAt: Date.now()});
  }

  public get(key: string): T|undefined {
    const entry = this.entries.get(key);

    return entry && Date.now() - entry.storedAt <= this.freshMs ? entry.value : undefined;
  }

  public getStale(key: string): T|undefined {
    const entry = this.entries.get(key);

    if (!entry) {
      return undefined;
    }
    if (Date.now() - entry.storedAt > this.staleMs) {
      this.entries.delete(key);

      return undefined;
    }

    return entry.value;
  }
}
