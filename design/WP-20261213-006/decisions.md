# Связанные решения

| ADR id | Название | Путь | Правило | Статус |
|--------|----------|------|---------|--------|
| ADR-001 | Стек клиентского SPA без сервера | ../../architecture/decisions/ADR-001-client-spa-stack.md | TypeScript + Vite + Vitest; логика AC в `src/domain/` чистыми функциями; дата из `Clock`; тест на каждый AC | accepted |
| ADR-002 | Персистентность на localStorage (поправки 1 и 2) | ../../architecture/decisions/ADR-002-localstorage-persistence-in-wp001.md | Один ключ, `{version:1, state}`; поправка 2 (правила 13–16): `AppState.likedNews`, веса вычисляются, нормализация по одной записи, сброс только `likedNews` | accepted, amended |

## Правила дизайна, не требующие нового ADR

- D-7: источник новостей за портом `NewsSource` (продолжение шва `StoragePort`/`Clock`, правило 2 ADR-001); живой API следующего среза подменяет реализацию, а не домен.
- D-8: счёт, порядок и «почему» — чистые функции домена; UI только отображает.
- D-9: UI не использует `innerHTML`, ссылки только https с `noopener noreferrer`.
