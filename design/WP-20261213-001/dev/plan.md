---
workPackageId: WP-20261213-001
status: implemented
scale: architectural
requirementIds: [E1-FR1, E1-FR2, E1-FR3, E1-FR4, E1-BR1]
decisionIds: [ADR-001, ADR-002]
created: 2026-12-13
---

# Plan — WP-20261213-001

## Goal
Клиентское SPA (TypeScript + Vite + Vitest, без UI-фреймворка) с профилем, привычками, отметками по дням, календарём месяца и серией. Состояние сохраняется в localStorage и переживает перезагрузку (ADR-002). Каждый AC покрыт автотестом Vitest.

## Constraints
- Никакого сервера и БД. Логика AC только в `src/domain/`: чистые функции, без DOM, без `Date.now()`/`new Date()`.
- «Сегодня» только из `Clock`. Даты — строки `YYYY-MM-DD`, неделя пн=1.
- Хранение только через `StoragePort`. `LocalStorageStorage` по умолчанию, ключ `personal-calendar:state`, формат `{version:1, state}`. `load`/`save` не бросают исключений. `localStorage` только внутри адаптера, внедряется через конструктор.
- Состояние сохраняется после каждой команды и восстанавливается при запуске.
- Темы интересов только данными `INTEREST_TOPICS` (черновик из Q-1, состав не подтверждён).
- Вне слайса: снятие отметки, правка/удаление привычки, «Стереть всё», миграции, синхронизация вкладок, развлечения, новости.

## Решения Developer (внутри слайса)
- UI без фреймворка (ADR-001 это допускает): DOM-рендер из состояния в `src/ui/`, логика не в UI.
- Тесты `domain` и `state` — Vitest в окружении node; UI тестируется только через store, DOM-тестов нет.
- Фазы 1–5 идут через TDD (red → green → refactor).

## Phases

### Phase 0 — Каркас проекта
- **Intent:** Рабочий пустой проект: сборка, тесты, типизация.
- **Files:**
  - `package.json` — create — скрипты `dev`, `build`, `test`, `typecheck`; devDeps: typescript, vite, vitest
  - `tsconfig.json` — create — strict
  - `vite.config.ts` — create — Vitest, environment node
  - `index.html` — create — точка входа, контейнеры плиток
  - `.gitignore` — create — node_modules, dist, .DS_Store
  - `src/main.ts` — create — заглушка
  - `src/smoke.test.ts` — create — проверка, что раннер работает
- **Tests / verify:** `npm install && npm run typecheck && npm test && npm run build`
- **Done when:** все четыре команды зелёные. Нет требований, чисто инфраструктура.
- **TDD:** no

### Phase 1 — FEAT-DATES-CORE: `domain/dates`
- **Intent:** LocalDate-арифметика на строках.
- **Files:**
  - `src/domain/dates.ts` — create — parse/isValid (круговая проверка), compare, weekday (пн=1), addDays, daysInMonth, isLeapYear, формат
  - `src/domain/dates.test.ts` — create — валидация (30.02, 29.02 високосный/нет), weekday, addDays через границы месяца и года, високосный год
- **Tests / verify:** `npx vitest run src/domain/dates`
- **Done when:** тесты на валидацию, день недели, сложение дней, границы месяцев, високосный год зелёные.
- **TDD:** yes

### Phase 2 — FEAT-PROFILE: `domain/profile`
- **Intent:** T1–T3 расчёты.
- **Files:**
  - `src/domain/profile.ts` — create — `validateBirthDate` (`NONEXISTENT_DATE`, `FUTURE_DATE`), `ageInFullYears`, `zodiacSign` по таблице-данным, `INTEREST_TOPICS`
  - `src/domain/profile.test.ts` — create — по AC
- **Tests / verify:** `npx vitest run src/domain/profile`
- **Done when:** E1-FR1 AC-1 (возраст, знак), AC-2 (завтрашняя дата), AC-3 (30.02), AC-4 (темы из списка), AC-5 (пересчёт); обе стороны всех 12 границ знаков, 29.02, день рождения сегодня и завтра.
- **TDD:** yes

### Phase 3 — FEAT-HABIT-CREATE, DAY-MARKS, HISTORY: `domain/habits`, `domain/history`
- **Intent:** T5, T7, T8, T9, T10, T11 расчёты.
- **Files:**
  - `src/domain/habits.ts` — create — типы, `validateTitle` (`EMPTY_TITLE`), `isScheduled`, `canMark` (`FUTURE_DAY`, `NOT_SCHEDULED`)
  - `src/domain/history.ts` — create — `dayState` (none/partial/all), `monthGrid` (неделя с пн), `currentStreak`
  - `src/domain/habits.test.ts`, `src/domain/history.test.ts` — create
- **Tests / verify:** `npx vitest run src/domain`
- **Done when:** E1-FR2 AC-1..4, E1-FR3 AC-1..5, E1-BR1, E1-FR4 AC-1, AC-2, AC-4, AC-5. Серия: сегодня не отмечено, пропуск вчера, дни недели, созданная сегодня и не отмеченная = 0. Будущие дни считаются тем же правилом.
- **TDD:** yes

### Phase 4 — Состояние: `Clock`, `StoragePort`, `InMemoryStorage`, `store`
- **Intent:** Команды поверх домена, с внедряемыми Clock и Storage.
- **Files:**
  - `src/state/clock.ts` — create — `Clock`, `SystemClock`, `FixedClock`
  - `src/state/storage.ts` — create — `AppState`, `StoragePort`, `InMemoryStorage`, `emptyState`
  - `src/state/store.ts` — create — `saveProfile`, `createHabit`, `markDone`, `selectDay`, `selectMonth`; подписка; `save` после каждой команды, `load` при создании
  - `src/state/store.test.ts` — create
- **Tests / verify:** `npx vitest run src/state`
- **Done when:** команды возвращают коды ошибок и не меняют состояние при ошибке; при успехе вызывается `save`; новый store над тем же хранилищем видит прежние данные; `selectDay`/`selectMonth` не пишутся в хранилище (в AppState их нет).
- **TDD:** yes

### Phase 5 — FEAT-PERSIST: `LocalStorageStorage` (ADR-002)
- **Intent:** S-5.1, S-5.2, S-5.3.
- **Files:**
  - `src/state/localStorageStorage.ts` — create — конструктор `{getItem, setItem}`, ключ и формат ADR-002, `load`/`save` ловят все ошибки
  - `src/state/localStorageStorage.test.ts` — create — fake-хранилище
  - `src/main.ts` — modify — по умолчанию `new LocalStorageStorage(window.localStorage)`
- **Tests / verify:** `npx vitest run src/state/localStorageStorage` и `grep -rn "localStorage" src | grep -v localStorageStorage` (допустимо только `main.ts`, где адаптер внедряется)
- **Done when:** round-trip через два экземпляра над одним fake; пустое, битое JSON, неизвестная версия, неверная форма и бросающие `getItem`/`setItem` не дают исключений, `load` возвращает пустое состояние. Прямых обращений к `localStorage` вне адаптера и точки внедрения нет.
- **TDD:** yes

### Phase 6 — UI плиток
- **Intent:** T1–T11 в браузере: ProfileTile, HabitsTile, DayList, CalendarTile. Только отображение и вызовы store.
- **Files:**
  - `src/ui/profileTile.ts`, `src/ui/habitsTile.ts`, `src/ui/dayList.ts`, `src/ui/calendarTile.ts` — create
  - `src/ui/messages.ts` — create — тексты сообщений по кодам ошибок (русский)
  - `src/ui/styles.css` — create — состояния дня, приглушённые будущие дни
  - `src/main.ts` — modify — сборка плиток, подписка на store
- **Tests / verify:** `npm run typecheck && npm run build`; ручной просмотр `npm run dev` по сценарию «Как проверить»
- **Done when:** пустые состояния (E1-FR1 AC-6, E1-FR2 AC-5, E1-FR4 AC-5), сообщения об ошибках видны, календарь переключает месяцы и выбирает день. В `src/ui` нет расчётов домена и `Date.now()`/`new Date()`.
- **TDD:** no

### Phase 7 — FEAT-ACCEPTANCE (T12): приёмка, включая перезагрузку
- **Intent:** Трассировка AC → тест и сквозной сценарий с перезагрузкой.
- **Files:**
  - `src/acceptance/acceptance.test.ts` — create — по тесту на каждый AC E1-FR1..FR4 и E1-BR1, имя теста содержит id AC
  - `src/acceptance/reload.test.ts` — create — профиль → привычка → отметка → смена дня → календарь и серия → «перезагрузка» (новый store и новый `LocalStorageStorage` над тем же fake) → всё на месте
  - `design/WP-20261213-001/dev/traceability.md` — create — таблица AC → тест
- **Tests / verify:** `npm test` целиком, `npm run typecheck`, `npm run build`
- **Done when:** таблица покрывает 100% AC (бюджет NFR); сценарий перезагрузки зелёный; битое хранилище не роняет запуск. Q-1 и Q-6 остаются открытыми у BA и фиксируются в отчёте.
- **TDD:** yes

### Phase 8 — Коммит
- **Intent:** Локальный коммит после ревью человеком, без push.
- **Files:** все созданные выше — create.
- **Tests / verify:** `flagridge_developer_git_preview`, затем `commit-approved-changes` после вашего approve.
- **Done when:** локальный коммит создан, push нет.
- **TDD:** no

## Риски
- Каркаса в репо нет (вопреки ожиданию): фаза 0 создаёт его с нуля.
- Состав `INTEREST_TOPICS` не подтверждён (Q-1): правится одним местом.
- Q-6: FR на персистентность в каноне нет, трассировка T12 по персистентности опирается на ADR-002.
