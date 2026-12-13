# Трассировка AC → тест (WP-20261213-001)

Тесты: `src/acceptance/acceptance.test.ts` (имя теста начинается с id AC), `src/acceptance/reload.test.ts` (сценарий перезагрузки), юнит-тесты в `src/domain/` и `src/state/`.

| AC | Тест |
|----|------|
| E1-FR1 AC-1..AC-6 | acceptance.test.ts «E1-FR1 AC-1» … «AC-6»; profile.test.ts |
| E1-FR2 AC-1..AC-5 | acceptance.test.ts «E1-FR2 AC-1» … «AC-5»; habits.test.ts |
| E1-FR3 AC-1..AC-5 | acceptance.test.ts «E1-FR3 AC-1» … «AC-5»; habits.test.ts, history.test.ts |
| E1-FR4 AC-1..AC-5 | acceptance.test.ts «E1-FR4 AC-1» … «AC-5»; history.test.ts |
| E1-BR1 | acceptance.test.ts «E1-BR1», «E1-FR3 AC-4 / E1-BR1»; habits.test.ts canMark |
| ADR-002 / FEAT-PERSIST | localStorageStorage.test.ts (формат, round-trip, битое/пустое/неизвестной версии, ошибки get/setItem); reload.test.ts |
| «Как проверить» с перезагрузкой | reload.test.ts «profile, habit, marks and streak survive a reload» |

Не покрыто автотестами (UI): рендер плиток проверяется вручную в браузере, DOM-тестов нет (решение плана).
