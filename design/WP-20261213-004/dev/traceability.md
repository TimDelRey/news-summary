# Трассировка AC → тест (WP-20261213-004)

Тесты: `src/acceptance/entertainment.test.ts` (имя теста начинается с id AC). Юнит: `src/domain/tarot.test.ts`, `horoscope.test.ts`, `entertainmentState.test.ts`, `src/state/tarotStore.test.ts`, `src/content/content.test.ts`.

| AC | Тест |
|----|------|
| E1-FR5 AC-1..AC-4 | entertainment.test.ts «E1-FR5 AC-1» … «AC-4»; horoscope.test.ts |
| E1-FR5 AC-5, E1-BR2 | «E1-FR5 AC-5 / E1-BR2», «E1-BR2»; entertainmentState.test.ts (видимость метки) |
| E1-FR6 AC-1..AC-9 | entertainment.test.ts «E1-FR6 AC-1» … «AC-9»; tarot.test.ts, tarotStore.test.ts |
| Колода 78 карт, пулы текстов | content.test.ts |
| Хранение раскладов (ADR-002 поправка 1) | tarotStore.test.ts, entertainment.test.ts «Как проверить» (повреждённые расклады отбрасываются по одному) |

Ограничение: пометка в UI проверяется тестом на наличие вызова бейджа в исходниках плиток и чистой функцией видимости, DOM-тестов нет (решение слайса). Вручную проверено в Chrome: плитки, 4 карты, будущий день, перезагрузка.
