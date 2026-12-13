---
workPackageId: WP-20261213-001
acceptedAt: 2026-12-13T10:48:59.395Z
decisionIds: ["ADR-001", "ADR-002"]
status: accepted
returnTo: none
planningAllowed: true
---

## Applicable decisions
| id | path | rule (one line) |
|----|------|-----------------|
| ADR-001 | architecture/decisions/ADR-001-client-spa-stack.md | Клиентский SPA на TypeScript + Vite + Vitest без сервера и БД; логика AC только в `src/domain/` чистыми функциями; дата только через `Clock`, строки `YYYY-MM-DD`; хранение через `StoragePort`; тест на каждый AC (правило 4 уточнено ADR-002) |
| ADR-002 | architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | `LocalStorageStorage` по умолчанию; ключ `personal-calendar:state`, формат `{version:1, state}`; `load` и `save` не бросают исключений; localStorage только внутри адаптера; хранилище внедряется через конструктор |

## Contracts
Межплатформенных контрактов нет (single module, см. design/WP-20261213-001/contracts.md). Внутренние интерфейсы, на которые кодируется Developer:

| name | path |
|------|------|
| Clock `today(): LocalDate` | design/WP-20261213-001/contracts.md |
| StoragePort `load(): AppState`, `save(AppState): void` (реализации: `LocalStorageStorage` по умолчанию, `InMemoryStorage` для тестов) | design/WP-20261213-001/contracts.md |
| LocalStorageStorage: ключ, формат, поведение при сбоях | design/WP-20261213-001/contracts.md |
| Коды ошибок `FUTURE_DATE`, `NONEXISTENT_DATE`, `EMPTY_TITLE`, `FUTURE_DAY`, `NOT_SCHEDULED` | design/WP-20261213-001/contracts.md |
| Форма состояния `{profile?, habits[], marks[]}` (хранится в localStorage) | design/WP-20261213-001/contracts.md |

## NFR budgets
| metric | limit | verify when | path |
|--------|-------|-------------|------|
| Покрытие AC автотестами | 100% AC E1-FR1..FR4 и E1-BR1 | перед приёмкой WP (T12) | design/WP-20261213-001/nfr-budgets.md |
| Round-trip сохранения; битое хранилище не роняет приложение | автотест `LocalStorageStorage` и сценарий перезагрузки в T12 | перед приёмкой WP | design/WP-20261213-001/nfr-budgets.md |

Других NFR в срезе нет (N/A).

## Boundaries (out of slice)
Developer не расширяет и не переинтерпретирует без Architect:

- Остаток CR-007: «Стереть все данные», хранение вкусов и параметров адаптации, миграции схемы, синхронизация между вкладками. В WP входит только минимальное сохранение профиля, привычек и отметок (ADR-002).
- Снятие отметки, редактирование и удаление привычки: бэклог следующего среза.
- Развлечения (гороскоп, установка, Таро, кубик): CR-004.
- Новости, подбор, адаптация, движок ленты, ИИ-агент: CR-005, CR-006, CR-008; CORS и прокси (vision п.13).
- Сервер, БД, аккаунты, синхронизация (vision п.10).
- Выбор UI-фреймворка в рамках ADR-001 свободен, но правила ADR-001 не ослабляются.
- Состав списка тем интересов не определяется Developer самостоятельно: см. Open items.
- Новые ADR и контракты: только через Architect.

## Residual opens
Человек подтвердил, что они не блокируют старт.

| id | severity | вопрос | адресат | как действовать |
|----|----------|--------|---------|-----------------|
| Q-1 | medium | Состав фиксированного списка тем интересов (E1-FR1 AC-4); должен согласоваться с категориями источников новостей (CR-005) | BA | Список в данных `INTEREST_TOPICS`. Для тестов использовать черновик: политика, экономика, технологии, наука, спорт, культура, здоровье, происшествия. Состав не подтверждён, закрыть до приёмки WP |
| Q-2 | low | «Сегодня» = локальная дата браузера, неделя с понедельника | BA | Принято по умолчанию |
| Q-3 | low | Будущие дни календаря: те же три состояния, приглушённо | BA | Принято по умолчанию |
| Q-4 | low | Формулировка E1-FR4 AC-4 и E1-BR1 в `requirementIds` handoff | BA | Следовать plan.md |
| Q-6 | medium | Scope расширен ADR-002 (минимальная персистентность), а plan.md и CR-007 всё ещё относят сохранение к CR-007; FR на персистентность в каноне нет | BA | Developer следует ADR-002 и vision п.11; BA обновляет plan.md и CR-007 |

Q-1 и Q-6 переданы BA: design/WP-20261213-001/open-questions.md.

## Blockers returned (if any)
(none)
