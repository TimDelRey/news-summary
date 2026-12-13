# Контекст и модули WP-20261213-007

```mermaid
flowchart LR
  subgraph UI[src/ui]
    NT[newsTile.ts: карточка, заглушка, Отменить, сброс]
    TILES[остальные плитки: новая разметка]
    CSS[styles.css: токены и стили элементов]
  end
  subgraph STATE[src/state]
    ST[store.ts: hideNews, restoreNews, resetAdaptation]
    LS[localStorageStorage.ts: hiddenNews, игнор likedNews]
  end
  subgraph DOM[src/domain]
    NEWS[news.ts: rankNews, topicHidden, newsTileState]
  end
  SRC[NewsSource: StaticNewsSource] --> NT
  NT -->|интересы, hiddenNews| NEWS
  NEWS -->|RankedNews с hidden и reasons| NT
  NT -->|hide / restore / reset| ST
  ST --> LS
  LS --> KV[(localStorage personal-calendar:state version 1)]
```

Что меняется относительно WP-006: поле `likedNews` и методы `likeNews` заменяются `hiddenNews` и `hideNews`/`restoreNews`; домен получает нижний предел веса 0; UI получает заглушку и «Отменить»; `styles.css` и разметка всех плиток обновляются без смены поведения.
