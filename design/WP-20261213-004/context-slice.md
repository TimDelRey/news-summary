---
workPackageId: WP-20261213-004
designPackagePath: design/WP-20261213-004/
decisionIds: [ADR-001, ADR-002]
generated: 2026-12-13
---

# Context slice — WP-20261213-004

## In slice

### Decisions

| id | path | rule (one line) |
|----|------|-----------------|
| ADR-001 | architecture/decisions/ADR-001-client-spa-stack.md | Клиентский SPA TypeScript + Vite + Vitest без сервера; логика AC только в `src/domain/` чистыми функциями; дата только из `Clock`; хранение через `StoragePort`; тест на каждый AC |
| ADR-002 | architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | `LocalStorageStorage` по умолчанию, ключ `personal-calendar:state`, `{version:1, state}`. Поправка 1 (правила 8–12): расклады в `AppState.spreads` (`{date, rolls}`), версия формата остаётся 1, повреждённые расклады отбрасываются по одному, порядок колоды — часть формата, изменять расклады только через `store.rollTarot` |

### Contracts

Межплатформенных контрактов нет (single module). Внутренние интерфейсы: `Random`, `Store.rollTarot`, `AppState.spreads`, коды ошибок `TAROT_*`, контент-пулы, `ENTERTAINMENT_LABEL`, зависимость от `zodiacSign`/`ZODIAC_TABLE` WP-001. Все в design/WP-20261213-004/contracts.md.

### NFR budgets

| metric | limit | verify when | path |
|--------|-------|-------------|------|
| Покрытие AC | 100% AC E1-FR5 (5), E1-FR6 (9), E1-BR2 | перед приёмкой (T13) | design/WP-20261213-004/nfr-budgets.md |
| Равновероятность и переброс | значения 79–100 и дубли перебрасываются, 1 и 78 достижимы | юнит-тесты `drawRoll` | design/WP-20261213-004/nfr-budgets.md |
| Устойчивость хранения | повреждённый расклад не удаляет профиль, привычки, отметки | тесты хранилища и store | design/WP-20261213-004/nfr-budgets.md |
| Полнота контента | 78 карт, пулы ≥7 на знак и ≥21 установок, ключи = `ZODIAC_TABLE` | тесты контента | design/WP-20261213-004/nfr-budgets.md |

### Must-read

- `design/WP-20261213-004/index.md` — required — структура, правила дизайна
- `design/WP-20261213-004/diagrams/domain-rules.md` — required — порядок колоды, бросок, состояния плитки, формат
- `design/WP-20261213-004/diagrams/tarot-roll-sequence.md` — required — критический путь броска
- `design/WP-20261213-004/diagrams/context.md` — required — модули и хранение
- `design/WP-20261213-004/features.md` — required — фичи, истории, критерии готовности
- `design/WP-20261213-004/contracts.md` — required — интерфейсы и контент
- `design/WP-20261213-004/change-intent.json` — required — каркас кода и правки (проверен: `tsc`, 158 тестов)
- `architecture/decisions/ADR-001-client-spa-stack.md`, `ADR-002-localstorage-persistence-in-wp001.md` — required — обязательные правила
- `wp/WP-20261213-004/plan.md` — required — задачи T1–T13 и трассировка
- `epics/E1-epic/E1-FR5.md`, `E1-FR6.md`, `br/E1-BR2.md` — required — критерии приёмки
- `cr/CR-010.md`, `cr/CR-009.md` — background — решения клиента
- `src/state/store.ts`, `src/state/storage.ts`, `src/state/localStorageStorage.ts` — required — расширяемые модули
- `src/domain/dates.ts`, `src/domain/profile.ts`, `src/domain/errors.ts` — required — расширяемые модули и зодиак
- `src/ui/` (`dayList.ts`, `profileTile.ts`, `messages.ts`, `dom.ts`), `src/main.ts` — required — образец плиток и подключения
- `src/acceptance/acceptance.test.ts`, `src/acceptance/reload.test.ts` — background — образец приёмочных тестов

## Out of slice

Developer не расширяет без Architect:

- Остаток CR-007: «Стереть все данные» (в том числе расклады), вкусы и адаптация, миграции формата, сообщение о повреждённых данных.
- Новости, подбор, адаптация, движок ленты, ИИ-агент (CR-005, CR-006, CR-008).
- Внешний API гороскопа (только как опция, не в этом WP).
- Привычки, профиль и календарь WP-001: поведение не меняется; допустимы лишь правки по `change-spec.json`.
- Повышение версии формата хранения, второй ключ localStorage, изменение порядка колоды.
- Новые ADR и контракты: только через Architect.

## Non-negotiables

- Логика расклада и выбора текста только в `src/domain/`, без DOM и прямого `Date.now()`/`new Date()`/`Math.random()`; случайность только через `Random`, `Math.random` только в `SystemRandom`.
- «Сегодня» только из `Clock`; будущий день — `TAROT_FUTURE_DAY`, прошедший — `TAROT_PAST_DAY`, пятый бросок — `TAROT_SPREAD_COMPLETE`.
- Бросок: два d10, `00` = 100; значения >78 и дубли в раскладе перебрасываются; число броска = принятое значение 1..78 = номер карты в колоде.
- Расклады хранятся только в `AppState.spreads`; изменяются только через `store.rollTarot`; `localStorage` вне адаптера не используется.
- Повреждённый расклад отбрасывается по одному; профиль, привычки и отметки не теряются; версия формата остаётся 1.
- Гороскоп и установка выбираются детерминированно: `(fnv1a(sign) + epochDay(day)) mod N`; без даты рождения скрыты оба.
- `ENTERTAINMENT_LABEL` на плитке гороскопа и на плитке Таро с результатом броска всегда.
- Тексты гороскопов, установок и 78 толкований оригинальные; Developer письменно подтверждает оригинальность в `design/WP-20261213-004/dev/acceptance.md`.
- Каждый AC (E1-FR5 AC-1…5, E1-FR6 AC-1…9, E1-BR2) имеет автотест; тесты работают в окружении `node` без jsdom, состояния плиток определяются чистыми функциями.

## Open items

Не блокируют старт; высоких нет.

| id | severity | вопрос | адресат | как действовать |
|----|----------|--------|---------|-----------------|
| Q-1 | low | E1-BR2 нет в `requirementIds` handoff BA | BA | Учтён в change-spec |
| Q-2 | low | Число броска = принятое значение 1..78 | BA | Принято по умолчанию |
| Q-3 | low | После полуночи сегодняшний расклад становится прошлым (только просмотр) | BA | Принято по умолчанию |
| Q-4 | low | Неполный расклад сохраняется и продолжается после перезагрузки | BA | Принято по плану |
| Q-5 | low | Подтверждение оригинальности текстов | Developer | `dev/acceptance.md` при сдаче |
| Q-6 | info | CR-007 должен очищать `spreads` при «Стереть все данные» | BA | В ADR-002 последствиях |

Подробности: design/WP-20261213-004/open-questions.md.
