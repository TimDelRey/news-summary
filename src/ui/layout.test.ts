import { describe, expect, it } from 'vitest';
import mainSource from '../main.ts?raw';
import profileSource from './profileTile.ts?raw';
import habitsSource from './habitsTile.ts?raw';
import newsSource from './newsTile.ts?raw';

describe('dashboard landmarks', () => {
  it('exposes the daily workspace, news, entertainment and profile dialog', () => {
    expect(mainSource).toContain("id: 'day'");
    expect(mainSource).toContain("id: 'news'");
    expect(mainSource).toContain("id: 'rest'");
    expect(mainSource).toContain("h('dialog'");
    expect(mainSource).toContain("tile(renderCalendarTile");
    expect(mainSource).toContain("tile(renderDayList");
  });
});

describe('collapsed forms and compact "why"', () => {
  it('the profile form is rendered only after the edit link is clicked', () => {
    expect(profileSource).toContain("'Изменить профиль'");
    expect(profileSource).toContain('editing ? form : null');
    expect(profileSource).toContain("className: 'profile-summary chips'");
  });
  it('the habit form is rendered only after "+ Добавить привычку"', () => {
    expect(habitsSource).toContain("'+ Добавить привычку'");
    expect(habitsSource).toContain('adding ? form : null');
  });
  it('opens ranking reasons on demand', () => {
    expect(newsSource).toContain("h('p', { className: 'why', 'data-test': 'news-why' }, reasons.join(' '))");
    expect(newsSource).toContain("className: 'why-details'");
  });
});
