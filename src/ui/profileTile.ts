import { ageInFullYears, INTEREST_TOPICS, zodiacSign } from '../domain/profile';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { MESSAGES } from './messages';

export function renderProfileTile(container: HTMLElement, store: Store): void {
  let message = '';
  let editing = false;
  let justOpened = false;
  let snapshot = store.getView().state.profile;

  const render = () => {
    const { state, today } = store.getView();
    const profile = state.profile;

    const summary = profile
      ? h(
          'div',
          { className: 'profile-summary chips' },
          h('span', { className: 'chip', 'data-test': 'age' }, `Возраст: ${ageInFullYears(profile.birthDate, today)}`),
          h('span', { className: 'chip', 'data-test': 'zodiac' }, `Знак зодиака: ${zodiacSign(profile.birthDate)}`),
          h(
            'span',
            { className: 'chip', 'data-test': 'interests' },
            `Интересы: ${profile.interests.length ? profile.interests.join(', ') : 'не выбраны'}`,
          ),
        )
      : h('p', { className: 'empty', 'data-test': 'profile-empty' }, 'Заполните профиль: укажите дату рождения и интересы.');

    const dateInput = h('input', { type: 'date', name: 'birthDate', max: today, value: profile?.birthDate ?? '' });
    const checks = INTEREST_TOPICS.map((topic) => {
      const box = h('input', { type: 'checkbox', name: 'interest', value: topic, checked: !!profile?.interests.includes(topic) });
      return h('label', { className: 'check' }, box, topic);
    });
    const error = h('p', { className: 'error', role: 'alert' }, message);

    const form = h(
      'form',
      { novalidate: true },
      h('label', { className: 'field' }, 'Дата рождения', dateInput),
      h('fieldset', {}, h('legend', {}, 'Интересы'), ...checks),
      h('button', { type: 'submit', className: 'primary' }, 'Сохранить профиль'),
      error,
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const interests = [...form.querySelectorAll<HTMLInputElement>('input[name=interest]:checked')].map((i) => i.value);
      editing = false;
      const result = store.saveProfile(dateInput.value, interests);
      if (!result.ok) {
        editing = true;
        message = MESSAGES[result.error];
        error.textContent = message;
      } else {
        message = '';
      }
    });

    const toggle = h(
      'button',
      { type: 'button', className: 'link-button', 'aria-expanded': String(editing), 'data-test': 'profile-edit-toggle' },
      editing ? 'Свернуть' : profile ? 'Изменить профиль' : 'Заполнить профиль',
    );
    toggle.addEventListener('click', () => {
      editing = !editing;
      justOpened = editing;
      render();
    });

    mount(container, h('h2', { className: 'tile-title', id: 'profile-title' }, 'Профиль'), summary, toggle, editing ? form : null);
    if (justOpened) {
      dateInput.focus();
      justOpened = false;
    }
  };

  render();
  store.subscribe(() => {
    const profile = store.getView().state.profile;
    if (profile === snapshot) return;
    snapshot = profile;
    render();
    container.querySelector('button')?.focus();
  });
}
