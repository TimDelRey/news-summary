Легенда: модули WP-20261213-006 поверх приложения WP-001/004 (Mermaid flowchart). Новое — NEW.

```mermaid
flowchart LR
  U[Пользователь] --> UI
  subgraph Browser["Браузер"]
    UI["ui: newsTile NEW + готовые плитки"]
    NS["state/newsSource NEW: NewsSource (StaticNewsSource)"]
    CN["content/news NEW: 10-15 реальных новостей"]
    ST["state/store: + likeNews, resetAdaptation"]
    DM["domain/news NEW: rankNews, explain, newsTileState, normalizeLikedNews"]
    SP["StoragePort: LocalStorageStorage"]
    KEY[("localStorage<br/>personal-calendar:state<br/>{version:1, state{..., spreads, likedNews}}")]
    LIVE["живой API (следующий срез)"]
  end
  UI --> ST
  UI --> NS
  UI --> DM
  NS --> CN
  ST --> SP
  SP --> KEY
  NS -.-> LIVE
```

Пунктир — будущая замена источника без изменений в домене и плитке.
