Легенда: контейнеры и границы модулей WP-20261213-001 (Mermaid flowchart).

```mermaid
flowchart LR
  U[Пользователь] --> UI
  subgraph Browser["Браузер (единственный контейнер)"]
    UI["ui: плитки профиля, привычек, дня, календаря"]
    ST["state/store: команды и выбранный день/месяц"]
    DM["domain: даты, профиль, привычки, история (чистые функции)"]
    CK["state/clock: today()"]
    SP["state/storage: StoragePort"]
    MEM["InMemoryStorage (тесты)"]
    LS["LocalStorageStorage (этот WP, ADR-002)"]
  end
  UI --> ST
  ST --> DM
  ST --> CK
  ST --> SP
  SP --> MEM
  SP --> LS
```

Приложение использует LocalStorageStorage; InMemoryStorage подставляется в тестах. Домен и UI о реализации не знают.
