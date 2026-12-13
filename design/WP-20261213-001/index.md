---
workPackageId: WP-20261213-001
status: ready-for-handoff
intakeAudit: architecture/audits/WP-20261213-001-intake-audit.md
---

# Design package WP-20261213-001: профиль + привычки и календарь

## Назначение

Пользователь открывает страницу без регистрации и:
- заполняет профиль (дата рождения, интересы) и видит возраст и знак зодиака;
- создаёт привычки (каждый день или по дням недели);
- отмечает привычку за выбранный день (сегодня и прошлые, будущие нельзя);
- смотрит календарь месяца и текущую серию по каждой привычке.

Закрывает E1-FR1, E1-FR2, E1-FR3, E1-FR4 и ограничение E1-BR1 (CR-002, CR-003).

## В скоупе

Всё работает на клиенте. Состояние сохраняется в localStorage и переживает перезагрузку (ADR-002), иначе WP не проходит «Как проверить».

## Вне скоупа (non-goals)

- Остальное из CR-007: «Стереть все данные», хранение вкусов и параметров адаптации, миграции схемы. Минимальное сохранение профиля и привычек в WP входит (ADR-002).
- Снятие отметки, редактирование и удаление привычки (бэклог следующего среза).
- Развлечения, новости, подбор, адаптация (CR-004..CR-006, CR-008).
- Сервер, БД, аккаунты (vision п.10). CORS-прокси относится к срезу новостей.

## Затрагиваемые системы

Одна: клиентское веб-приложение (монолит, один репозиторий). Репозитория и стека пока нет, они определяются ADR-001 (см. decisions.md). Cross-repo контрактов нет.

## Структура модулей

```text
src/
  domain/        чистые функции, без DOM, без Date.now()
    dates.ts       LocalDate "YYYY-MM-DD": parse/validate/compare/weekday/addDays
    profile.ts     validateBirthDate, ageInFullYears, zodiacSign
    habits.ts      isScheduled, canMark
    history.ts     dayState, monthGrid, currentStreak
  state/         хранилище состояния + порт хранения
    store.ts       команды: saveProfile, createHabit, markDone, selectDay, selectMonth
    storage.ts     интерфейс StoragePort, InMemoryStorage (тесты)
    localStorageStorage.ts  LocalStorageStorage — реализация по умолчанию (ADR-002)
    clock.ts       Clock { today(): LocalDate }, подменяется в тестах
  ui/            плитки: ProfileTile, HabitsTile, DayList, CalendarTile
```

## Ключевые правила дизайна (обязательны для реализации)

1. **Даты.** Везде строка локальной даты `YYYY-MM-DD`. Никакой арифметики на `Date` с часовыми поясами: сравнение строк, день недели через календарные вычисления. «Сегодня» берётся только из `Clock` (допущение A-1).
2. **Домен чистый.** Вся логика AC живёт в `domain/` и покрывается юнит-тестами. UI только отображает результат.
3. **Знак зодиака** по таблице границ (diagrams/domain-rules.md), таблица задаётся данными.
4. **Список тем интересов** задаётся данными (`INTEREST_TOPICS`), а не размазан по коду (open question Q-1).
5. **Отметка** хранится как множество пар `(habitId, date)`. Привычка при создании получает `createdOn`, `schedule` (`daily` или набор дней недели 1..7, пн=1).

## Указатели

- Решения: [decisions.md](decisions.md)
- Контракты: [contracts.md](contracts.md)
- Бюджеты NFR: [nfr-budgets.md](nfr-budgets.md)
- Диаграммы: [diagrams/context.md](diagrams/context.md), [diagrams/mark-sequence.md](diagrams/mark-sequence.md), [diagrams/domain-rules.md](diagrams/domain-rules.md)
- Открытые вопросы: [open-questions.md](open-questions.md)
- Фичи и сценарии: [features.md](features.md)
- Машинный файл: [change-intent.json](change-intent.json)

## Порядок сборки

domain/dates → profile → habits → history → store/clock/storage → LocalStorageStorage → UI плиток → приёмочные сценарии (T12 идёт вдоль всех).
