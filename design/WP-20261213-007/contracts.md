# Контракты

None — single module. Внешних API нет.

| Интерфейс | Сигнатура | Совместимость |
|-----------|-----------|---------------|
| RankOptions | `{interests, hiddenIds, onlyMine}` (было `likedIds`) | Ломающее изменение внутреннего API; все вызовы в проекте обновляются (каркас и Developer) |
| RankedNews | `{item, topic, score, hidden: boolean, reasons: string[]}` | `hidden` добавлено |
| rankNews / newsTileState | как раньше, вход `hiddenIds` | Состояния `loading`/`empty`/`ready` без изменений |
| Константы | `INTEREST_BONUS = 3`, `HIDE_STEP = 1` (вместо `LIKE_STEP`), `MAX_HIDDEN = 500` | README ссылается на константы |
| topicHidden | `(items, hiddenIds) → Record<tag, count>` (вместо `topicLikes`) | — |
| Store | `hideNews(id): void`, `restoreNews(id): void`, `resetAdaptation(): boolean` (вместо `likeNews`) | Повтор `hideNews` и `restoreNews` отсутствующего — без эффекта и без уведомления |
| AppState | `hiddenNews?: string[]` (вместо `likedNews`) | Аддитивно к версии формата 1; старое поле игнорируется |
| Разметка | `data-test` из `diagrams/domain-rules.md` | Приёмочные тесты и ручная проверка опираются на эти атрибуты |
