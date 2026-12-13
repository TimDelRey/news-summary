import { TAROT_RULE_HINT, tarotLabelVisible } from '../domain/entertainment';
import { findSpread, MAX_CARDS, tarotTileState, type DrawnCard } from '../domain/tarot';
import type { Store } from '../state/store';
import { entertainmentBadge } from './entertainmentBadge';
import { DayMessage } from './dayMessage';
import { h, mount } from './dom';
import { MESSAGES } from './messages';

function cardNode(card: DrawnCard, index: number, reveal: boolean): HTMLElement {
  const className = ['card', card.clarifying ? 'clarifying' : '', reveal ? 'reveal' : ''].filter(Boolean).join(' ');
  return h(
    'li',
    { className, 'data-test': 'tarot-card' },
    h(
      'div',
      { className: 'card-face' },
      h('span', { className: 'card-rank', 'data-test': 'tarot-roll' }, `Бросок ${index + 1}/${MAX_CARDS} · выпало ${card.roll}`),
      h('strong', { className: 'card-name' }, card.name),
    ),
    card.clarifying ? h('div', { className: 'meta' }, 'Уточняющая карта') : null,
    h('p', {}, card.meaning),
  );
}

export function renderTarotTile(container: HTMLElement, store: Store): void {
  const message = new DayMessage();
  let rolling = false;
  let justDrawnIndex: number | null = null;
  let justDrawnDay: string | null = null;
  let rulesOpen = false;

  const render = () => {
    const { state, today, selectedDay } = store.getView();
    const tile = tarotTileState(findSpread(state.spreads, selectedDay), selectedDay, today);
    const error = h('p', { className: 'error', role: 'alert' }, message.get(selectedDay));
    const title = h('h3', { className: 'tile-title' }, 'Таро', ' ', tarotLabelVisible() ? entertainmentBadge() : null);

    const cards =
      'cards' in tile ? h('ul', { 'data-test': 'tarot-cards', 'aria-live': 'polite' }, ...tile.cards.map((c, i) => cardNode(c, i, selectedDay === justDrawnDay && i === justDrawnIndex))) : null;

    let note: HTMLElement | null = null;
    if (tile.kind === 'future') note = h('p', { className: 'empty', 'data-test': 'tarot-future' }, MESSAGES.TAROT_FUTURE_DAY);
    if (tile.kind === 'past-empty') note = h('p', { className: 'empty', 'data-test': 'tarot-past-empty' }, 'Расклад на этот день не делался.');
    if (tile.kind === 'today-empty' && !rolling) note = h('p', { className: 'empty', 'data-test': 'tarot-invite' }, 'Бросьте кубик, чтобы получить первую карту.');
    if (tile.kind === 'today-complete') note = h('p', { className: 'empty', tabindex: '-1', 'data-test': 'tarot-result' }, 'Расклад завершён.');

    const dice = rolling ? h('div', { className: 'dice-roll', role: 'status', tabindex: '-1', 'aria-label': 'Бросаем кубик' }, '🎲') : null;

    let button: HTMLElement | null = null;
    if (tile.kind === 'today-empty' || tile.kind === 'today-drawing' || tile.kind === 'today-ready') {
      const label = rolling ? 'Бросаем…' : tile.kind === 'today-ready' ? 'Бросить кубик: уточняющая карта' : 'Бросить кубик';
      button = h('button', { type: 'button', className: 'primary', 'data-test': 'tarot-roll-button', disabled: rolling }, label);
      button.addEventListener('click', () => {
        const prevCount = 'cards' in tile ? tile.cards.length : 0;
        rolling = true;
        render();
        container.querySelector<HTMLElement>('.dice-roll')?.focus();
        window.setTimeout(() => {
          const returnFocus = document.activeElement?.classList.contains('dice-roll');
          const result = store.rollTarot(selectedDay);
          rolling = false;
          if (!result.ok) {
            message.set(MESSAGES[result.error], selectedDay);
            error.textContent = MESSAGES[result.error];
          } else {
            message.clear();
            justDrawnIndex = prevCount;
            justDrawnDay = selectedDay;
          }
          render();
          if (returnFocus && selectedDay === store.getView().selectedDay) {
            container.querySelector<HTMLElement>('[data-test=tarot-roll-button], [data-test=tarot-result]')?.focus();
          }
          window.setTimeout(() => {
            justDrawnIndex = null;
          }, 900);
        }, 650);
      });
    }

    const hint = h('p', { className: 'hint', 'data-test': 'tarot-rule-hint' }, TAROT_RULE_HINT);

    const rules = h('details', { className: 'disclosure', open: rulesOpen },
      h('summary', {}, 'Правила расклада'),
      h('p', { className: 'meta' }, 'Один расклад в текущий день: 3 карты и 1 уточняющая по желанию. Два десятигранных кубика дают номер карты от 1 до 78. Повторы и числа выше 78 перебрасываются. Расклад сохраняется; после смены дня его можно только посмотреть.'));
    rules.querySelector('summary')?.addEventListener('click', () => { rulesOpen = !rules.open; });
    mount(container, title, hint, note, cards, dice, button, error, rules);
  };

  render();
  store.subscribe(render);
}
