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

    mount(
      container,
      h('h2', {}, 'Гороскоп и установка'),
      ready ? h('p', { className: 'sign', 'data-test': 'horoscope-sign' }, `${view.sign}, ${selectedDay}`) : null,
      h('h3', {}, 'Гороскоп', ' ', horoscopeLabelVisible() ? entertainmentBadge() : null),
      ready
        ? h('p', { 'data-test': 'horoscope-text' }, view.horoscope)
        : h('p', { className: 'empty', 'data-test': 'horoscope-no-profile' }, 'Укажите дату рождения в профиле, чтобы увидеть гороскоп и установку.'),
      h('h3', {}, 'Установка дня', ' ', installLabelVisible() ? entertainmentBadge() : null),
      ready
        ? h('p', { 'data-test': 'install-text' }, view.install)
        : h('p', { className: 'empty', 'data-test': 'install-no-profile' }, 'Установка дня появится после указания даты рождения.'),
    );
  };

  render();
  store.subscribe(render);
}
