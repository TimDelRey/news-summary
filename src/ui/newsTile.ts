import { newsTileState, type NewsItem, type RankedNews } from '../domain/news';
import type { NewsSource } from '../state/newsSource';
import type { Store } from '../state/store';
import { h, mount } from './dom';

function placeholder(topic: string): HTMLElement {
  return h('div', { className: 'news-placeholder', 'data-test': 'news-placeholder', 'data-topic': topic }, topic);
}

function imageNode(item: NewsItem, topic: string): HTMLElement {
  if (!item.imageUrl) return placeholder(topic);
  const img = h('img', { src: item.imageUrl, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', 'data-test': 'news-image' });
  const wrap = h('div', { className: 'news-image' }, img);
  img.addEventListener('error', () => wrap.replaceChildren(placeholder(topic)));
  return wrap;
}

function link(item: NewsItem, text: string): HTMLElement {
  return h('a', { href: item.url, target: '_blank', rel: 'noopener noreferrer', 'data-test': 'news-link' }, text);
}

export function renderNewsTile(container: HTMLElement, store: Store, source: NewsSource): void {
  let items: readonly NewsItem[] | null = null;
  let onlyMine = false;
  let resetMessage = '';

  const card = ({ item, topic, reasons, hidden }: RankedNews): HTMLElement => {
    if (hidden) {
      const undo = h('button', { type: 'button', className: 'link-button', 'data-test': 'news-undo' }, 'Отменить');
      undo.addEventListener('click', () => {
        resetMessage = '';
        store.restoreNews(item.id);
      });
      return h(
        'li',
        { className: 'news-card dismissed', 'data-test': 'news-hidden-stub', 'data-id': item.id },
        h('span', {}, 'Скрыто, таких новостей будет меньше'),
        undo,
      );
    }
    const hide = h('button', { type: 'button', className: 'quiet', 'data-test': 'news-hide' }, 'Не интересно');
    hide.addEventListener('click', () => {
      resetMessage = '';
      store.hideNews(item.id);
    });
    return h(
      'li',
      { className: 'news-card', 'data-test': 'news-card', 'data-id': item.id },
      imageNode(item, topic),
      h(
        'div',
        { className: 'news-body' },
        h('h3', {}, link(item, item.title)),
        h(
          'p',
          { className: 'meta' },
          `${item.source}, ${item.publishedAt}, тема: `,
          h('span', { 'data-test': 'news-topic' }, topic),
        ),
        h('ul', { className: 'why', 'data-test': 'news-why' }, ...reasons.map((r) => h('li', {}, r))),
        h('div', { className: 'news-foot' }, hide),
      ),
    );
  };

  const tab = (label: string, active: boolean, test: string, value: boolean): HTMLElement => {
    const button = h('button', { type: 'button', className: active ? 'tab active' : 'tab', 'aria-pressed': String(active), 'data-test': test }, label);
    button.addEventListener('click', () => {
      onlyMine = value;
      render();
    });
    return button;
  };

  const render = () => {
    const { state } = store.getView();
    const interests = state.profile?.interests ?? [];
    const hiddenIds = state.hiddenNews ?? [];
    const tile = newsTileState(items, { interests, hiddenIds, onlyMine });

    const reset = h('button', { type: 'button', className: 'quiet', 'data-test': 'news-reset' }, 'Сбросить адаптацию');
    const resetNote = h('p', { className: 'meta', role: 'status', 'data-test': 'news-reset-note' }, resetMessage);
    reset.addEventListener('click', () => {
      const had = store.resetAdaptation();
      resetMessage = had ? 'Адаптация сброшена.' : 'Сбрасывать нечего: скрытых новостей нет.';
      if (had) render();
      else resetNote.textContent = resetMessage;
    });

    let body: HTMLElement;
    if (tile.kind === 'loading') {
      body = h('p', { className: 'empty', 'data-test': 'news-loading' }, 'Загружаем новости…');
    } else if (tile.kind === 'empty') {
      body = h(
        'p',
        { className: 'empty', 'data-test': 'news-empty' },
        tile.reason === 'no-news' ? 'Новостей пока нет.' : 'Нет новостей по вашим темам. Выберите интересы в профиле или откройте вкладку «Все».',
      );
    } else {
      body = h('ul', { className: 'news-list', 'data-test': 'news-list' }, ...tile.entries.map(card));
    }

    mount(
      container,
      h(
        'div',
        { className: 'news-head' },
        h('h2', {}, 'Новости'),
        h('div', { className: 'tabs', role: 'group', 'aria-label': 'Показывать' }, tab('Все', !onlyMine, 'news-tab-all', false), tab('Только мои темы', onlyMine, 'news-tab-mine', true)),
      ),
      body,
      h('div', { className: 'news-reset-row' }, reset, resetNote),
    );
  };

  render();
  store.subscribe(() => {
    render();
  });
  source
    .load()
    .then((loaded) => (items = loaded))
    .catch(() => (items = []))
    .then(render);
}
