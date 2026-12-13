Легенда: критический путь «отметить интересно → пересчёт ленты → сброс» (E1-FR9, E1-FR10).

```mermaid
sequenceDiagram
  actor U as Пользователь
  participant UI as newsTile
  participant S as store
  participant P as StoragePort
  participant D as domain/news
  U->>UI: «Интересно» на новости n
  UI->>S: likeNews(n)
  alt n пустой или уже отмечена
    S-->>UI: без изменений
  else новая отметка
    S->>P: save(state + likedNews[n])
    S-->>UI: notify
  end
  UI->>D: newsTileState(items, {interests, likedIds, onlyMine})
  D-->>UI: ready: entries отсортированы, у каждой reasons
  U->>UI: «Сбросить адаптацию»
  UI->>S: resetAdaptation()
  alt likedNews пуст
    S-->>UI: false, плитка показывает «сбрасывать нечего»
  else есть отметки
    S->>P: save(state без likedNews)
    S-->>UI: true, лента пересчитана, отметки в «почему» исчезли
  end
```
