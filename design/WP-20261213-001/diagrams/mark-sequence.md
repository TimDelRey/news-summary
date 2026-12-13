Легенда: критический путь «отметить привычку за выбранный день» (E1-FR3, E1-BR1).

```mermaid
sequenceDiagram
  actor U as Пользователь
  participant UI as DayList
  participant S as store.markDone
  participant D as domain.habits
  participant C as Clock
  participant P as StoragePort
  U->>UI: клик «выполнено» (habitId, selectedDay)
  UI->>S: markDone(habitId, selectedDay)
  S->>C: today()
  S->>D: canMark(habit, day, today)
  alt day > today
    D-->>S: error FUTURE_DAY
    S-->>UI: сообщение «будущие дни отмечать нельзя»
  else привычка не запланирована или day < createdOn
    D-->>S: error NOT_SCHEDULED
    S-->>UI: ничего не меняется
  else допустимо
    D-->>S: ok
    S->>P: add (habitId, day)
    S-->>UI: новое состояние: день, календарь, серия
  end
```
