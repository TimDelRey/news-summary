# Контракты

None — single module. Один клиентский контейнер, нет вызовов между платформами, нет внешнего API, поэтому platform-contract не нужен.

Внутренние интерфейсы (не межплатформенные, фиксируются типами в коде):

| Интерфейс | Сигнатура | Совместимость |
|-----------|-----------|---------------|
| Clock | `today(): LocalDate` | Заменяется в тестах |
| StoragePort | `load(): AppState`, `save(AppState): void` | Реализации: `InMemoryStorage` (тесты), `LocalStorageStorage` (по умолчанию, ADR-002). `load` и `save` не бросают исключений |
| LocalStorageStorage | ключ `personal-calendar:state`, значение `{version: 1, state: AppState}`; конструктор принимает `{getItem, setItem}` | Битое, пустое или неизвестной версии содержимое даёт пустое состояние; ошибка записи не прерывает сессию. Миграции версий — CR-007 |
| Коды ошибок | `FUTURE_DATE`, `NONEXISTENT_DATE`, `EMPTY_TITLE`, `FUTURE_DAY`, `NOT_SCHEDULED` | Тексты сообщений в UI, коды в тестах |

Форма состояния (хранится в localStorage): `{ profile?: {birthDate, interests[]}, habits: [{id, title, schedule, createdOn}], marks: [{habitId, date}] }`.
