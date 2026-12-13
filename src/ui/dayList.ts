import { compare, formatHumanDate } from '../domain/dates';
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
    const future = compare(selectedDay, today) > 0;
    const error = h('p', { className: 'error', role: 'alert' }, message.get(selectedDay));
    const items = habits.map((habit) => {
      const done = isDone(state.marks, habit.id, selectedDay);
      const button = h('button', {
        type: 'button', className: done ? 'habit-check complete' : 'habit-check',
        'data-habit': habit.id, disabled: future, 'aria-disabled': done ? 'true' : undefined,
        'aria-label': done ? `${habit.title}: выполнено` : `Отметить «${habit.title}»`,
      }, done ? '✓' : '');
      button.addEventListener('click', () => {
        if (done) return;
        message.clear();
        const result = store.markDone(habit.id, selectedDay);
        if (!result.ok) {
          message.set(MESSAGES[result.error], selectedDay);
          error.textContent = MESSAGES[result.error];
        } else {
          container.querySelector<HTMLButtonElement>(`[data-habit="${CSS.escape(habit.id)}"]`)?.focus();
        }
      });
      const streak = currentStreak(habit, state.marks, today);
      return h('li', { className: done ? 'habit-row done' : 'habit-row' }, button,
        h('div', {}, h('strong', {}, habit.title), h('span', { className: 'meta', 'data-test': 'streak' }, `Серия: ${streak}`)));
    });

    const empty = state.habits.length ? 'На этот день привычек нет.' : 'Добавьте привычку, чтобы отмечать её выполнение.';
    mount(container,
      h('p', { className: 'habit-date' }, selectedDay === today ? 'Сегодня' : formatHumanDate(selectedDay)),
      habits.length ? h('ul', { 'data-test': 'day-list' }, ...items) : h('p', { className: 'empty', 'data-test': 'day-empty' }, empty),
      future && habits.length ? h('p', { className: 'meta' }, 'Отметки станут доступны в этот день.') : null,
      error);
  };

  render();
  store.subscribe(render);
}
