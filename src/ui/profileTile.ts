import { ageInFullYears, INTEREST_TOPICS, zodiacSign } from '../domain/profile';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { MESSAGES } from './messages';

export function renderProfileTile(container: HTMLElement, store: Store): void {
  let message = '';

  const render = () => {
    const { state, today } = store.getView();
    const profile = state.profile;

    const summary = profile
      ? h(
          'div',
          { className: 'profile-summary' },
          h('p', { 'data-test': 'age' }, `Возраст: ${ageInFullYears(profile.birthDate, today)}`),
          h('p', { 'data-test': 'zodiac' }, `Знак зодиака: ${zodiacSign(profile.birthDate)}`),
          h(
            'p',
            { 'data-test': 'interests' },
            `Интересы: ${profile.interests.length ? profile.interests.join(', ') : 'не выбраны'}`,
          ),
        )
      : h('p', { className: 'empty', 'data-test': 'profile-empty' }, 'Заполните профиль: укажите дату рождения и интересы.');

    const dateInput = h('input', { type: 'date', name: 'birthDate', value: profile?.birthDate ?? '' });
    const checks = INTEREST_TOPICS.map((topic) => {
      const box = h('input', { type: 'checkbox', name: 'interest', value: topic, checked: !!profile?.interests.includes(topic) });
      return h('label', { className: 'check' }, box, topic);
    });
    const error = h('p', { className: 'error', role: 'alert' }, message);

    const form = h(
      'form',
      {},
      h('label', {}, 'Дата рождения ', dateInput),
      h('fieldset', {}, h('legend', {}, 'Интересы'), ...checks),
      h('button', { type: 'submit', className: 'primary' }, 'Сохранить профиль'),
      error,
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const interests = [...form.querySelectorAll<HTMLInputElement>('input[name=interest]:checked')].map((i) => i.value);
      const result = store.saveProfile(dateInput.value, interests);
      if (!result.ok) {
        message = MESSAGES[result.error];
        error.textContent = message;
      } else {
        message = '';
      }
    });

    mount(container, h('h2', {}, 'Профиль'), summary, form);
  };

  render();
  store.subscribe(render);
}
