import { LocalStorageStorage } from './state/localStorageStorage';
import { SystemClock } from './state/clock';
import { createStore } from './state/store';
import { h } from './ui/dom';
import { renderCalendarTile } from './ui/calendarTile';
import { renderDayList } from './ui/dayList';
import { renderHabitsTile } from './ui/habitsTile';
import { renderHoroscopeTile } from './ui/horoscopeTile';
import { renderNewsTile } from './ui/newsTile';
import { renderTarotTile } from './ui/tarotTile';
import { NEWS_ITEMS } from './content/news';
import { StaticNewsSource } from './state/newsSource';
import { renderProfileTile } from './ui/profileTile';
import './ui/styles.css';

const app = document.getElementById('app');
if (!app) throw new Error('#app not found');

const store = createStore({ clock: new SystemClock(), storage: new LocalStorageStorage(window.localStorage) });

for (const render of [renderProfileTile, renderHabitsTile, renderDayList, renderCalendarTile, renderHoroscopeTile, renderTarotTile]) {
  const tile = h('section', { className: 'tile' });
  app.append(tile);
  render(tile, store);
}

const newsTile = h('section', { className: 'tile wide' });
app.append(newsTile);
renderNewsTile(newsTile, store, new StaticNewsSource(NEWS_ITEMS));
