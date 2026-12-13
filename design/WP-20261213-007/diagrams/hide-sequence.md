# Путь «Не интересно → заглушка → Отменить → сброс → перезагрузка»

```mermaid
sequenceDiagram
  actor U as Пользователь
  participant T as newsTile
  participant S as store
  participant D as domain/news
  participant K as localStorage
  U->>T: «Не интересно» на карточке
  T->>S: hideNews(id)
  S->>K: save {version:1, state{hiddenNews:[id]}}
  S-->>T: notify
  T->>D: newsTileState(items, interests, hiddenIds)
  D-->>T: записи, у скрытой hidden=true, «почему» с понижением
  T-->>U: заглушка «Скрыто, таких новостей будет меньше» + «Отменить»
  U->>T: «Отменить»
  T->>S: restoreNews(id)
  S->>K: save (hiddenNews убран, пустой список не хранится)
  U->>T: «Сбросить адаптацию»
  T->>S: resetAdaptation()
  S-->>T: true (было что сбрасывать) или false
  T-->>U: порядок по интересам / «Сбрасывать нечего»
  U->>T: перезагрузка страницы
  T->>S: createStore(load)
  S->>K: load: нормализация hiddenNews, likedNews игнорируется
  T-->>U: те же заглушки, порядок и «почему»
```
