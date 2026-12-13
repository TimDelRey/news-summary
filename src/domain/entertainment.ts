export const ENTERTAINMENT_LABEL = 'Развлекательный контент';

export function horoscopeLabelVisible(kind: 'no-profile' | 'ready'): boolean {
  return kind === 'ready';
}

export function tarotLabelVisible(): boolean {
  return true;
}

export const TAROT_RULE_HINT = 'Новый расклад — раз в день.';
