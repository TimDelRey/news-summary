export type ErrorCode =
  | 'FUTURE_DATE'
  | 'NONEXISTENT_DATE'
  | 'EMPTY_TITLE'
  | 'FUTURE_DAY'
  | 'NOT_SCHEDULED'
  | 'TAROT_FUTURE_DAY'
  | 'TAROT_PAST_DAY'
  | 'TAROT_SPREAD_COMPLETE';

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: ErrorCode };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = <T = never>(error: ErrorCode): Result<T> => ({ ok: false, error });
