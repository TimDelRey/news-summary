Легенда: критический путь «бросок кубика» (E1-FR6 AC-2, AC-4, AC-6, AC-8, AC-9).

```mermaid
sequenceDiagram
  actor U as Пользователь
  participant UI as tarotTile
  participant S as store.rollTarot
  participant D as domain.tarot
  participant C as Clock
  participant R as Random
  participant P as StoragePort
  U->>UI: «Бросить кубик» (selectedDay)
  UI->>S: rollTarot(day)
  S->>D: findSpread(spreads, day)
  S->>C: today()
  S->>D: canRoll(spread, day, today)
  alt day > today
    D-->>S: TAROT_FUTURE_DAY
    S-->>UI: сообщение «расклад на будущий день недоступен»
  else day < today
    D-->>S: TAROT_PAST_DAY
    S-->>UI: сообщение, расклад только для просмотра
  else в раскладе уже 4 карты
    D-->>S: TAROT_SPREAD_COMPLETE
    S-->>UI: сообщение, ничего не меняется
  else можно бросать
    S->>D: drawRoll(random, rolls расклада)
    loop пока значение > 78 или уже выпало
      D->>R: d10() десятки, d10() единицы
    end
    D-->>S: roll 1..78
    S->>P: save(state + withRoll)
    S-->>UI: ok(roll), плитка показывает карту, толкование, число броска
  end
```
