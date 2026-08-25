export class SlidingWindowRateLimit {
  private hits: number[] = [];

  constructor(private limit: number, private windowMs: number = 60_000) {}

  public canRequest(): boolean {
    this.prune();

    return this.hits.length < this.limit;
  }

  public makeRequest(): void {
    this.prune();
    this.hits.push(Date.now());
  }

  private prune(): void {
    const cutOff = Date.now() - this.windowMs;
    this.hits = this.hits.filter(hit => hit > cutOff);
  }
}
