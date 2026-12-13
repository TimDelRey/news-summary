---
workPackageId: WP-20261213-006
designPackagePath: design/WP-20261213-006/
decisionIds: [ADR-001, ADR-002]
generated: 2026-12-13
---

# Context slice — WP-20261213-006

## In slice

### Decisions

| id | path | rule (one line) |
|----|------|-----------------|
| ADR-001 | architecture/decisions/ADR-001-client-spa-stack.md | Клиентский SPA TypeScript + Vite + Vitest без сервера; логика AC только в `src/domain/` чистыми функциями; дата из `Clock`; хранение через `StoragePort`; тест на каждый AC |
| ADR-002 | architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | Один ключ `personal-calendar:state`, `{version:1, state}`, версия остаётся 1. Поправка 2 (правила 13–16): отметки «интересно» в `AppState.likedNews`; веса вычисляются, не хранятся; нормализация по одной записи (строки, без повторов, ≤200 симв., ≤500); `id` новостей стабильны; изменять только `store.likeNews`/`resetAdaptation`; сброс удаляет только `likedNews` |

### Contracts

Межплатформенных контрактов нет (single module). Внутренние: `NewsItem`, `NewsSource`, `rankNews`/`RankOptions`, `newsTileState`, `Store.likeNews`/`resetAdaptation`, `AppState.likedNews`, контент `NEWS_ITEMS`. См. design/WP-20261213-006/contracts.md.

### NFR budgets

| metric | limit | verify when | path |
|--------|-------|-------------|------|
| Покрытие AC | 100%: E1-FR7 (4), E1-FR8 (5), E1-FR9 (4), E1-FR10 (4), E1-BR3 | перед приёмкой (T12) | design/WP-20261213-006/nfr-budgets.md |
| Состав набора | 10–15; уникальные `id`/`url`; https; теги из `INTEREST_TOPICS`; корректные даты | тест структуры | design/WP-20261213-006/nfr-budgets.md |
| Реальность и доступность ссылок | все ссылки ведут на оригинал | ручная проверка Developer, `dev/acceptance.md` | design/WP-20261213-006/nfr-budgets.md |
| Устойчивость хранения | повреждённые `likedNews` не удаляют остальное состояние | тесты хранилища и store | design/WP-20261213-006/nfr-budgets.md |
| Детерминизм ленты | один вход — один порядок | юнит-тесты `rankNews` | design/WP-20261213-006/nfr-budgets.md |

### Must-read

- `design/WP-20261213-006/index.md` — required — структура, правила дизайна
- `design/WP-20261213-006/diagrams/domain-rules.md` — required — счёт, порядок, «почему», состояния, формат
- `design/WP-20261213-006/diagrams/like-sequence.md` — required — путь «интересно → пересчёт → сброс»
- `design/WP-20261213-006/diagrams/context.md` — required — модули и хранение
- `design/WP-20261213-006/features.md` — required — фичи, истории, критерии готовности
- `design/WP-20261213-006/contracts.md` — required — интерфейсы
- `design/WP-20261213-006/change-intent.json` — required — каркас кода и правки (проверен: `tsc`, 210 тестов)
- `architecture/decisions/ADR-001-client-spa-stack.md`, `ADR-002-localstorage-persistence-in-wp001.md` — required — обязательные правила
- `wp/WP-20261213-006/plan.md` — required — задачи T1–T12 и трассировка
- `epics/E1-epic/E1-FR7.md`…`E1-FR10.md` (FR9 и FR10 версии 2), `br/E1-BR3.md` — required — критерии приёмки
- `cr/CR-005.md`, `cr/CR-006.md`, `cr/CR-008.md`, `cr/CR-011.md` — background — решения клиента, упрощённый скоуп, сохранение адаптации
- `src/state/store.ts`, `src/state/storage.ts`, `src/state/localStorageStorage.ts` — required — расширяемые модули
- `src/domain/profile.ts` — required — `INTEREST_TOPICS`, интересы профиля
- `src/ui/tarotTile.ts`, `src/ui/horoscopeTile.ts`, `src/ui/dom.ts`, `src/ui/entertainmentBadge.ts`, `src/main.ts` — required — образец плиток и подключения
- `src/acceptance/entertainment.test.ts`, `src/acceptance/reload.test.ts` — background — образец приёмочных тестов
- `vision.md` — background — отступление этого среза от решений 1–4, 6–8, 14 фиксируется в README

## Out of slice

Developer не расширяет без Architect:

- Живое получение новостей, опрос и перебор источников, сообщение о недоступности источника, CORS-прокси (vision п.13): следующий срез; порт `NewsSource` — шов, но живая реализация не пишется.
- ИИ-агент, резервные алгоритмы, собственная модель по анализу медиаплощадок.
- Отметка «не интересно», скрытие новостей, снятие отметки.
- «Стереть все данные» (должно очищать и `likedNews`, и `spreads`) и остальное из CR-007: миграции формата, сообщение о повреждённых данных.
- Поведение профиля, привычек, календаря, развлечений: не меняется, кроме правок по `change-spec.json`.
- Повышение версии формата, второй ключ localStorage, хранение вычисленных весов.
- Новые ADR и контракты: только через Architect.

## Non-negotiables

- Счёт новости = Σ по тегам `(тег ∈ интересов ? INTEREST_BONUS=3 : 0) + число отметок по тегу × LIKE_STEP=1`; порядок: счёт убыв., дата публикации убыв., `id`; без интересов и отметок — «новые выше».
- Веса не хранятся и вычисляются из `likedNews`; повторная отметка той же новости ничего не меняет; отметки с неизвестным `id` игнорируются при расчёте, но не удаляются.
- «Почему» строится чистой функцией домена из интересов и отметок; после сброса отметки в нём не упоминаются.
- Новости только реальные (E1-BR3): русский язык, авторитетные источники, рабочие https-ссылки на оригинал; вымысел недопустим; Developer проверяет каждую ссылку вручную и фиксирует дату проверки в `design/WP-20261213-006/dev/acceptance.md`.
- Теги новостей только из `INTEREST_TOPICS`, минимум один; `id` новостей стабильны.
- UI без `innerHTML`; ссылки `https` + `target="_blank" rel="noopener noreferrer"`; картинка с `referrerpolicy="no-referrer"`, при ошибке или отсутствии — заглушка по теме.
- Источник новостей только через порт `NewsSource`; ошибка источника не роняет плитку (пустое состояние).
- Расклады и `likedNews` меняются только через store; `localStorage` вне адаптера не используется.
- README обязан содержать: сигналы адаптации, начальные веса, правило изменения весов (значения равны константам), ограничения, происхождение набора, где хранится состояние и как сбросить, явное отступление от vision.
- Каждый AC (E1-FR7 AC-1…4, E1-FR8 AC-1…5, E1-FR9 AC-1…4, E1-FR10 AC-1…4, E1-BR3) имеет автотест в окружении `node`.

## Open items

Не блокируют старт; высоких нет. Закрытых: Q-1.

| id | severity | вопрос | адресат | как действовать |
|----|----------|--------|---------|-----------------|
| Q-1 | closed | Сохранение адаптации закрыто BA (CR-011, E1-FR9 AC-4, E1-FR10 AC-4, T11); остаток для CR-007: «Стереть все данные» очищает `likedNews` и `spreads` | BA | Закрыт |
| Q-2 | low | E1-BR3 нет в `requirementIds` handoff | BA | Учтён в change-spec |
| Q-3 | low | Числа весов: 3 и 1, начальный 0 | BA | Принято, в README |
| Q-4 | low | Отметка повышает вес каждого тега; повтор не меняет | BA | Принято |
| Q-5 | low | «Только мои темы» без интересов — пустое состояние; переключатель не сохраняется | BA | Принято |
| Q-6 | low | Ошибка источника — пустое состояние | BA | Принято |
| Q-7 | low | Ссылки и картинки устаревают | Developer | README и `dev/acceptance.md` |
| Q-8 | low | Хранятся отметки, веса вычисляются из них; поведение AC-4 то же | BA | Принято |

Подробности: design/WP-20261213-006/open-questions.md.
