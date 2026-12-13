# Связанные решения

Стек подтверждён человеком 2026-12-13, записан ADR-001.

| ADR id | Название | Путь | Правило | Статус |
|--------|----------|------|---------|--------|
| ADR-002 | Минимальная персистентность: StoragePort на localStorage (уточняет правило 4 ADR-001) | ../../architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | `LocalStorageStorage` по умолчанию; один ключ `personal-calendar:state` версии 1; `load` и `save` не бросают исключений; localStorage только внутри адаптера | accepted |
| ADR-001 | Стек клиентского SPA без сервера | ../../architecture/decisions/ADR-001-client-spa-stack.md | Клиентский SPA; домен на чистых функциях; Clock и StoragePort; тест на каждый AC | accepted |

## Правила дизайна, не требующие ADR (следуют из требований)

- D-1: домен без доступа к часам и DOM (Clock внедряется).
- D-2: даты как строки `YYYY-MM-DD`.
- D-3: `StoragePort` как единственная точка хранения (реализация по ADR-002).
