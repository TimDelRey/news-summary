import { describe, expect, it } from 'vitest';
import { isValidDate } from '../domain/dates';
import { INTEREST_TOPICS } from '../domain/profile';
import readme from '../../README.md?raw';
import { HIDE_STEP, INTEREST_BONUS } from '../domain/news';
import { NEWS_ITEMS } from './news';

describe('NEWS_ITEMS structure (E1-FR7 AC-1, E1-BR3)', () => {
  it('has 10 to 15 items', () => {
    expect(NEWS_ITEMS.length).toBeGreaterThanOrEqual(10);
    expect(NEWS_ITEMS.length).toBeLessThanOrEqual(15);
  });
  it('has unique ids and urls', () => {
    expect(new Set(NEWS_ITEMS.map((n) => n.id)).size).toBe(NEWS_ITEMS.length);
    expect(new Set(NEWS_ITEMS.map((n) => n.url)).size).toBe(NEWS_ITEMS.length);
  });
  it('has https urls to the original and https images', () => {
    for (const n of NEWS_ITEMS) {
      expect(n.url.startsWith('https://'), n.id).toBe(true);
      expect(new URL(n.url).pathname.length, n.id).toBeGreaterThan(1);
      if (n.imageUrl) expect(n.imageUrl.startsWith('https://'), n.id).toBe(true);
    }
  });
  it('has non-empty title and source, valid dates and tags from INTEREST_TOPICS', () => {
    for (const n of NEWS_ITEMS) {
      expect(n.title.trim(), n.id).not.toBe('');
      expect(n.source.trim(), n.id).not.toBe('');
      expect(isValidDate(n.publishedAt), n.id).toBe(true);
      expect(n.tags.length, n.id).toBeGreaterThan(0);
      for (const t of n.tags) expect(INTEREST_TOPICS, n.id).toContain(t);
    }
  });
  it('covers every interest topic at least once', () => {
    for (const topic of INTEREST_TOPICS) expect(NEWS_ITEMS.some((n) => n.tags.includes(topic)), topic).toBe(true);
  });
  it('has at least one item without an image to exercise the placeholder', () => {
    expect(NEWS_ITEMS.some((n) => !n.imageUrl)).toBe(true);
  });
});

describe('README (T10)', () => {
  it('has the required sections', () => {
    for (const heading of [
      'Сигналы адаптации',
      'Начальные веса',
      'Правило изменения весов',
      'Ограничения',
      'Происхождение набора новостей',
      'Где хранится состояние и как его сбросить',
      'Отступление от vision',
    ]) {
      expect(readme, heading).toContain(`## ${heading}`);
    }
  });
  it('states weights equal to the constants', () => {
    expect(readme).toContain(`**${INTEREST_BONUS}** (константа \`INTEREST_BONUS\`)`);
    expect(readme).toContain(`**${HIDE_STEP}** (константа \`HIDE_STEP\`)`);
    expect(readme).toContain('**0**');
  });
  it('mentions the storage key and the reset button', () => {
    expect(readme).toContain('personal-calendar:state');
    expect(readme).toContain('Сбросить адаптацию');
  });
});

describe('README WP-007: signals, fonts', () => {
  it('describes "Не интересно", the lower bound and the undo/reset', () => {
    expect(readme).toContain('«Не интересно»');
    expect(readme).toContain('нижний предел 0'.replace('нижний', 'Нижний'));
    expect(readme).toContain('Отменить');
    expect(readme).not.toContain('LIKE_STEP');
    expect(readme).not.toContain('Интересно»: новости');
  });
  it('records the font decision: system stack, no Google Fonts requests', () => {
    expect(readme).toContain('системный стек');
    expect(readme).toContain('Google Fonts');
    expect(readme).toContain('Внешних запросов за шрифтами нет');
  });
});

describe('README: rule, external services, API plan, ADR', () => {
  it('explains the once-a-day tarot rule', () => {
    expect(readme).toContain('## Расклад Таро: правило «один раз в день»');
    expect(readme).toContain('Новый расклад — раз в день.');
  });
  it('has the external services, real API and ADR sections', () => {
    for (const heading of ['Внешние сервисы', 'Как включить реальные API (пока не реализовано)', 'Ключевые решения (ADR)']) {
      expect(readme, heading).toContain(`## ${heading}`);
    }
    expect(readme).toContain('ADR-001');
    expect(readme).toContain('ADR-002');
    expect(readme).toContain('referrerpolicy="no-referrer"');
  });
});
