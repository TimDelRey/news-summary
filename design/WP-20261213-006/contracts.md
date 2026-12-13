# Контракты

None — single module. Внешних API нет (набор зафиксирован); живой API — следующий срез.

| Интерфейс | Сигнатура | Совместимость |
|-----------|-----------|---------------|
| NewsItem | `{id, title, source, publishedAt: LocalDate, url (https), imageUrl?, tags: readonly string[]}` | `id` стабилен после выпуска (ADR-002 правило 15); теги из `INTEREST_TOPICS` |
| NewsSource | `load(): Promise<readonly NewsItem[]>` | `StaticNewsSource` сейчас; живой источник заменит реализацию |
| RankOptions / rankNews | `{interests, likedIds, onlyMine}` → `RankedNews[]` (`item, score, reasons`) | Константы `INTEREST_BONUS=3`, `LIKE_STEP=1` описываются в README |
| newsTileState | `(items \| null, options) → loading \| empty(no-news \| no-matching) \| ready` | — |
| Store | `likeNews(newsId): void`, `resetAdaptation(): boolean` (true — было что сбрасывать) | Прежние методы без изменений |
| AppState | `likedNews?: string[]` | Аддитивно, версия формата 1 |
| Контент | `NEWS_ITEMS: readonly NewsItem[]`, 10–15 штук | Проверяется тестом структуры; ссылки проверяет Developer вручную |
| Зависимость | `INTEREST_TOPICS`, `profile.interests` (WP-001), `h()`/`mount()` (ui) | Без изменений |
