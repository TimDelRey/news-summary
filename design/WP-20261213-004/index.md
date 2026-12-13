---
workPackageId: WP-20261213-004
status: ready-for-handoff
intakeAudit: architecture/audits/WP-20261213-004-intake-audit.md
basedOn: WP-20261213-001 (реализован, коммит f6f0ad8), ADR-001, ADR-002 (+ поправка 1)
---

# Design package WP-20261213-004: развлечения выбранного дня

## Назначение

Пользователь выбирает день и:
- видит гороскоп и установку по знаку зодиака (без даты рождения оба скрыты, предложено заполнить профиль);
- в сегодняшний день делает расклад Таро бросками кубика: 3 карты, уточняющая четвёртая в любой момент просмотра; у карты видны название, толкование и число броска;
- в прошедшие дни видит сохранённый расклад, в будущие расклад недоступен;
- после перезагрузки видит тот же расклад.

Все эти элементы помечены «Развлекательный контент». Закрывает E1-FR5, E1-FR6 и E1-BR2 (CR-004, CR-009, CR-010).

## В скоупе / вне скоупа

В скоупе: тексты гороскопов и установок, колода 78 карт с толкованиями, домен расклада, сохранение раскладов (поправка 1 к ADR-002), две плитки UI, пометка.
Вне скоупа: «Стереть все данные» (включая расклады), вкусы и адаптация, миграции формата, сообщение о повреждённых данных (CR-007); новости (CR-005, CR-006, CR-008); внешний API гороскопа.

## Затрагиваемые системы

Одно клиентское приложение (монолит, репозиторий `news`). Новые файлы дополняют существующую структуру WP-001, вертикально: `domain` → `state` → `ui`. Контрактов между платформами нет.

## Структура

```text
src/
  domain/
    random.ts          NEW  порт Random { d10(): 0..9 }
    entertainment.ts   NEW  ENTERTAINMENT_LABEL
    tarot.ts           NEW  колода, процентный бросок, правила расклада, normalizeSpreads
    horoscope.ts       NEW  fnv1a, pickText (детерминированный выбор текста)
    dates.ts           EDIT + epochDay
    profile.ts         EDIT export ZODIAC_TABLE, ZodiacRange
    errors.ts          EDIT + TAROT_FUTURE_DAY, TAROT_PAST_DAY, TAROT_SPREAD_COMPLETE
  content/             NEW  данные, пишет Developer
    tarotCards.ts        78 карт { name, meaning } в порядке колоды
    horoscopes.ts        HOROSCOPES по знакам, INSTALLS общий пул
  state/
    random.ts          NEW  SystemRandom, SequenceRandom (тесты)
    storage.ts         EDIT AppState.spreads?
    localStorageStorage.ts EDIT нормализация spreads при load
    store.ts           EDIT rollTarot(day), deps.random?
  ui/
    messages.ts        EDIT тексты новых ошибок
    horoscopeTile.ts   NEW  плитка гороскопа и установки
    tarotTile.ts       NEW  плитка Таро
    entertainmentBadge.ts NEW  бейдж «Развлекательный контент»
  main.ts              EDIT подключение двух плиток
```

## Ключевые правила дизайна

1. **Выбор текста** гороскопа и установки: `pickText(pool, sign, day)`, индекс `(fnv1a(sign) + epochDay(day)) mod N` (неотрицательный). Соседние дни дают разные тексты (N ≥ 2), для одного знака и дня результат всегда один и тот же, без хранения (E1-FR5 AC-2, AC-3). Размеры пулов: гороскоп на знак не менее 7 текстов, общий пул установок не менее 21.
2. **Знак зодиака** — русское название из `ZODIAC_TABLE`; ключи `HOROSCOPES` должны совпадать с ним (проверяет тест).
3. **Бросок**: два d10 (десятки и единицы), `00` = 100; значения больше 78 и уже выпавшие в этом раскладе перебрасываются (vision п.9). Любая из 78 карт равновероятна.
4. **Число броска** — принятое значение 1..78; карта — `n`-я карта колоды (порядок колоды в diagrams/domain-rules.md, это часть формата данных, ADR-002 правило 11).
5. **Правила расклада** (только `domain/tarot.ts`): новый бросок возможен только в сегодняшний день и пока в раскладе меньше четырёх карт; будущий день — `TAROT_FUTURE_DAY`, прошедший — `TAROT_PAST_DAY`, пятый бросок — `TAROT_SPREAD_COMPLETE`. «Сегодня» берётся из `Clock` при каждом действии.
6. **Случайность** только через порт `Random` (D-4 ниже); `Math.random` разрешён только в `SystemRandom`.
7. **Пометка E1-BR2**: константа `ENTERTAINMENT_LABEL` выводится в обеих плитках всегда, когда показано развлекательное содержимое, включая карту и результат броска.
8. **Проверяемость**: состояния плиток (нет профиля / готово; будущий / прошлый без расклада / прошлый с раскладом / сегодня пусто / сегодня идёт / сегодня полный) определяются чистыми функциями домена, UI только рисует. Тесты идут в окружении `node` без jsdom.

## Указатели

[decisions.md](decisions.md) · [contracts.md](contracts.md) · [nfr-budgets.md](nfr-budgets.md) · [open-questions.md](open-questions.md) · [features.md](features.md) · [diagrams/context.md](diagrams/context.md) · [diagrams/tarot-roll-sequence.md](diagrams/tarot-roll-sequence.md) · [diagrams/domain-rules.md](diagrams/domain-rules.md) · [change-intent.json](change-intent.json) · [context-slice.md](context-slice.md)

## Порядок сборки

FEAT-ENT-CORE → (FEAT-HOROSCOPE ∥ FEAT-TAROT-DECK ∥ FEAT-TAROT-PERSIST) → FEAT-TAROT-ROLL → FEAT-TAROT-DAYS → FEAT-ENT-ACCEPTANCE (вдоль всех).
