import { formatDate, type LocalDate } from '../domain/dates';

export interface Clock {
  today(): LocalDate;
}

export class SystemClock implements Clock {
  today(): LocalDate {
    const now = new Date();
    return formatDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  }
}

export class FixedClock implements Clock {
  constructor(private current: LocalDate) {}
  today(): LocalDate {
    return this.current;
  }
  set(date: LocalDate): void {
    this.current = date;
  }
}
