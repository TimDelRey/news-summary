import { formatHumanDate } from '../domain/dates';
import { HIDE_STEP, INTEREST_BONUS, newsTileState, topicHidden, type NewsItem, type RankedNews } from '../domain/news';
import { applyRecommendations, recommendationRequest } from '../domain/recommendations';
import { INTEREST_TOPICS } from '../domain/profile';
import type { NewsResult, NewsSource } from '../state/newsSource';
import { loadRecommendations } from '../state/recommendationSource';
import type { Store } from '../state/store';
import { h, mount } from './dom';

const PAGE_SIZE = 6;
const TOPIC_MARK: Record<string, string> = {
  технологии: '⌘', наука: '✳', спорт: '↗', культура: '◈', экономика: '∿',
  политика: '◎', здоровье: '✚', происшествия: '◇',
};

function placeholder(topic: string): HTMLElement {
  return h('div', { className: 'news-placeholder', 'data-test': 'news-placeholder', 'data-topic': topic, 'aria-hidden': 'true' },
    TOPIC_MARK[topic] ?? '◌');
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

export function renderNewsTile(
  container: HTMLElement, store: Store, source: NewsSource,
  fallback: readonly NewsItem[] = [], openProfile: () => void = () => {},
): void {
  let items: readonly NewsItem[] | null = null;
  let unavailable: readonly string[] = [];
  let archive = false;
  let onlyMine = false;
  let settingsOpen = false;
  let showDismissed = false;
  let limit = PAGE_SIZE;
  let lastHidden: NewsItem | undefined;
  let notice = '';
  let profile = store.getView().state.profile;
  let lastHiddenIds = store.getView().state.hiddenNews;
  let recommendedEntries: RankedNews[] | undefined;
  let recommendationController: AbortController | undefined;
  let recommendationTimer: number | undefined;
  let recommendationAwaitingBlur = false;

  const focus = (test: string) => container.querySelector<HTMLElement>(`[data-test="${test}"]`)?.focus();
  const button = (label: string, test: string, action: () => void, className = 'quiet') => {
    const control = h('button', { type: 'button', className, 'data-test': test }, label);
    control.addEventListener('click', action);
    return control;
  };

  const restore = (item: NewsItem) => {
    notice = 'Новость возвращена в подборку.';
    lastHidden = undefined;
    store.restoreNews(item.id);
    focus('news-feedback');
  };

  const card = ({ item, topic, reasons, score, recommendationReason }: RankedNews, interests: readonly string[], counts: Record<string, number>): HTMLElement => {
    const breakdown = item.tags.map((tag) => {
      const initial = interests.includes(tag) ? INTEREST_BONUS : 0;
      const penalty = (counts[tag] ?? 0) * HIDE_STEP;
      return `${tag}: ${initial} − ${penalty} → ${Math.max(0, initial - penalty)}`;
    });
    const hide = button('Не интересно', 'news-hide', () => {
      notice = 'Скрыто. Подборка обновлена.';
      lastHidden = item;
      if (!store.hideNews(item.id, item.tags)) {
        notice = 'Достигнут лимит скрытых новостей. Сбросьте адаптацию, чтобы продолжить.';
        lastHidden = undefined;
        render();
      }
      focus('news-feedback');
    });
    hide.setAttribute('aria-label', `Не интересно: ${item.title}`);
    return h('li', { className: 'news-card', 'data-test': 'news-card', 'data-id': item.id },
      imageNode(item, topic),
      h('div', { className: 'news-body' },
        h('div', { className: 'news-tags' },
          topic ? h('span', { 'data-test': 'news-topic' }, topic) : null,
          h('span', { className: 'news-source' }, item.source)),
        h('h4', {}, link(item, item.title)),
        h('time', { className: 'meta', datetime: item.publishedAt }, formatHumanDate(item.publishedAt)),
        h('div', { className: 'news-actions' },
          h('details', { className: 'why-details' }, h('summary', {}, 'Почему здесь?'),
            recommendationReason ? h('p', { className: 'why', 'data-test': 'news-recommendation-reason' }, recommendationReason) : null,
            h('p', { className: 'why', 'data-test': 'news-why' }, reasons.join(' ')),
            breakdown.length > 1 ? h('p', { className: 'meta' }, breakdown.join(' · ')) : null,
            h('p', { className: 'meta' }, recommendationReason
              ? `Вес по темам профиля: ${score}.`
              : `Вес новости: ${score}. При равном весе выше свежие публикации.`)),
          hide)));
  };

  const tab = (label: string, test: string, value: boolean) => {
    const active = onlyMine === value;
    const control = button(label, test, () => {
      onlyMine = value;
      limit = PAGE_SIZE;
      render();
      focus(test);
    }, active ? 'tab active' : 'tab');
    control.setAttribute('aria-pressed', String(active));
    return control;
  };

  const render = () => {
    recommendationAwaitingBlur = false;
    const { state } = store.getView();
    const interests = state.profile?.interests ?? [];
    const hiddenIds = state.hiddenNews ?? [];
    const hiddenTopics = state.hiddenNewsTopics;
    const tile = newsTileState(items, { interests, hiddenIds, hiddenTopics, onlyMine });
    const counts = topicHidden(items ?? [], hiddenIds, hiddenTopics);
    const candidates = recommendedEntries
      ? recommendedEntries.filter(({ item }) => !onlyMine || item.tags.some((tag) => interests.includes(tag)))
      : tile.kind === 'ready' ? tile.entries.filter((entry) => !entry.hidden) : [];
    const knownArticles = new Map([...fallback, ...(items ?? [])].map((item) => [item.id, item]));

    const reset = button('Сбросить адаптацию', 'news-reset', () => {
      notice = 'Адаптация сброшена.';
      lastHidden = undefined;
      if (!store.resetAdaptation()) {
        notice = 'Сбрасывать нечего: скрытых новостей нет.';
        render();
      }
      focus('news-feedback');
    });
    reset.disabled = !hiddenIds.length;

    const weights = INTEREST_TOPICS.filter((topic) => interests.includes(topic) || counts[topic]).map((topic) => {
      const initial = interests.includes(topic) ? INTEREST_BONUS : 0;
      const penalty = (counts[topic] ?? 0) * HIDE_STEP;
      return h('li', {}, h('span', {}, topic), h('strong', {}, `${initial} − ${penalty} → ${Math.max(0, initial - penalty)}`));
    });
    const settings = h('details', { className: 'news-settings', open: settingsOpen },
      h('summary', {}, 'Настройка ленты'),
      h('div', { className: 'settings-body' },
        h('p', { className: 'meta' }, 'Интерес добавляет 3 балла к весу темы. Каждая скрытая новость отнимает 1 балл. Минимальный вес — 0.'),
        weights.length ? h('ul', { className: 'weight-list' }, ...weights) : null,
        h('div', { className: 'settings-actions' }, button('Изменить интересы', 'news-interests', openProfile), reset)));
    settings.querySelector('summary')?.addEventListener('click', () => { settingsOpen = !settings.open; });

    const dismissed = hiddenIds.map((id) => {
      const item = knownArticles.get(id);
      return h('li', { className: 'hidden-entry', 'data-test': 'news-hidden-stub' },
        h('span', {}, item?.title ?? `Скрытая публикация${hiddenTopics?.[id]?.length ? ` · ${hiddenTopics[id].join(', ')}` : ''}`),
        button('Вернуть', 'news-undo', () => {
          notice = 'Новость возвращена в подборку.';
          lastHidden = undefined;
          store.restoreNews(id);
          focus('news-feedback');
        }));
    });
    const hiddenDetails = h('details', { className: 'hidden-news disclosure', open: showDismissed },
      h('summary', {}, `Скрытые новости (${hiddenIds.length})`),
      h('p', { className: 'meta' }, 'Скрыто, таких новостей будет меньше'),
      h('ul', {}, ...dismissed));
    hiddenDetails.querySelector('summary')?.addEventListener('click', () => { showDismissed = !hiddenDetails.open; });

    const feedback = h('div', { className: 'news-feedback', 'data-test': 'news-feedback', tabindex: '-1', hidden: !notice },
      h('span', { role: 'status' }, notice),
      lastHidden ? button('Отменить', 'news-undo', () => { if (lastHidden) restore(lastHidden); }) : null);

    let body: HTMLElement;
    if (tile.kind === 'loading') {
      body = h('div', { className: 'news-loading', 'data-test': 'news-loading', role: 'status' }, 'Загружаем новости…');
    } else if (candidates.length) {
      body = h('ul', { className: 'news-list', 'data-test': 'news-list' }, ...candidates.slice(0, limit).map((entry) => card(entry, interests, counts)));
    } else {
      const empty = onlyMine
        ? interests.length ? 'Пока нет публикаций по вашим темам.' : 'Выберите интересы, чтобы собрать свою ленту.'
        : tile.kind === 'ready' ? 'Все публикации скрыты.' : 'В источниках пока нет публикаций.';
      body = h('div', { className: 'empty news-empty', 'data-test': 'news-empty' }, h('p', {}, empty),
        onlyMine && !interests.length ? button('Выбрать интересы', 'news-empty-profile', openProfile, 'primary') : null);
    }

    mount(container,
      h('div', { className: 'section-head news-heading' }, h('h2', { id: 'news-title' }, 'Новости'),
        unavailable.length ? button('Обновить', 'news-retry', () => { void load(); }, 'quiet retry') : null),
      h('div', { className: 'news-toolbar' },
        h('div', { className: 'tabs', role: 'group', 'aria-label': 'Фильтр новостей' },
          tab('Все', 'news-tab-all', false), tab('Мои темы', 'news-tab-mine', true)), settings),
      unavailable.length ? h('div', { className: 'source-notice', 'data-test': 'news-source-error', role: 'status' },
        archive ? 'Источники сейчас недоступны. Показаны архивные публикации.' : `Недоступны источники: ${unavailable.join(', ')}.`) : null,
      feedback, body,
      candidates.length > limit ? button('Показать ещё', 'news-more', () => {
        const firstNewId = candidates[limit]?.item.id;
        limit += PAGE_SIZE;
        render();
        container.querySelector<HTMLElement>(`[data-id="${CSS.escape(firstNewId ?? '')}"] a`)?.focus();
      }, 'more') : null,
      hiddenIds.length ? hiddenDetails : null);
  };

  function updateRecommendations(): void {
    window.clearTimeout(recommendationTimer);
    recommendationController?.abort();
    recommendedEntries = undefined;
    if (!items) return;
    const { state } = store.getView();
    const interests = state.profile?.interests ?? [];
    const hiddenIds = state.hiddenNews ?? [];
    const hiddenTopics = state.hiddenNewsTopics;
    const local = newsTileState(items, { interests, hiddenIds, hiddenTopics, onlyMine: false });
    if (local.kind !== 'ready') return;
    const visible = local.entries.filter((entry) => !entry.hidden);
    const request = recommendationRequest(visible, interests, topicHidden(items, hiddenIds, hiddenTopics));
    if (!request) return;

    const controller = new AbortController();
    recommendationController = controller;
    recommendationTimer = window.setTimeout(async () => {
      const picks = await loadRecommendations(request, AbortSignal.any([controller.signal, AbortSignal.timeout(7500)]));
      if (!picks || controller.signal.aborted) return;
      recommendedEntries = applyRecommendations(visible, picks);
      recommendationAwaitingBlur = container.contains(document.activeElement);
      if (!recommendationAwaitingBlur) render();
    }, 180);
  }

  async function load(): Promise<void> {
    items = null;
    updateRecommendations();
    unavailable = [];
    archive = false;
    render();
    let result: NewsResult;
    try {
      const loaded = await source.load();
      result = 'items' in loaded ? loaded : { items: loaded, unavailable: [] };
    } catch {
      result = { items: [], unavailable: ['новости'] };
    }
    unavailable = result.unavailable;
    archive = unavailable.length > 0 && !result.items.length && fallback.length > 0;
    items = archive ? fallback : result.items;
    updateRecommendations();
    render();
  }

  container.addEventListener('focusout', () => {
    if (!recommendationAwaitingBlur) return;
    queueMicrotask(() => {
      if (recommendationAwaitingBlur && !container.contains(document.activeElement)) render();
    });
  });
  store.subscribe(() => {
    const { state } = store.getView();
    if (profile === state.profile && lastHiddenIds === state.hiddenNews) return;
    if (profile !== state.profile) notice = 'Подборка пересчитана по сохранённым интересам.';
    profile = state.profile;
    lastHiddenIds = state.hiddenNews;
    updateRecommendations();
    render();
  });
  void load();
}
