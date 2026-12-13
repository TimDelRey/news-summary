import type { Schedule } from '../domain/habits';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { MESSAGES, WEEKDAY_LABELS } from './messages';

export function renderHabitsTile(container: HTMLElement, store: Store): void {
  let message = '';
  let mode: 'daily' | 'days' = 'daily';

  const render = () => {
    const { state } = store.getView();

    const list = state.habits.length
      ? h(
          'ul',
          { 'data-test': 'habit-list' },
          ...state.habits.map((habit) =>
            h(
              'li',
              {},
              `${habit.title} — ${
                habit.schedule === 'daily' ? 'каждый день' : habit.schedule.map((d) => WEEKDAY_LABELS[d - 1]).join(', ')
              }`,
            ),
          ),
        )
      : h('p', { className: 'empty', 'data-test': 'habits-empty' }, 'Привычек пока нет. Создайте первую.');

    const title = h('input', { type: 'text', name: 'title', placeholder: 'Название привычки' });
    const daily = h('input', { type: 'radio', name: 'mode', value: 'daily', checked: mode === 'daily' });
    const days = h('input', { type: 'radio', name: 'mode', value: 'days', checked: mode === 'days' });
    const dayBoxes = WEEKDAY_LABELS.map((label, i) =>
      h('label', { className: 'check' }, h('input', { type: 'checkbox', name: 'weekday', value: String(i + 1) }), label),
    );
    const error = h('p', { className: 'error', role: 'alert' }, message);

    const form = h(
      'form',
      {},
      title,
      h('label', {}, daily, 'Каждый день'),
      h('label', {}, days, 'По дням недели'),
      h('div', { className: 'weekdays' }, ...dayBoxes),
      h('button', { type: 'submit', className: 'primary' }, 'Создать привычку'),
      error,
    );
    daily.addEventListener('change', () => (mode = 'daily'));
    days.addEventListener('change', () => (mode = 'days'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let schedule: Schedule = 'daily';
      if (days.checked) {
        schedule = [...form.querySelectorAll<HTMLInputElement>('input[name=weekday]:checked')].map((i) => Number(i.value));
        if (schedule.length === 0) {
          error.textContent = 'Выберите хотя бы один день недели.';
          return;
        }
      }
      const result = store.createHabit(title.value, schedule);
      if (!result.ok) {
        message = MESSAGES[result.error];
        error.textContent = message;
      } else {
        message = '';
        mode = 'daily';
      }
    });

    mount(container, h('h2', {}, 'Привычки'), list, form);
  };

  render();
  store.subscribe(render);
}
