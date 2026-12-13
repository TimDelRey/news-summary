import { horoscopeLabelVisible } from '../domain/entertainment';
import { horoscopeState } from '../domain/horoscope';
import type { Store } from '../state/store';
import { entertainmentBadge } from './entertainmentBadge';
import { h, mount } from './dom';

export function renderHoroscopeTile(container: HTMLElement, store: Store): void {
  const render = () => {
    const { state, selectedDay } = store.getView();
    const view = horoscopeState(state.profile?.birthDate, selectedDay);
    const title = h('h2', {}, 'Гороскоп и установка', ' ', horoscopeLabelVisible(view.kind) ? entertainmentBadge() : null);

    if (view.kind === 'no-profile') {
      mount(container, title, h('p', { className: 'empty', 'data-test': 'horoscope-no-profile' }, 'Укажите дату рождения в профиле, чтобы увидеть гороскоп и установку.'));
      return;
    }
    mount(
      container,
      title,
      h('p', { className: 'sign', 'data-test': 'horoscope-sign' }, `${view.sign}, ${selectedDay}`),
      h('h3', {}, 'Гороскоп'),
      h('p', { 'data-test': 'horoscope-text' }, view.horoscope),
      h('h3', {}, 'Установка дня'),
      h('p', { 'data-test': 'install-text' }, view.install),
    );
  };

  render();
  store.subscribe(render);
}
