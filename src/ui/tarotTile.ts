import { TAROT_RULE_HINT, tarotLabelVisible } from '../domain/entertainment';
import { findSpread, tarotTileState, type DrawnCard } from '../domain/tarot';
import type { Store } from '../state/store';
import { entertainmentBadge } from './entertainmentBadge';
import { DayMessage } from './dayMessage';
import { h, mount } from './dom';
import { MESSAGES } from './messages';

function cardNode(card: DrawnCard): HTMLElement {
  return h(
    'li',
    { className: card.clarifying ? 'card clarifying' : 'card', 'data-test': 'tarot-card' },
    h('div', {}, h('strong', {}, card.name), ' ', h('span', { className: 'roll', 'data-test': 'tarot-roll' }, `Бросок: ${card.roll}`)),
    card.clarifying ? h('div', { className: 'meta' }, 'Уточняющая карта') : null,
    h('p', {}, card.meaning),
  );
}

export function renderTarotTile(container: HTMLElement, store: Store): void {
  const message = new DayMessage();

  const render = () => {
    const { state, today, selectedDay } = store.getView();
    const tile = tarotTileState(findSpread(state.spreads, selectedDay), selectedDay, today);
    const error = h('p', { className: 'error', role: 'alert' }, message.get(selectedDay));
    const title = h('h2', {}, 'Таро', ' ', tarotLabelVisible() ? entertainmentBadge() : null);

    const cards = 'cards' in tile ? h('ul', { 'data-test': 'tarot-cards' }, ...tile.cards.map(cardNode)) : null;

    let note: HTMLElement | null = null;
    if (tile.kind === 'future') note = h('p', { className: 'empty', 'data-test': 'tarot-future' }, MESSAGES.TAROT_FUTURE_DAY);
    if (tile.kind === 'past-empty') note = h('p', { className: 'empty', 'data-test': 'tarot-past-empty' }, 'Расклад на этот день не делался.');
    if (tile.kind === 'today-empty') note = h('p', { className: 'empty', 'data-test': 'tarot-invite' }, 'Бросьте кубик, чтобы получить первую карту.');
    if (tile.kind === 'today-complete') note = h('p', { className: 'empty' }, 'Расклад завершён.');

    let button: HTMLElement | null = null;
    if (tile.kind === 'today-empty' || tile.kind === 'today-drawing' || tile.kind === 'today-ready') {
      const label = tile.kind === 'today-ready' ? 'Бросить кубик: уточняющая карта' : 'Бросить кубик';
      button = h('button', { type: 'button', className: 'primary', 'data-test': 'tarot-roll-button' }, label);
      button.addEventListener('click', () => {
        const result = store.rollTarot(selectedDay);
        if (!result.ok) {
          message.set(MESSAGES[result.error], selectedDay);
          error.textContent = MESSAGES[result.error];
        } else {
          message.clear();
        }
      });
    }

    const hint = h('p', { className: 'hint', 'data-test': 'tarot-rule-hint' }, TAROT_RULE_HINT);

    mount(container, title, hint, note, cards, button, error);
  };

  render();
  store.subscribe(render);
}
