---
workPackageId: WP-20261213-001
designPackagePath: design/WP-20261213-001/
decisionIds: [ADR-001, ADR-002]
generated: 2026-12-13
---

# Context slice — WP-20261213-001

## In slice

### Decisions

| id | path | rule (one line) |
|----|------|-----------------|
| ADR-001 | architecture/decisions/ADR-001-client-spa-stack.md | Клиентский SPA на TypeScript + Vite + Vitest без сервера и БД; логика AC только в `src/domain/` чистыми функциями; дата только через `Clock`, строки `YYYY-MM-DD`; хранение через `StoragePort`; тест на каждый AC (правило 4 уточнено ADR-002) |
| ADR-002 | architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | `LocalStorageStorage` по умолчанию; ключ `personal-calendar:state`, формат `{version:1, state}`; `load` и `save` не бросают исключений; localStorage только внутри адаптера; хранилище внедряется через конструктор |

### Contracts

Межплатформенных контрактов нет (single module, см. design/WP-20261213-001/contracts.md). Внутренние интерфейсы, на которые кодируется Developer:

| name | path |
|------|------|
| Clock `today(): LocalDate` | design/WP-20261213-001/contracts.md |
| StoragePort `load(): AppState`, `save(AppState): void` (реализации: `LocalStorageStorage` по умолчанию, `InMemoryStorage` для тестов) | design/WP-20261213-001/contracts.md |
| LocalStorageStorage: ключ, формат, поведение при сбоях | design/WP-20261213-001/contracts.md |
| Коды ошибок `FUTURE_DATE`, `NONEXISTENT_DATE`, `EMPTY_TITLE`, `FUTURE_DAY`, `NOT_SCHEDULED` | design/WP-20261213-001/contracts.md |
| Форма состояния `{profile?, habits[], marks[]}` (хранится в localStorage) | design/WP-20261213-001/contracts.md |

### NFR budgets

| metric | limit | verify when | path |
|--------|-------|-------------|------|
| Покрытие AC автотестами | 100% AC E1-FR1..FR4 и E1-BR1 | перед приёмкой WP (T12) | design/WP-20261213-001/nfr-budgets.md |
| Round-trip сохранения; битое хранилище не роняет приложение | автотест `LocalStorageStorage` и сценарий перезагрузки в T12 | перед приёмкой WP | design/WP-20261213-001/nfr-budgets.md |

Других NFR в срезе нет (N/A).

### Must-read

- `design/WP-20261213-001/index.md` — required — структура модулей и правила дизайна
- `design/WP-20261213-001/diagrams/domain-rules.md` — required — таблица зодиака, возраст, серия, состояние дня
- `design/WP-20261213-001/diagrams/mark-sequence.md` — required — критический путь отметки
- `design/WP-20261213-001/diagrams/context.md` — required — границы модулей и шов хранилища
- `design/WP-20261213-001/features.md` — required — фичи, истории, критерии готовности
- `design/WP-20261213-001/contracts.md` — required — Clock, StoragePort, коды ошибок
- `architecture/decisions/ADR-001-client-spa-stack.md` — required — обязательные правила
- `architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md` — required — персистентность в этом WP
- `wp/WP-20261213-001/plan.md` — required — задачи T1–T12 и трассировка к AC
- `epics/E1-epic/E1-FR1.md`, `E1-FR2.md`, `E1-FR3.md`, `E1-FR4.md` — required — критерии приёмки
- `br/E1-BR1.md` — required — правило отметки по дням
- `vision.md` — background — границы продукта, п.10 и п.11
- `docs/01_ЛИЧНЫЙ_КАЛЕНДАРЬ.md` — background — «Как проверить»

Кода в репозитории ещё нет: Developer создаёт каркас по ADR-001 и подключает `LocalStorageStorage` по ADR-002.

## Out of slice

Developer не расширяет и не переинтерпретирует без Architect:

- Остаток CR-007: «Стереть все данные», хранение вкусов и параметров адаптации, миграции схемы, синхронизация между вкладками. В WP входит только минимальное сохранение профиля, привычек и отметок (ADR-002).
- Снятие отметки, редактирование и удаление привычки: бэклог следующего среза.
- Развлечения (гороскоп, установка, Таро, кубик): CR-004.
- Новости, подбор, адаптация, движок ленты, ИИ-агент: CR-005, CR-006, CR-008; CORS и прокси (vision п.13).
- Сервер, БД, аккаунты, синхронизация (vision п.10).
- Выбор UI-фреймворка в рамках ADR-001 свободен, но правила ADR-001 не ослабляются.
- Состав списка тем интересов не определяется Developer самостоятельно: см. Open items.
- Новые ADR и контракты: только через Architect.

## Non-negotiables

- Никакого сервера и БД; состояние в браузере (localStorage).
- Логика AC только в `src/domain/`, без DOM и без прямого `Date.now()`/`new Date()`.
- «Сегодня» только из `Clock` (локальная дата браузера); неделя с понедельника (пн=1).
- Даты как строки `YYYY-MM-DD`, без арифметики на `Date` по часовым поясам.
- Хранение только через `StoragePort`; по умолчанию `LocalStorageStorage` (ADR-002); `load` и `save` не бросают исключений; прямых обращений к `localStorage` вне адаптера нет.
- Профиль, привычки и отметки сохраняются после каждой команды и восстанавливаются при запуске.
- E1-BR1: сегодня и прошлое отмечать можно, будущее нельзя (`FUTURE_DAY`).
- Серия: по запланированным дням подряд, несделанная сегодняшняя отметка серию не обнуляет.
- Список тем интересов задаётся данными `INTEREST_TOPICS`, не размазывается по коду.
- Каждый AC имеет автотест на Vitest, запускаемый без браузера.

## Open items

Человек подтвердил, что они не блокируют старт.

| id | severity | вопрос | адресат | как действовать |
|----|----------|--------|---------|-----------------|
| Q-1 | medium | Состав фиксированного списка тем интересов (E1-FR1 AC-4); должен согласоваться с категориями источников новостей (CR-005) | BA | Список в данных `INTEREST_TOPICS`. Для тестов использовать черновик: политика, экономика, технологии, наука, спорт, культура, здоровье, происшествия. Состав не подтверждён, закрыть до приёмки WP |
| Q-2 | low | «Сегодня» = локальная дата браузера, неделя с понедельника | BA | Принято по умолчанию |
| Q-3 | low | Будущие дни календаря: те же три состояния, приглушённо | BA | Принято по умолчанию |
| Q-4 | low | Формулировка E1-FR4 AC-4 и E1-BR1 в `requirementIds` handoff | BA | Следовать plan.md |
| Q-6 | medium | Scope расширен ADR-002 (минимальная персистентность), а plan.md и CR-007 всё ещё относят сохранение к CR-007; FR на персистентность в каноне нет | BA | Developer следует ADR-002 и vision п.11; BA обновляет plan.md и CR-007 |

Q-1 и Q-6 переданы BA: design/WP-20261213-001/open-questions.md.
