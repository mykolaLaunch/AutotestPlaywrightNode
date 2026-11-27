# October 05: QA implementation report

Дата: 2026-10-05. Источник: `documentation/october/05/api-playwright-handoff-2026-10-05.md`.
BASE exclusive `05645e99e72b1a1a05a899d514893eeae873406f`; HEAD inclusive
`e12b6f2d9faa9ba7cff78d018b5990f64b274be0`.

## Реализовано

Один спек `tests/MatangaChanges/October/october-05-merged-changes.spec.ts`:
52 независимо запускаемых API test cases с исходными ID. Каждый кейс имеет
собственный prerequisite gate, auth preflight, assertions и cleanup.
Тесты в файле выполняются последовательно без зависимости от успешности предыдущего ID.
Для controlled runs требуется изолированный стенд, workers=1/retries=0.

| Support module | Cases |
| --- | --- |
| october-05-http.ts | 05,06,07,08,09,19,20,22,80,81,82 |
| october-05-counts.ts | 25–43 |
| october-05-chat.ts | 53,54,55,56,57,84,85,86,87,88,96,98,100 |
| october-05-faults.ts | 59,61,62,66,67,71,74,75,79 |
| october-05-runtime.ts | Corporate auth reuse, raw incremental HTTP/SSE, read-only SQL, fixture lifecycle, companion validation |

Использованы существующие AuthTokenProvider/AuthRepository, DBTool/Neo4jTool,
S30CorporateDbRepository и October02 SSE/count/source assertions. В October02 helpers
добавлены protected extension points и optional title/log/role-gate/authorEmail параметры;
default поведение October02 сохранено. Продуктовый код, общий Playwright config и
посторонние staged/untracked файлы не изменялись этим заданием.

Chat проверяет HTTP + semantic SSE + DONE + persisted Complete/answer-log. Индуцированный
error в O05-98 отмечается как failed chat turn, даже когда сам negative assertion проходит.
Обработка int64 использует strings/BigInt. HTTP статусы, временные метки, deployment
build/profile, oracle totals, branch evidence и cleanup прикладываются без auth headers.
Prepared session O05-100 не удаляется; fields его draft восстанавливаются в finally.
Новые собственные сессии удаляются; WorldCentral submit/confirm не вызывается.

Отдельные artifacts:

- `qa/test-cases/october-05-merged-changes.md`: краткий анализ и дизайн;
- соседний JSON: полный source inventory, включая 52 API + 14 companion cases;
- `documentation/october/05/october-05-setup.md`: предварительная подготовка, команды,
  данные, diagnostic exporter и controlled-fixture contract;
- соседний `october-05-profile.example.json`: 52 неподтверждённых case gates и configuration arms.

## Проверки и фактические результаты

| Проверка | Результат | Что доказывает |
| --- | --- | --- |
| Exact handoff parity | 66 IDs/titles/bodies, 68 prompts, 193 fenced blocks совпали; profile имеет 52 API gates | Перенос source data |
| Strict isolated tsc для October05 + October02 | Exit0 | Компиляция используемых модулей |
| Playwright discovery, October05 | 52 tests / 1 file | Регистрация всех исходных API IDs |
| Playwright discovery, October02 | 20 tests / 1 file | Регистрация прежнего спека сохранена |
| October05 setup-gate execution | 0 passed, 0 failed, 52 skipped/Blocked | Отсутствие профиля не становится Pass; каждый setup attachment имеет причину |
| Companion summary этого запуска | 14 Blocked | .NET/Desktop не подменены API success |
| Offline transport/SQL/lifecycle checks | 6 groups passed, 0 failed | UTF-8/fragments/multiline SSE, error+DONE, raw Brotli, int64, abort/deadline, SQL placeholders/multiple SELECT, fixture finally при ошибках, attachments |

Setup-gate запуск использовал заведомо отсутствующий OCT05_PROFILE_FILE; действий
на Matanga, auth server, PostgreSQL, Neo4j и infrastructure faults не было.
Офлайн HTTP выполнялся только на временном localhost server; SQL read был заменён
recording subclass исключительно для проверки подстановок, без подключения к БД.
Это верификация test plumbing, не runtime прохождение продуктовых кейсов.

Локальные результаты (ignored):
`test-results/october-05-setup-gate.json`, `test-results/october-05-setup-gate/`,
`test-results/october-05-offline-check.json`. Одноразовые offline/parity скрипты также
в ignored test-results. В первой попытке стандартные HTML/Allure reporters получили
локальный EPERM на запись; discovery повторён с line reporter, gate execution — с
line/json и разрешённой записью в test-results. Окончательные проверки завершились успешно.

## Ограничения и предварительный сетап

Продуктовый runtime **не проверен**: профиль с фактическим deployment stamp, effective
Corporate grants, подтверждёнными fixtures и diagnostic/fault implementations не предоставлен.
Обычный запуск возможен после подготовки нужного arm/case по setup.md; остальные IDs
будут явно Blocked. Не отмечать confirmed=true без проверки состояния стенда.

Для controlled cases спек содержит orchestration и конкретные assertions, но нужен
deployment-specific operator adapter. Handoff не даёт API управления сбоями; реализация
адаптера для конкретной инфраструктуры остаётся частью подготовки стенда.
Missing trace/branch evidence тоже Blocked. Backoff проверяет начальные интервалы и
configured cap; длительный soak до каждого предельного интервала не выполнялся.
Языковые/семантические проверки используют проверяемые поля и устойчивые признаки ответа;
они не заменяют ручную оценку каждого возможного перефразирования моделью.

14 companion cases: 18,73,76,77,83,89,90,91,92,93,94,95,97,99. Их реальные source gates
и assertion execution проверяются по отчёту отдельного .NET/Desktop запуска. Не запускались.
82 дополнительно требует live RLS companion; 98 — Desktop wording; 100 — main/Sidecar
unloaded-card + negative-fetch evidence. Эти части также не запускались.
Green .NET report без исполненных assertions не считается доказательством.

Упомянутые handoff файлы cases JSON, Qase CSV, manual HTML и source-audit отсутствуют
в October05 папке на момент анализа. Parity сверена с доступным handoff, а не с ними.
Читаемый source checkout приложения не подтверждён на указанном HEAD; из него взяты
только существующие catalog/draft/answer-log формы, а deployment-specific детали явно
вынесены в actual schema/trace/fixture gates.
