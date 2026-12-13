import type { NewsItem } from '../domain/news';

export interface NewsSource {
  load(): Promise<readonly NewsItem[]>;
}

export class StaticNewsSource implements NewsSource {
  constructor(private readonly items: readonly NewsItem[]) {}

  load(): Promise<readonly NewsItem[]> {
    return Promise.resolve(this.items);
  }
}
