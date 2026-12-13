Легенда: модули WP-20261213-004 поверх готового приложения WP-001 (Mermaid flowchart). Новое — с пометкой NEW.

```mermaid
flowchart LR
  U[Пользователь] --> UI
  subgraph Browser["Браузер"]
    UI["ui: horoscopeTile NEW, tarotTile NEW, badge NEW, готовые плитки"]
    ST["state/store: + rollTarot(day)"]
    DM["domain: tarot NEW, horoscope NEW, entertainment NEW, profile, dates"]
    CT["content NEW: tarotCards, horoscopes"]
    CK["state/clock"]
    RN["state/random NEW: Random порт"]
    SP["StoragePort: LocalStorageStorage"]
    KEY[("localStorage<br/>personal-calendar:state<br/>{version:1, state{..., spreads}}")]
  end
  UI --> ST
  UI --> DM
  UI --> CT
  ST --> DM
  ST --> CK
  ST --> RN
  ST --> SP
  SP --> KEY
```

Расклады лежат в том же ключе и формате, что профиль и привычки (ADR-002, поправка 1).
