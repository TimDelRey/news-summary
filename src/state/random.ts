import type { Random } from '../domain/random';

export class SystemRandom implements Random {
  d10(): number {
    return Math.floor(Math.random() * 10);
  }
}

export class SequenceRandom implements Random {
  private index = 0;

  constructor(private readonly values: readonly number[]) {}

  d10(): number {
    const value = this.values[this.index];
    if (value === undefined) throw new Error('SequenceRandom exhausted');
    this.index += 1;
    return value;
  }
}
