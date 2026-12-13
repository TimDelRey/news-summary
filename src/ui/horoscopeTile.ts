import { formatHumanDate } from '../domain/dates';
import { horoscopeLabelVisible, installLabelVisible } from '../domain/entertainment';
import { horoscopeState } from '../domain/horoscope';
import type { Store } from '../state/store';
import { entertainmentBadge } from './entertainmentBadge';
import { h, mount } from './dom';

export function renderHoroscopeTile(container: HTMLElement, store: Store): void {
  const render = () => {
    const { state, selectedDay } = store.getView();
    const view = horoscopeState(state.profile?.birthDate, selectedDay);
    const ready = view.kind === 'ready';

    const readings = h('div', { className: 'reading-text' },
      h('h4', {}, 'Гороскоп', ' ', horoscopeLabelVisible() ? entertainmentBadge() : null),
      ready ? h('p', { 'data-test': 'horoscope-text' }, view.horoscope) : null,
      h('h4', {}, 'Установка дня', ' ', installLabelVisible() ? entertainmentBadge() : null),
      ready
        ? h('p', { 'data-test': 'install-text' }, view.install)
        : h('p', { className: 'empty', 'data-test': 'install-no-profile' }, 'Укажите дату рождения в профиле.'));
    mount(container, h('h3', { className: 'tile-title' }, 'Гороскоп и установка'),
      ready ? h('p', { className: 'sign', 'data-test': 'horoscope-sign' }, `${view.sign} · ${formatHumanDate(selectedDay)}`) : null,
      readings);
  };

  render();
  store.subscribe(render);
}
