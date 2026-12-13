# Трассировка AC → тест (WP-20261213-006)

Тесты: `src/acceptance/news.test.ts` (имя теста начинается с id AC). Юнит: `src/domain/news.test.ts`, `src/state/newsStore.test.ts`, `src/content/news.test.ts` (структура набора и README).

| AC | Тест |
|----|------|
| E1-FR7 AC-1..AC-4 | news.test.ts «E1-FR7 AC-1» … «AC-4»; content/news.test.ts (10–15, уникальность, теги) |
| E1-FR8 AC-1..AC-5 | news.test.ts «E1-FR8 AC-1» … «AC-5»; domain/news.test.ts |
| E1-FR9 AC-1..AC-4 | news.test.ts «E1-FR9 AC-1» … «AC-4» (AC-4: перезагрузка, порядок и «почему» те же); domain/news.test.ts |
| E1-FR10 AC-1..AC-4 | news.test.ts «E1-FR10 AC-1» … «AC-4» (AC-4: сброс и перезагрузка); newsStore.test.ts |
| E1-BR3 | news.test.ts «E1-BR3» (каждый URL набора есть в журнале проверки `acceptance.md`); content/news.test.ts |
| Хранение `likedNews` (ADR-002 поправка 2) | newsStore.test.ts (повреждённые записи, старые данные без `likedNews`, сброс); news.test.ts «E1-FR9 AC-4», «E1-FR10 AC-4» |
| README (T10) | content/news.test.ts «README» (разделы, значения весов равны константам) |
| «Как проверить» (T12) | news.test.ts «"Как проверить" (T12)» |

Ограничение: отрисовка карточек (картинка или заглушка, ссылка с `noopener noreferrer`, сообщения «сбрасывать нечего» и «загружаем») проверяется тестами на исходники плитки и чистыми функциями домена, DOM-тестов нет (решение слайса). Вручную проверено в Chrome: 14 карточек, ссылки https с `rel=noopener noreferrer`, 12 картинок загружаются, заглушки у двух новостей без картинки, «Интересно», пересчёт, фильтр, сброс и сообщение «Сбрасывать нечего», перезагрузка.
