export const TILE_IDS = ['habits', 'calendar', 'news', 'horoscope', 'tarot'] as const;
export type TileId = typeof TILE_IDS[number];

export const CELL_COUNT = 6;
export type TileCells = Array<TileId | null>;

export interface DashboardTile {
  id: TileId;
  visible: boolean;
  cell?: number;
}

const DEFAULT_CELLS: ReadonlyArray<TileId | null> = ['news', 'habits', 'calendar', 'horoscope', 'tarot', null];

export function normalizeLayout(value: unknown): DashboardTile[] | undefined {
  if (!Array.isArray(value)) return;
  const tiles = new Map<TileId, DashboardTile>();
  const occupied = new Set<number>();
  for (const tile of value) {
    if (!tile || !TILE_IDS.includes(tile.id) || typeof tile.visible !== 'boolean' || tiles.has(tile.id)) continue;
    const validCell = tile.visible && Number.isInteger(tile.cell) && tile.cell >= 0 && tile.cell < CELL_COUNT && !occupied.has(tile.cell);
    const cell: number | undefined = validCell ? tile.cell : undefined;
    if (cell !== undefined) occupied.add(cell);
    tiles.set(tile.id, { id: tile.id, visible: tile.visible, ...(cell === undefined ? {} : { cell }) });
  }
  if (tiles.size === 0) return;
  for (const id of TILE_IDS) {
    if (!tiles.has(id)) tiles.set(id, { id, visible: true });
  }
  return [...tiles.values()];
}

export function cellsFor(layout?: readonly DashboardTile[]): TileCells {
  if (!layout) return [...DEFAULT_CELLS];
  const cells: TileCells = Array<TileId | null>(CELL_COUNT).fill(null);
  const visible = layout.filter((tile) => tile.visible);
  for (const { id, cell } of visible) {
    if (cell !== undefined) cells[cell] = id;
  }
  for (const { id, cell } of visible) {
    if (cell === undefined) cells[cells.indexOf(null)] = id;
  }
  return cells;
}

export function layoutFor(cells: readonly (TileId | null)[]): DashboardTile[] {
  return TILE_IDS.map((id) => {
    const cell = cells.indexOf(id);
    return cell === -1 ? { id, visible: false } : { id, visible: true, cell };
  });
}

export function moveCell(cells: TileCells, from: number, to: number): TileCells {
  if (!cells[from] || !Number.isInteger(to) || to < 0 || to >= cells.length || from === to) return cells;
  const next = [...cells];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}
