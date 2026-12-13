# Связанные решения

| ADR id | Название | Путь | Правило | Статус |
|--------|----------|------|---------|--------|
| ADR-001 | Стек клиентского SPA без сервера | ../../architecture/decisions/ADR-001-client-spa-stack.md | TypeScript + Vite + Vitest; логика AC в `src/domain/` чистыми функциями; дата из `Clock`; тест на каждый AC | accepted |
| ADR-002 | Персистентность на localStorage (поправки 1, 2, 3) | ../../architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | Один ключ, `{version:1, state}`; поправка 3 (правила 17–20): `AppState.hiddenNews`, `likedNews` игнорируется, вес не ниже 0, сброс только `hiddenNews` | accepted, amended |

## Правила дизайна, не требующие нового ADR

- D-8 (из WP-006) сохраняется: счёт, порядок и «почему» — чистые функции домена.
- D-9 (из WP-006) сохраняется: без `innerHTML`, ссылки https с `noopener noreferrer`.
- D-10: стили только через классы в `styles.css` и переменные `:root`, без inline-стилей; у интерактивных элементов заданы `:hover`, `:focus-visible`, `:disabled`.
- D-11: бейдж «Развлекательное» у каждого развлекательного элемента отдельно (E1-BR2).
- D-12: UI не хранит собственной копии скрытых новостей; источник истины — `store`.
