---
workPackageId: WP-20261213-007
designPackagePath: design/WP-20261213-007/
decisionIds: [ADR-001, ADR-002]
generated: 2026-12-13
---

# Context slice — WP-20261213-007

## In slice

### Decisions

| id | path | rule (one line) |
|----|------|-----------------|
| ADR-001 | architecture/decisions/ADR-001-client-spa-stack.md | Клиентский SPA TypeScript + Vite + Vitest без сервера; логика AC только в `src/domain/` чистыми функциями; дата из `Clock`; хранение через `StoragePort`; тест на каждый AC |
| ADR-002 | architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | Один ключ `personal-calendar:state`, `{version:1, state}`. Поправка 3 (правила 17–20): `AppState.hiddenNews` вместо `likedNews`; `likedNews` игнорируется и не попадает в состояние; нормализация по одной записи; вес темы `max(0, …)`; изменять только `store.hideNews`/`restoreNews`/`resetAdaptation`; сброс удаляет только `hiddenNews` |

### Contracts

Межплатформенных контрактов нет (single module). Внутренние: `RankOptions.hiddenIds`, `RankedNews.hidden`, `Store.hideNews`/`restoreNews`/`resetAdaptation`, `AppState.hiddenNews`, `data-test` разметки. См. design/WP-20261213-007/contracts.md.

### NFR budgets

| metric | limit | verify when | path |
|--------|-------|-------------|------|
| Покрытие AC | 100%: E1-FR11 (5), E1-FR12 (7), E1-FR13 (4) | перед приёмкой (T14) | design/WP-20261213-007/nfr-budgets.md |
| Регрессия | тесты E1-FR1…FR7 зелёные | `npm test` | design/WP-20261213-007/nfr-budgets.md |
| E1-NFR2 цельность и стили | 7 `section.tile`; единая иерархия; состояния `:hover`, `:focus-visible`, `:disabled` у всех элементов | ручной осмотр по прототипу | design/WP-20261213-007/nfr-budgets.md |
| Доступность стилей | видимый фокус; контраст не ниже 4.5:1 | ручная проверка, `dev/acceptance.md` | design/WP-20261213-007/nfr-budgets.md |
| E1-NFR1 адаптивность | 375, 768, 1280 px без прокрутки вбок; `responsive.test.ts` зелёный | ручная проверка и тест | design/WP-20261213-007/nfr-budgets.md |
| Устойчивость хранения | старое `likedNews` и повреждённое `hiddenNews` не обнуляют остальное | тесты (в каркасе) | design/WP-20261213-007/nfr-budgets.md |

### Must-read

- `design/WP-20261213-007/index.md` — required — структура, правила дизайна
- `design/WP-20261213-007/diagrams/domain-rules.md` — required — вес, порядок, «почему», формат, `data-test`
- `design/WP-20261213-007/diagrams/hide-sequence.md` — required — путь скрытия, «Отменить», сброс, перезагрузка
- `design/WP-20261213-007/diagrams/context.md` — required — модули и хранение
- `design/WP-20261213-007/features.md` — required — фичи, истории, критерии готовности
- `design/WP-20261213-007/contracts.md` — required — интерфейсы
- `design/WP-20261213-007/change-intent.json` — required — каркас кода (проверен на копии)
- `architecture/decisions/ADR-001-client-spa-stack.md`, `ADR-002-localstorage-persistence-in-wp001.md` — required — обязательные правила, поправка 3
- `wp/WP-20261213-007/plan.md` — required — задачи T1–T14 и трассировка
- `epics/E1-epic/E1-FR11.md`, `E1-FR12.md`, `E1-FR13.md`, `E1-NFR2.md`, `br/E1-BR2.md`, `br/E1-BR3.md` — required — критерии приёмки и ограничения
- `redesign-prototype.html` — required — визуальный ориентир (не показывает часть функций, они остаются)
- `cr/CR-015.md`, `cr/CR-016.md` — background — решения клиента
- `src/ui/*.ts`, `src/ui/styles.css`, `src/ui/responsive.test.ts`, `src/main.ts`, `index.html` — required — расширяемые модули
- `src/acceptance/news.test.ts`, `src/content/news.test.ts`, `design/WP-20261213-006/dev/` — background — прежние приёмочные тесты и трассировка, переписываются под FR11…FR13

## Out of slice

Developer не расширяет без Architect:

- Живой API новостей, ИИ-агент, «Стереть все данные» (должно очищать `hiddenNews` и `spreads`) и остаток CR-007: миграции формата, сообщение о повреждённых данных.
- Положительный сигнал адаптации («Интересно»), отрицательные веса, перенос старых отметок «интересно».
- Новые функции помимо «Отменить»; удаление или упрощение существующих функций ради макета прототипа.
- Изменение правил домена вне каркаса (формула веса, порядок, формат хранения) и новая версия формата.
- Вывод из действия E1-FR8, FR9, FR10 и правка канона BA.
- Новые ADR и контракты: только через Architect.

## Non-negotiables

- Вес тега = `max(0, (интерес ? 3 : 0) − скрытых × 1)`; счёт новости — сумма по тегам; порядок: счёт убыв., дата убыв., `id`; без интересов и скрытых — «новые выше».
- Скрытие меняет только `store.hideNews`/`restoreNews`/`resetAdaptation`; UI не хранит копию скрытых id; `localStorage` только через адаптер.
- «Почему» строит чистая функция домена; после «Отменить» и сброса понижение не упоминается.
- На карточке нет действия «Интересно»; заглушка с текстом «Скрыто, таких новостей будет меньше» и «Отменить».
- Бейдж «Развлекательное» у каждого развлекательного элемента отдельно.
- Стили только через `styles.css` и переменные `:root`, без inline-стилей; у элементов `:hover`, `:focus-visible`, `:disabled`; фокус не скрывается.
- Все принятые функции остаются; тесты E1-FR1…FR7 зелёные; `responsive.test.ts` зелёный.
- UI без `innerHTML`; ссылки https с `noopener noreferrer`; внешние сервисы (шрифты, картинки) перечислены в README.
- Каждый AC (E1-FR11 AC-1…5, E1-FR12 AC-1…7, E1-FR13 AC-1…4) имеет автотест в окружении `node`.

## Open items

Не блокируют старт. Закрытых: Q-4 (старые отметки).

| id | Серьёзность | Вопрос | Адресат |
|----|-------------|--------|---------|
| Q-1 | medium | E1-FR12 AC-6 и предел 0 расходятся при весе 0; принято: предел без доп. сортировки | BA |
| Q-2 | low | E1-BR2, E1-BR3, E1-NFR2 не в `requirementIds` handoff | BA |
| Q-3 | low | Скрытая новость участвует в ранжировании, позиция пересчитывается | BA |
| Q-5 | low | Шрифты: рекомендован системный стек | Developer |
| Q-6 | low | Повторное скрытие и «Отменить» не скрытой — без эффекта | BA |
| Q-7 | low | Вывод E1-FR8, FR9, FR10 из действия после приёмки | BA |
