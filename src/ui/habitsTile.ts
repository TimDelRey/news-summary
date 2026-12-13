import type { Schedule } from '../domain/habits';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { MESSAGES, WEEKDAY_LABELS } from './messages';

export function renderHabitsTile(container: HTMLElement, store: Store): void {
  let message = '';
  let confirmation = '';
  let mode: 'daily' | 'days' = 'daily';
  let adding = false;
  let justOpened = false;
  let habits = store.getView().state.habits;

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
      : null;

    const title = h('input', { type: 'text', name: 'title', placeholder: 'Название привычки' });
    const daily = h('input', { type: 'radio', name: 'mode', value: 'daily', checked: mode === 'daily' });
    const days = h('input', { type: 'radio', name: 'mode', value: 'days', checked: mode === 'days' });
    const dayBoxes = WEEKDAY_LABELS.map((label, i) =>
      h('label', { className: 'check' }, h('input', { type: 'checkbox', name: 'weekday', value: String(i + 1) }), label),
    );
    const error = h('p', { className: 'error', role: 'alert' }, message);

    const weekdays = h('div', { className: 'weekdays', hidden: mode === 'daily' }, ...dayBoxes);
    const form = h(
      'form',
      {},
      h('label', { className: 'field' }, 'Название', title),
      h('div', { className: 'schedule' }, h('label', { className: 'check' }, daily, 'Каждый день'), h('label', { className: 'check' }, days, 'По дням недели')),
      weekdays,
      h('button', { type: 'submit', className: 'primary' }, 'Создать привычку'),
      error,
    );
    daily.addEventListener('change', () => { mode = 'daily'; weekdays.hidden = true; });
    days.addEventListener('change', () => { mode = 'days'; weekdays.hidden = false; });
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
      adding = false;
      const previousMode = mode;
      mode = 'daily';
      message = '';
      confirmation = 'Привычка создана.';
      const result = store.createHabit(title.value, schedule);
      if (!result.ok) {
        confirmation = '';
        adding = true;
        mode = previousMode;
        message = MESSAGES[result.error];
        error.textContent = message;
      }
    });

    const toggle = h(
      'button',
      { type: 'button', className: 'link-button', 'aria-expanded': String(adding), 'data-test': 'habit-add-toggle' },
      adding ? 'Свернуть' : '+ Добавить привычку',
    );
    toggle.addEventListener('click', () => {
      confirmation = '';
      message = '';
      adding = !adding;
      justOpened = adding;
      render();
    });

    const scheduleList = state.habits.length ? h('details', { className: 'disclosure' }, h('summary', {}, 'Расписание привычек'), list) : null;
    mount(container, toggle, adding ? form : null, confirmation ? h('p', { className: 'meta', role: 'status' }, confirmation) : null, scheduleList);
    if (justOpened) {
      title.focus();
      justOpened = false;
    }
  };

  render();
  store.subscribe(() => {
    const next = store.getView().state.habits;
    if (next === habits) return;
    habits = next;
    render();
    container.querySelector('button')?.focus();
  });
}
