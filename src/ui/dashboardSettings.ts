import { cellsFor, moveCell, TILE_IDS, type DashboardTile, type TileCells, type TileId } from '../domain/dashboardLayout';
import { h } from './dom';

const LABELS: Record<TileId, string> = {
  habits: 'Привычки',
  calendar: 'Календарь',
  news: 'Новости',
  horoscope: 'Гороскоп и установка',
  tarot: 'Таро',
};

export function dashboardEditor(
  tiles: Record<TileId, HTMLElement>,
  savedLayout: readonly DashboardTile[] | undefined,
  finish: (cells?: TileCells | null) => void,
): HTMLElement {
  const initial = cellsFor(savedLayout);
  let cells = initial;
  let reset = false;
  let picked: number | null = null;
  let dragging: number | null = null;
  let target: HTMLElement | null = null;

  const region = h('section', { className: 'dashboard-editor', 'aria-labelledby': 'dashboard-editor-title' });
  const grid = h('div', { className: 'dashboard-grid editing-grid', 'aria-label': 'Ячейки страницы' });
  const hidden = h('div', { className: 'layout-hidden' });
  const status = h('p', { className: 'meta layout-status', role: 'status' });
  const save = h('button', { type: 'button', className: 'primary', disabled: true }, 'Сохранить');
  const cancel = h('button', { type: 'button', className: 'quiet' }, 'Отмена');
  const restore = h('button', { type: 'button', className: 'quiet' }, 'Вернуть исходный вид');
  save.addEventListener('click', () => finish(reset ? null : cells));
  cancel.addEventListener('click', () => finish());
  restore.addEventListener('click', () => {
    cells = cellsFor();
    reset = true;
    picked = null;
    status.textContent = 'Исходный вид будет восстановлен после сохранения.';
    render();
  });
  region.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (picked !== null) {
        const previous = picked;
        picked = null;
        render(previous);
      } else {
        finish();
      }
    }
  });

  function previewMove(from: number, to: number): void {
    const before = cells;
    cells = moveCell(cells, from, to);
    picked = null;
    if (cells !== before) {
      reset = false;
      status.textContent = `«${LABELS[cells[to]!]}» · ячейка ${to + 1}.`;
    }
    render(to);
  }

  function clearDrag(): void {
    target?.classList.remove('drop-target');
    grid.classList.remove('is-dragging');
    grid.querySelector('.drag-source')?.classList.remove('drag-source');
    dragging = null;
    target = null;
  }

  function render(focusCell?: number): void {
    save.disabled = reset ? !savedLayout : cells.every((id, index) => id === initial[index]);
    const options = TILE_IDS.filter((id) => !cells.includes(id)).map((id) => {
      const add = h('button', { type: 'button', className: 'link-button' }, `+ ${LABELS[id]}`);
      add.addEventListener('click', () => {
        const index = cells.indexOf(null);
        cells = cells.map((value, position) => position === index ? id : value);
        reset = false;
        picked = null;
        status.textContent = `Добавлена карточка «${LABELS[id]}».`;
        render(index);
      });
      return add;
    });
    hidden.replaceChildren(...options);
    hidden.hidden = !options.length;

    const slots = cells.map((id, index) => {
      const slot = h('div', {
        className: 'layout-slot', 'data-cell': String(index + 1), 'data-card': id ?? '',
      });
      const handle = h('button', {
        type: 'button', className: id ? 'layout-handle' : 'layout-empty',
        draggable: id ? 'true' : undefined,
        'aria-label': id ? `${LABELS[id]}, ячейка ${index + 1}` : `Пустая ячейка ${index + 1}`,
        'aria-pressed': id ? String(picked === index) : undefined,
      }, id ? h('span', { className: 'drag-grip', 'aria-hidden': 'true' }, '⠿') : null, id ? LABELS[id] : 'Пустая ячейка');
      handle.addEventListener('click', () => {
        if (picked !== null && picked !== index) {
          previewMove(picked, index);
        } else if (id) {
          picked = picked === index ? null : index;
          status.textContent = picked === null ? '' : `Выбрана карточка «${LABELS[id]}». Выберите ячейку назначения.`;
          render(index);
        }
      });
      slot.addEventListener('click', (event) => {
        if (picked !== null && picked !== index && !(event.target as HTMLElement).closest('button')) previewMove(picked, index);
      });
      handle.addEventListener('dragstart', (event) => {
        if (!id || !event.dataTransfer) return;
        picked = null;
        grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
        dragging = index;
        event.dataTransfer.setData('text/plain', id);
        event.dataTransfer.effectAllowed = 'move';
        grid.classList.add('is-dragging');
        slot.classList.add('drag-source');
      });
      handle.addEventListener('dragend', clearDrag);
      slot.addEventListener('dragover', (event) => {
        if (dragging === null) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        if (target === slot) return;
        target?.classList.remove('drop-target');
        target = slot;
        slot.classList.toggle('drop-target', dragging !== index);
      });
      slot.addEventListener('dragleave', (event) => {
        if (target !== slot || (event.relatedTarget instanceof Node && slot.contains(event.relatedTarget))) return;
        slot.classList.remove('drop-target');
        target = null;
      });
      slot.addEventListener('drop', (event) => {
        if (dragging === null) return;
        event.preventDefault();
        const from = dragging;
        clearDrag();
        previewMove(from, index);
      });
      if (!id) {
        slot.append(handle);
        return slot;
      }
      const remove = h('button', { type: 'button', className: 'quiet layout-hide', 'aria-label': `Скрыть карточку «${LABELS[id]}»` }, 'Скрыть');
      remove.addEventListener('click', () => {
        cells = cells.map((value) => value === id ? null : value);
        reset = false;
        picked = null;
        status.textContent = `Скрыта карточка «${LABELS[id]}».`;
        render(index);
      });
      const preview = h('div', { className: 'layout-preview', inert: true }, tiles[id]);
      slot.append(h('div', { className: 'layout-slot-head' }, handle, remove), preview);
      return slot;
    });
    grid.replaceChildren(...slots);
    if (focusCell !== undefined) slots[focusCell]?.querySelector('button')?.focus({ preventScroll: true });
  }

  region.append(
    h('div', { className: 'editor-heading' },
      h('h2', { id: 'dashboard-editor-title', tabindex: '-1' }, 'Раскладка карточек'),
      h('p', { className: 'meta' }, 'Перетащите карточку за заголовок или нажмите на неё, затем выберите ячейку.')),
    hidden,
    grid,
    h('div', { className: 'layout-actions' },
      h('div', { className: 'layout-actions-inner' },
        restore, status, h('div', { className: 'layout-confirm' }, cancel, save))),
  );
  render();
  return region;
}
