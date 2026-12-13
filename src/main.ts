import { cellsFor, type TileCells, type TileId } from './domain/dashboardLayout';
import { formatHumanDate } from './domain/dates';
import { isDone } from './domain/habits';
import { habitsForDay } from './domain/history';
import { NEWS_ITEMS } from './content/news';
import { SystemClock } from './state/clock';
import { LocalStorageStorage } from './state/localStorageStorage';
import { RssNewsSource } from './state/newsSource';
import { createStore, type Store } from './state/store';
import { h } from './ui/dom';
import { renderCalendarTile } from './ui/calendarTile';
import { dashboardEditor } from './ui/dashboardSettings';
import { renderDayList } from './ui/dayList';
import { renderHabitsTile } from './ui/habitsTile';
import { renderHoroscopeTile } from './ui/horoscopeTile';
import { renderNewsTile } from './ui/newsTile';
import { renderProfileTile } from './ui/profileTile';
import { renderTarotTile } from './ui/tarotTile';
import './ui/styles.css';

const app = document.getElementById('app');
if (!app) throw new Error('#app not found');

const store = createStore({ clock: new SystemClock(), storage: new LocalStorageStorage(window.localStorage) });

function tile(render: (container: HTMLElement, store: Store) => void, className = 'tile'): HTMLElement {
  const panel = h('section', { className });
  render(panel, store);
  return panel;
}

const profile = h('dialog', { className: 'profile-dialog', 'aria-labelledby': 'profile-title' });
const closeProfile = h('button', { type: 'button', className: 'dialog-close', 'aria-label': 'Закрыть профиль' }, '×');
closeProfile.addEventListener('click', () => profile.close());
profile.append(closeProfile, tile(renderProfileTile, 'profile-content'));
const profileButton = h('button', { type: 'button', className: 'profile-button', 'aria-haspopup': 'dialog' }, 'Профиль');
const openProfile = () => profile.showModal();
profileButton.addEventListener('click', openProfile);
const editProfile = () => {
  openProfile();
  profile.querySelector<HTMLButtonElement>('[data-test=profile-edit-toggle][aria-expanded=false]')?.click();
};

const brand = h('a', { className: 'brand', href: '#day' },
  h('span', { className: 'brand-icon', 'aria-hidden': 'true' }, '✳'), 'Ритм');
const newsNav = h('a', { href: '#news' }, 'Новости');
const restNav = h('a', { href: '#rest' }, 'Развлечения');
const nav = h('nav', { 'aria-label': 'Разделы' }, h('a', { href: '#day' }, 'Мой день'), newsNav, restNav);
const topbar = h('header', { className: 'topbar' }, h('div', { className: 'topbar-inner' }, brand, nav, profileButton));

const date = h('p', { className: 'hero-date' });
const progress = h('strong', { className: 'progress-count' });
const progressLabel = h('span', { className: 'progress-label' });
const todayButton = h('button', { type: 'button', className: 'quiet today-button' }, 'Вернуться к сегодня');
todayButton.addEventListener('click', () => {
  store.selectDay(store.getView().today);
  document.getElementById('page-title')?.focus();
});
const hero = h('section', { id: 'day', className: 'hero', 'aria-labelledby': 'page-title' },
  h('div', { className: 'hero-copy' }, date, h('h1', { id: 'page-title', tabindex: '-1' }, 'Мой день'), todayButton),
  h('div', { className: 'hero-progress', role: 'status' }, progress, progressLabel));

const calendar = tile(renderCalendarTile, 'tile calendar-tile');
calendar.id = 'calendar';
const addHabit = tile(renderHabitsTile, 'habit-controls');
const habits = h('section', { className: 'tile habits-tile', 'aria-labelledby': 'habits-title' },
  h('div', { className: 'panel-head' }, h('h2', { id: 'habits-title' }, 'Привычки')),
  tile(renderDayList, 'day-list-panel'), addHabit);

const news = h('section', { id: 'news', className: 'news-section', 'aria-labelledby': 'news-title' });
renderNewsTile(news, store, new RssNewsSource(), NEWS_ITEMS, editProfile);

const horoscope = tile(renderHoroscopeTile);
horoscope.id = 'horoscope';
const tarot = tile(renderTarotTile);
tarot.id = 'tarot';

const dashboardTiles: Record<TileId, HTMLElement> = { habits, calendar, news, horoscope, tarot };
const edit = h('button', { type: 'button', className: 'link-button' }, 'Редактировать карточки');
const settings = h('div', { className: 'tile-settings' }, edit);
edit.addEventListener('click', beginEditing);
const board = h('div', { className: 'tile-board' });

function beginEditing(): void {
  settings.hidden = true;
  const editor = dashboardEditor(dashboardTiles, store.getView().state.tileLayout, finishEditing);
  board.replaceChildren(editor);
  editor.querySelector('h2')?.focus({ preventScroll: true });
}

function finishEditing(cells?: TileCells | null): void {
  if (cells === null) store.resetTileLayout();
  else if (cells) store.saveTileLayout(cells);
  settings.hidden = false;
  renderBoard();
  edit.focus({ preventScroll: true });
}

function renderBoard(): void {
  const { tileLayout } = store.getView().state;
  if (!tileLayout) {
    const rest = h('section', { id: 'rest', className: 'rest-section', 'aria-labelledby': 'rest-title' },
      h('div', { className: 'section-head' }, h('h2', { id: 'rest-title' }, 'Развлечения')),
      h('div', { className: 'rest-grid' }, horoscope, tarot));
    board.replaceChildren(h('div', { className: 'dashboard' }, h('aside', { className: 'day-sidebar' }, calendar, habits), news), rest);
    newsNav.hidden = false;
    restNav.hidden = false;
    restNav.hash = 'rest';
    return;
  }
  const cells = cellsFor(tileLayout);
  const visible = cells.filter((id) => id !== null);
  const last = cells.reduce((index, id, cell) => id === null ? index : cell, -1);
  const layout = h('div', { className: 'dashboard-grid saved-grid', 'aria-label': 'Мои карточки' },
    ...cells.slice(0, last + 1).map((id, index) => id
      ? h('div', { className: 'saved-slot', 'data-cell': String(index + 1), 'data-card': id }, dashboardTiles[id])
      : h('div', { className: 'saved-gap', 'aria-hidden': 'true' })));
  const empty = h('div', { className: 'tile empty-board' },
    h('p', {}, 'Все карточки скрыты.'),
    h('button', { type: 'button', className: 'link-button' }, 'Редактировать карточки'));
  empty.querySelector('button')?.addEventListener('click', beginEditing);
  board.replaceChildren(visible.length ? layout : empty);
  newsNav.hidden = !visible.includes('news');
  restNav.hidden = !visible.some((id) => id === 'horoscope' || id === 'tarot');
  restNav.hash = visible.find((id) => id === 'horoscope' || id === 'tarot') ?? 'rest';
}

function updateHeader(): void {
  const { state, selectedDay, today } = store.getView();
  const scheduled = habitsForDay(state.habits, selectedDay);
  const completed = scheduled.filter(({ id }) => isDone(state.marks, id, selectedDay)).length;
  date.textContent = formatHumanDate(selectedDay);
  const habitsVisible = state.tileLayout?.find((tile) => tile.id === 'habits')?.visible ?? true;
  progress.parentElement!.hidden = !habitsVisible;
  progress.textContent = scheduled.length ? `${completed} / ${scheduled.length}` : '—';
  progressLabel.textContent = scheduled.length ? 'Привычки выполнены' : 'Нет привычек на день';
  todayButton.hidden = selectedDay === today;
}

updateHeader();
renderBoard();
store.subscribe(updateHeader);
app.before(topbar);
app.append(hero, settings, board, profile);
