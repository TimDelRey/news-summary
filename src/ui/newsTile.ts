import { newsTileState, primaryTopic, type NewsItem, type RankedNews } from '../domain/news';
import type { NewsSource } from '../state/newsSource';
import type { Store } from '../state/store';
import { h, mount } from './dom';

function placeholder(topic: string): HTMLElement {
  return h('div', { className: 'news-placeholder', 'data-test': 'news-placeholder', 'data-topic': topic }, topic);
}

function imageNode(item: NewsItem): HTMLElement {
  const topic = primaryTopic(item);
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

  const card = ({ item, reasons }: RankedNews, liked: boolean): HTMLElement => {
    const button = h('button', { type: 'button', 'data-test': 'news-like', disabled: liked }, liked ? 'Отмечено' : 'Интересно');
    button.addEventListener('click', () => {
      resetMessage = '';
      store.likeNews(item.id);
    });
    return h(
      'li',
      { className: 'news-card', 'data-test': 'news-card', 'data-id': item.id },
      imageNode(item),
      h(
        'div',
        { className: 'news-body' },
        h('h3', {}, link(item, item.title)),
        h(
          'div',
          { className: 'streak' },
          `${item.source}, ${item.publishedAt}, тема: `,
          h('span', { 'data-test': 'news-topic' }, primaryTopic(item)),
        ),
        h('ul', { className: 'why', 'data-test': 'news-why' }, ...reasons.map((r) => h('li', {}, r))),
        button,
      ),
    );
  };

  const render = () => {
    const { state } = store.getView();
    const interests = state.profile?.interests ?? [];
    const likedIds = state.likedNews ?? [];
    const tile = newsTileState(items, { interests, likedIds, onlyMine });

    const toggle = h('input', { type: 'checkbox', checked: onlyMine, 'data-test': 'news-only-mine' });
    toggle.addEventListener('change', () => {
      onlyMine = toggle.checked;
      render();
    });
    const reset = h('button', { type: 'button', 'data-test': 'news-reset' }, 'Сбросить адаптацию');
    const resetNote = h('p', { className: 'streak', role: 'status', 'data-test': 'news-reset-note' }, resetMessage);
    reset.addEventListener('click', () => {
      const had = store.resetAdaptation();
      resetMessage = had ? 'Адаптация сброшена.' : 'Сбрасывать нечего: отметок «интересно» нет.';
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
        tile.reason === 'no-news' ? 'Новостей пока нет.' : 'Нет новостей по вашим темам. Выберите интересы в профиле или выключите фильтр.',
      );
    } else {
      const liked = new Set(likedIds);
      body = h('ul', { className: 'news-list', 'data-test': 'news-list' }, ...tile.entries.map((e) => card(e, liked.has(e.item.id))));
    }

    mount(
      container,
      h('h2', {}, 'Новости'),
      h('div', { className: 'news-controls' }, h('label', {}, toggle, ' Только мои темы'), ' ', reset),
      resetNote,
      body,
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
