import { isDone } from '../domain/habits';
import { currentStreak, habitsForDay } from '../domain/history';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { DayMessage } from './dayMessage';
import { MESSAGES } from './messages';

export function renderDayList(container: HTMLElement, store: Store): void {
  const message = new DayMessage();

  const render = () => {
    const { state, today, selectedDay } = store.getView();
    const habits = habitsForDay(state.habits, selectedDay);
    const error = h('p', { className: 'error', role: 'alert' }, message.get(selectedDay));

    const items = habits.map((habit) => {
      const done = isDone(state.marks, habit.id, selectedDay);
      const button = h('button', { type: 'button', className: 'quiet', 'data-habit': habit.id, disabled: done }, done ? 'Выполнено' : 'Отметить выполненной');
      button.addEventListener('click', () => {
        const result = store.markDone(habit.id, selectedDay);
        if (!result.ok) {
          message.set(MESSAGES[result.error], selectedDay);
          error.textContent = MESSAGES[result.error];
        } else {
          message.clear();
        }
      });
      return h(
        'li',
        { className: done ? 'done' : '' },
        h('span', {}, habit.title),
        ' ',
        h('span', { className: 'meta', 'data-test': 'streak' }, `Серия: ${currentStreak(habit, state.marks, today)}`),
        ' ',
        button,
      );
    });

    const body = habits.length
      ? h('ul', { 'data-test': 'day-list' }, ...items)
      : h('p', { className: 'empty', 'data-test': 'day-empty' }, 'На этот день привычек нет.');

    const picker = h('input', { type: 'date', value: selectedDay });
    picker.addEventListener('change', () => {
      if (picker.value) store.selectDay(picker.value);
    });

    mount(container, h('h2', {}, 'День'), h('label', {}, 'Выбранный день ', picker), body, error);
  };

  render();
  store.subscribe(render);
}
