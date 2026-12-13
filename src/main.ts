import { LocalStorageStorage } from './state/localStorageStorage';
import { SystemClock } from './state/clock';
import { createStore } from './state/store';
import { h } from './ui/dom';
import { renderCalendarTile } from './ui/calendarTile';
import { renderDayList } from './ui/dayList';
import { renderHabitsTile } from './ui/habitsTile';
import { renderProfileTile } from './ui/profileTile';
import './ui/styles.css';

const app = document.getElementById('app');
if (!app) throw new Error('#app not found');

const store = createStore({ clock: new SystemClock(), storage: new LocalStorageStorage(window.localStorage) });

for (const render of [renderProfileTile, renderHabitsTile, renderDayList, renderCalendarTile]) {
  const tile = h('section', { className: 'tile' });
  app.append(tile);
  render(tile, store);
}
