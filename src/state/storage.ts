import type { DashboardTile } from '../domain/dashboardLayout';
import type { LocalDate } from '../domain/dates';
import type { Habit, Mark } from '../domain/habits';
import type { Spread } from '../domain/tarot';

export interface Profile {
  birthDate: LocalDate;
  interests: string[];
}

export interface AppState {
  profile?: Profile;
  habits: Habit[];
  marks: Mark[];
  spreads?: Spread[];
  hiddenNews?: string[];
  hiddenNewsTopics?: Record<string, string[]>;
  tileLayout?: DashboardTile[];
}

export interface StoragePort {
  load(): AppState;
  save(state: AppState): void;
}

export function emptyState(): AppState {
  return { habits: [], marks: [] };
}

export class InMemoryStorage implements StoragePort {
  private snapshot: string | null = null;

  constructor(initial?: AppState) {
    if (initial) this.save(initial);
  }

  load(): AppState {
    return this.snapshot === null ? emptyState() : (JSON.parse(this.snapshot) as AppState);
  }

  save(state: AppState): void {
    this.snapshot = JSON.stringify(state);
  }
}
