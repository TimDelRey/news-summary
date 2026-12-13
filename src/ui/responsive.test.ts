import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import styles from './styles.css?raw';

describe('responsive layout guard (vision.md, «Границы»: адаптивный интерфейс)', () => {
  it('declares the viewport meta tag', () => {
    expect(indexHtml).toContain('name="viewport"');
    expect(indexHtml).toContain('width=device-width');
  });
  it('has a fluid tile grid and breakpoints for tablet and phone', () => {
    expect(styles).toContain('repeat(auto-fit, minmax(320px, 1fr))');
    expect(styles).toContain('@media (max-width: 768px)');
    expect(styles).toContain('@media (max-width: 480px)');
  });
  it('keeps touch targets at least 44px on narrow screens', () => {
    expect(styles).toMatch(/@media \(max-width: 768px\)[\s\S]*min-height: 44px/);
  });
});
