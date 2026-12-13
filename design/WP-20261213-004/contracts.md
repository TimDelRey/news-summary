# Контракты

None — single module. Один клиентский контейнер, нет внешних API и межплатформенных вызовов.

Внутренние интерфейсы:

| Интерфейс | Сигнатура | Совместимость |
|-----------|-----------|---------------|
| Random | `d10(): number` (целое 0..9) | `SystemRandom` в приложении, `SequenceRandom` в тестах |
| Store | `rollTarot(day: LocalDate): Result<number>`; `createStore({clock, storage, random?})` | `random` необязателен (по умолчанию `SystemRandom`), прежние вызовы `createStore` работают |
| AppState | `spreads?: Spread[]`, `Spread = {date, rolls}` | Аддитивно, версия формата остаётся 1 (ADR-002 поправка 1) |
| Коды ошибок | `TAROT_FUTURE_DAY`, `TAROT_PAST_DAY`, `TAROT_SPREAD_COMPLETE` | Добавлены к `ErrorCode`; `MESSAGES` обязан содержать тексты |
| Контент | `TAROT_CARDS: readonly {name, meaning}[]` (78), `HOROSCOPES: Record<знак, readonly string[]>` (≥7), `INSTALLS: readonly string[]` (≥21) | Порядок `TAROT_CARDS` фиксирован (diagrams/domain-rules.md) |
| Метка | `ENTERTAINMENT_LABEL = 'Развлекательный контент'` | Единственный источник текста пометки |
| Зависимость от WP-001 | `zodiacSign(birth): string` (русское название), `ZODIAC_TABLE` экспортируется | Название знака — ключ `HOROSCOPES` |
