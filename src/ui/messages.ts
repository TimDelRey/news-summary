import type { ErrorCode } from '../domain/errors';

export const MESSAGES: Record<ErrorCode, string> = {
  FUTURE_DATE: 'Дата рождения не может быть в будущем.',
  NONEXISTENT_DATE: 'Такой даты не существует.',
  EMPTY_TITLE: 'Название привычки обязательно.',
  FUTURE_DAY: 'Будущие дни отмечать нельзя.',
  NOT_SCHEDULED: 'На этот день привычка не запланирована.',
};

export const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

export const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
] as const;
