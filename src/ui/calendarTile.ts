import { monthGrid } from '../domain/history';
import { compare, formatHumanDate } from '../domain/dates';
import type { Store } from '../state/store';
import { h, mount } from './dom';
import { MONTH_NAMES, WEEKDAY_LABELS } from './messages';

const STATE_LABEL = { none: 'нет привычек', partial: 'выполнены не все', all: 'выполнены все' } as const;

export function renderCalendarTile(container: HTMLElement, store: Store): void {
  const render = () => {
    const { state, today, selectedDay, month } = store.getView();
    const grid = monthGrid(month.year, month.month, state.habits, state.marks);

    const prev = h('button', { type: 'button', className: 'nav', 'aria-label': 'Предыдущий месяц', 'data-calendar-nav': 'previous' }, '←');
    const next = h('button', { type: 'button', className: 'nav', 'aria-label': 'Следующий месяц', 'data-calendar-nav': 'next' }, '→');
    for (const [button, delta] of [[prev, -1], [next, 1]] as const) {
      button.addEventListener('click', () => {
        store.selectMonth(month.year, month.month + delta);
        container.querySelector<HTMLButtonElement>(`[data-calendar-nav="${button.dataset.calendarNav}"]`)?.focus();
      });
    }

    const head = h('tr', {}, ...WEEKDAY_LABELS.map((l) => h('th', {}, l)));
    const rows = grid.map((week) =>
      h(
        'tr',
        {},
        ...week.map((cell) => {
          if (!cell) return h('td', {});
          const cls = ['day', cell.state, compare(cell.date, today) > 0 ? 'future' : '', cell.date === today ? 'today' : '', cell.date === selectedDay ? 'selected' : '']
            .filter(Boolean)
            .join(' ');
          const btn = h('button', { type: 'button', className: cls, 'data-date': cell.date, 'aria-label': `${formatHumanDate(cell.date)}, ${STATE_LABEL[cell.state]}`, 'aria-pressed': String(cell.date === selectedDay), 'aria-current': cell.date === today ? 'date' : undefined }, String(Number(cell.date.slice(8))));
          btn.addEventListener('click', () => {
            store.selectDay(cell.date);
            container.querySelector<HTMLButtonElement>(`[data-date="${cell.date}"]`)?.focus();
          });
          return h('td', {}, btn);
        }),
      ),
    );

    mount(
      container,
      h('h2', { className: 'tile-title' }, 'Календарь'),
      h('div', { className: 'month-nav' }, prev, h('strong', { 'data-test': 'month-title' }, `${MONTH_NAMES[month.month - 1]} ${month.year}`), next),
      h('table', {}, h('thead', {}, head), h('tbody', {}, ...rows)),
      h('div', { className: 'calendar-legend' }, h('span', { className: 'legend-all' }, 'Все выполнены'), h('span', { className: 'legend-partial' }, 'Есть невыполненные')),
    );
  };

  render();
  store.subscribe(render);
}
