/** Seeded RNG (mulberry32). Every random choice in the game goes through one of these, so games and combats replay exactly. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0 || 1; }
  get state() { return this.s; }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n: number): number { return Math.floor(this.next() * n); }
  pick<T>(a: readonly T[]): T | undefined { return a.length ? a[this.int(a.length)] : undefined; }
  chance(p: number): boolean { return this.next() < p; }
  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /** Picks up to n distinct items. */
  sample<T>(a: readonly T[], n: number): T[] { return this.shuffle([...a]).slice(0, n); }
  /** A child RNG with its own stream. */
  fork(): Rng { return new Rng((this.next() * 4294967296) >>> 0); }
}
