import { monthGrid } from '../domain/history';
import { compare } from '../domain/dates';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { MONTH_NAMES, WEEKDAY_LABELS } from './messages';

const STATE_LABEL = { none: 'нет привычек', partial: 'выполнены не все', all: 'выполнены все' } as const;

export function renderCalendarTile(container: HTMLElement, store: Store): void {
  const render = () => {
    const { state, today, selectedDay, month } = store.getView();
    const grid = monthGrid(month.year, month.month, state.habits, state.marks);
    const hasMarks = state.marks.length > 0;

    const prev = h('button', { type: 'button', className: 'nav', 'aria-label': 'Предыдущий месяц' }, '←');
    const next = h('button', { type: 'button', className: 'nav', 'aria-label': 'Следующий месяц' }, '→');
    prev.addEventListener('click', () => store.selectMonth(month.year, month.month - 1));
    next.addEventListener('click', () => store.selectMonth(month.year, month.month + 1));

    const head = h('tr', {}, ...WEEKDAY_LABELS.map((l) => h('th', {}, l)));
    const rows = grid.map((week) =>
      h(
        'tr',
        {},
        ...week.map((cell) => {
          if (!cell) return h('td', {});
          const cls = ['day', cell.state, compare(cell.date, today) > 0 ? 'future' : '', cell.date === selectedDay ? 'selected' : '']
            .filter(Boolean)
            .join(' ');
          const btn = h('button', { type: 'button', className: cls, 'data-date': cell.date, title: STATE_LABEL[cell.state] }, String(Number(cell.date.slice(8))));
          btn.addEventListener('click', () => store.selectDay(cell.date));
          return h('td', {}, btn);
        }),
      ),
    );

    mount(
      container,
      h('h2', {}, 'Календарь'),
      h('div', { className: 'month-nav' }, prev, h('strong', { 'data-test': 'month-title' }, `${MONTH_NAMES[month.month - 1]} ${month.year}`), next),
      h('table', {}, h('thead', {}, head), h('tbody', {}, ...rows)),
      hasMarks ? null : h('p', { className: 'empty', 'data-test': 'history-empty' }, 'Отметок пока нет. Серия равна нулю.'),
    );
  };

  render();
  store.subscribe(render);
}
