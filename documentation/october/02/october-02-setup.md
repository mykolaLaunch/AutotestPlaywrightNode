# Сетап и запуск October 02

Спек: `tests/MatangaChanges/October/october-02-merged-changes.spec.ts`.
В нём 20 независимо запускаемых сценариев `O02-04…O02-23` из исходного handoff.
`O02-01…03` относятся к Desktop UI и исключены самим handoff.

## 1. Подготовить Corporate приложение и данные

Используйте тестовую Corporate среду с сервером из commit
`72aa97f2c95aa3d7aeb60afc1ede85a872d21818`. Сверьте build/deployment работающего
сервера, а не только Git checkout. Не обновляйте production и не добавляйте туда
данные ради специальных кейсов. На время запуска остановите изменение тестовых
фикстур: тест повторно сверяет использованные запросы с исходным snapshot.

Необходим доступный индексированный `world-central` с **shared `DataItem`**.
Сравнение с private in-memory mail не подходит для этих count-сценариев.
SQL/Cypher для проверки пользователя, instances/scopes и словарей уже приведены
в `api-playwright-handoff-2026-10-02.md`; отдельные запросы и промпты также
сохранены без изменения в `qa/test-cases/october-02-merged-changes.json`.

Подготовьте доступ к Neo4j через существующие настройки `Neo4jTool`:

- `NEO4J_URI` — адрес БД той же среды;
- `NEO4J_LOGIN` — **именно LOGIN**, существующий клиент не использует `NEO4J_USERNAME`;
- `NEO4J_PASSWORD`, `NEO4J_DATABASE`;
- отдельная учётная запись с разрешением читать `DataItem`, `Chunk`, `Entity`,
  `HAS_CHUNK`, `AUTHORED_BY`. Спек выполняет только read transactions.

Задавайте секреты привычным способом в host environment или локальном `.env`.
`.env` в этом репозитории не исключён из Git: не добавляйте его в индекс.
Не вставляйте пароли/токены в JSON профиля, исходники или отчёты.

## 2. Использовать существующую авторизацию

По умолчанию identity A получает токен через уже существующий `AuthTokenProvider`
для роли `admin`; identity B в `O02-18` использует тот же provider для роли `user`.
Новый механизм login не создаётся.

Нужны существующие параметры:

- `AUTH_TOKEN_URL`, `AUTH_CLIENT_ID`;
- `AUTH_ADMIN_USERNAME` и `AUTH_ADMIN_PASSWORD`, либо `AUTH_DEFAULT_PASSWORD`;
- для `O02-18`: `AUTH_USER_USERNAME` и `AUTH_USER_PASSWORD`, либо общий password;
- `AUTH_SCOPE` и `AUTH_TOKEN_GRANT_TYPE` — если их требует ваш текущий SSO setup.

Provider сохраняет текущий password-grant workflow. Если используется обычный
Keycloak setup с этим grant, у клиента должен быть разрешён соответствующий
Direct Access Grant. Если токен уже получается в существующих API-тестах,
повторно менять SSO не нужно.

После получения токена спек проверяет `/auth/mode=Corporate`, `/auth/me`,
совпадение identity с подтверждёнными grants и роль `admin/manager/user` для
`ChatWrite` + `ChatRead`. Истёкший/невалидный настроенный токен или HTTP 401/403 —
ошибка запуска, а не успешный продуктовый результат.

Для SSO, где password grant недоступен, можно в локальном профиле добавить
`"tokenEnv": "OCT02_A_ACCESS_TOKEN"` / `"tokenEnv": "OCT02_B_ACCESS_TOKEN"`.
Сами bearer tokens храните только в этих переменных среды. Это необязательный
fallback; provider остаётся способом по умолчанию.

## 3. Подготовить конфигурации сервера

JSON профиля ниже **не меняет конфигурацию приложения и не запускает серверы**.
Он записывает проверенные условия. Настройки LocalApi надо применить отдельно
в dedicated test profile, сохранив остальные ключи/секреты, и перезапустить LocalApi.
Готовые фрагменты приложения есть в исходном handoff.

| Arm в профиле | Реальная конфигурация LocalApi | Кейсы |
| --- | --- | --- |
| `counts-on` | `Retrieval:RecordCountsEnabled=true`; нужные коллекции declared; Type aliases FA/DE | O02-06…14, 16, 18, 19 |
| `counts-off` | `RecordCountsEnabled=false`, либо настройки counts отсутствуют | O02-05, 17 |
| `undeclared-events` | counts включены; только events удалена из StructuredFieldCollections | O02-15 |
| `unified` | counts/collections + UnifiedAgentEnabled/UnifiedFollowUpEnabled; search provider OpenAI Responses | O02-20…23 |

Для simultaneous/full run нужны отдельные запущенные targets. Порты
5298/5398/5498 в example — примеры, они не резервируются и не запускаются спеком.
Можно использовать один сервер для нескольких arms с одинаковыми настройками.
Если доступен только один сервер, запускайте отдельную группу через `--grep`,
вручную меняйте test profile с сохранением оригинала и restart между группами.
Не запускайте arms с противоположными flags на одном сервере одновременно.

Проверять надо **search tool provider**, не только Desktop answer model.
`tool_api=responses` подтверждается реальной provider/server диагностикой.
Настройте исходный рабочий OpenAI model из вашей среды, без выдуманного имени.

## 4. Заполнить локальный профиль условий

```powershell
Set-Location E:\Launch\playwright_node
New-Item -ItemType Directory -Force -Path .\secrets | Out-Null
Copy-Item .\documentation\october\02\october-02-profile.example.json .\secrets\october-02-profile.json
```

Команда Copy-Item предназначена для первого создания: не повторяйте её поверх
уже заполненного профиля. `secrets/` исключён из Git.

Отредактируйте `secrets/october-02-profile.json`:

1. В arms укажите реальные `baseURL`, либо для `counts-on` используйте Playwright
   `baseURL` через `API_BASE_URL`. Для dev это обычно **http://localhost:5198**
   или **https://localhost:5199**. В глобальном Playwright config другой default,
   поэтому задайте URL явно. Deployment URL имеет приоритет.
2. В `serverBuild.evidence` запишите путь/идентификатор build stamp или deployment
   evidence реально запущенного сервера. Поставьте `configurationConfirmed=true`
   только после проверки effective configuration и restart.
3. В users.A/B внесите соответствующий `/auth/me.id` в `userEntityId`.
   Все IDs храните строками. Используйте реальные effective
   `allowedInstanceIds` / `allowedScopeIds` из Corporate permissions этой identity.
   `[]` означает пустой allow-list. `null` разрешается только для подтверждённого
   unrestricted доступа, и никогда не подставляется автоматически.
4. Поставьте `grantsConfirmed=true` после проверки прав, включая owner override.
   Предикат точно соответствует handoff: instance AND (null scope OR allowed scope),
   OR ownerId=userEntityId. Grants A нельзя использовать как oracle для B.
5. `fixtureSnapshotConfirmed=true` означает, что выбранные Neo4j fixtures относятся
   к этому серверу и не меняются во время запуска.

Можно оставить недоступные arms и B неподтверждёнными: соответствующие кейсы будут
`Skipped` с конкретной причиной `Blocked`. Не переключайте flags только ради
того, чтобы снять gate без реального сетапа.

## 5. Проверить необходимые фикстуры

| Кейсы | Минимальные данные |
| --- | --- |
| O02-05/06 | >25 / >100 visible apartments; для 06 хотя бы один multi-chunk record |
| O02-07/20 | stored Bedrooms 2 и 3, Deck 7; для 20 full matching total >5 |
| O02-08 | >5 apartments с Bedrooms 2, пять distinct источников |
| O02-09 | специальный fixture: Bedrooms 2 + Port Seward, Alaska; exact Seward нигде нет |
| O02-10 | events с Type FA и Fitness Activity; <=100 raw Type values; правильные aliases |
| O02-11 | Bedrooms distribution <=100 значений; нужен отдельный no-value record |
| O02-12 | >=2 полных Status labels с Cancelled, нет standalone Status; Booking Status Cancelled |
| O02-13 | apartments без QAAbsentField; events Nation Indonesia и нет Port Indonesia |
| O02-14 | populated Bedrooms, нет exact/token 99 |
| O02-15 | реальные Type values при events undeclared |
| O02-16/23 | events metadata createdAtUtc внутри и вне September 2026 |
| O02-17 | target qa-oct02-author@example.test и другой автор в visible apartments |
| O02-18 | A-only и shared records, разные ненулевые totals A/B; bounded fixture <=10000 records |
| O02-19 | >100 populated Port values в logbooks и отдельный missing-Port record |
| O02-21/22 | September port-visits с источниками; apartments вне этого окна для 22 |

Авторская выборка O02-17 в handoff ограничена 40 records. Если в ней не встретились
оба автора, fixture будет Blocked. Resolved `AUTHORED_BY.entityId` целевого автора
из этой выборки используются в oracle; при отсутствии resolved IDs применяется
email/display/username fallback исходного запроса.

Для O02-11 отсутствие missing bucket блокирует **этот subcheck после проверки
основного breakdown**. Для follow-up правильное число с другим маршрутом не
засчитывает ветку: O02-20 требует ordinary `follow_up`, O02-21 — redirect evidence.

## 6. Диагностика, если answer-log недостаточен

Обычный answer-log автоматически используется для `agent.steps`, routing и
redirect. `toolArgsSummary` может быть обрезан или не содержать нужные date keys.
Отсутствующий ключ в summary не считается доказательством отсутствия date filter.
Нет гарантированного `answerLog.countBlocks`, и спек его не выдумывает.

Дополнительно поддерживаются **реальные**, заранее настроенные sanitized captures:
добавьте `"diagnosticDirectory": "E:/Launch/playwright_node/secrets/oct02-diagnostics"`
в локальный профиль. Ваш диагностический экспорт должен записывать
`<assistantMessageId>.json` до проверки соответствующего ответа. ID выводится в
консоли и сохранён в attachment. Формат нормализации:

```json
{
  "sessionId": "ACTUAL_SESSION_ID",
  "assistantMessageId": "ACTUAL_MESSAGE_ID",
  "source": "actual server/provider capture path and correlation reference",
  "provider": "openai",
  "toolApi": "responses",
  "toolCalls": [
    {
      "toolName": "list_items",
      "args": {
        "collection": "apartments",
        "fromDate": null,
        "toDate": null,
        "countOnly": true
      },
      "resultText": "ACTUAL captured tool output; do not fabricate COUNT text"
    }
  ],
  "catalog": "ACTUAL captured catalog for this turn, needed for O02-05"
}
```

Это формат входного доказательства, а не новая HTTP-схема приложения.
Экспортёра provider traces в этом репозитории нет; спек сам не включает глобальное
логирование сервера и не создаёт фиктивные captures. Если diagnostics уже доступны
в вашем test environment, нормализуйте их этим способом. Иначе:

- O02-05 проверит честность ответа, но отсутствие нового COUNT/catalog останется Blocked;
- O02-16 может доказать даты через полный `toolArgsSummary`; иначе branch proof Blocked;
- O02-22/23 потребуют реального `tool_api=responses` capture; числовая часть проверяется первой;
- O02-19 при сокращённом display сможет проверить полный breakdown по настоящему tool output.

Сохраняйте только относящиеся к тесту tool calls. Не включайте authorization,
cookies, keys, полные histories чужих разговоров или чужие тексты документов.
API traces отключены для этого спека: вместо них прикрепляются safe evidence,
промпты, отредактированный ответ, oracle counts, routing, tool summaries и cleanup.
Проверки английского текста детерминированные. Если корректный ответ сформулирован
в неподдерживаемом формате или другом языке, извлечение числа завершится явной
ошибкой с attachment для разбора, а не совпадением случайного числа из цитаты.

## 7. O02-04: настоящий Desktop capture

Этот кейс нельзя подтвердить handmade multipart или thumbs API. В dedicated
Desktop profile временно укажите `Feedback:EndpointUrl` отдельного receiver,
верните 2xx и выполните шесть submissions по handoff. Вручную подтвердите dialog
close; для message-origin сохраните IDs выбранного ответа. После capture верните
исходный endpoint. Нужны completed main-chat и Sidecar answers.

Добавьте `desktopCaptureFile` в локальный профиль. Receiver capture JSON:

```json
{
  "provenance": "DesktopApp",
  "isolatedReceiver": true,
  "desktopCommit": "72aa97f2c95aa3d7aeb60afc1ede85a872d21818",
  "source": "actual receiver capture path plus assisted UI observation reference",
  "reports": [
    {
      "method": "POST",
      "contentType": "multipart/form-data; boundary=ACTUAL_BOUNDARY",
      "reportPartContentType": "application/json",
      "reportId": "ACTUAL_X_FEEDBACK_REPORT_ID",
      "receiverStatus": 200,
      "dialogClosed": true,
      "report": {
        "category": "Other",
        "description": "QA-OCT02 feedback category check",
        "origin": "chat-message",
        "sessionId": "ACTUAL_SESSION_ID",
        "messageId": "ACTUAL_MESSAGE_ID"
      },
      "selectedSessionId": "ACTUAL_SESSION_ID",
      "selectedMessageId": "ACTUAL_MESSAGE_ID"
    }
  ]
}
```

В `reports` должны присутствовать все шесть сочетаний category/origin из handoff,
с уникальными реальными report IDs. Не заполняйте пример выдуманными результатами.
Своего Desktop driver/receiver этот API-спек не запускает. Без настоящего capture
O02-04 остаётся Blocked; проверка имеющегося capture требует участия пользователя.

## 8. Запуск

В PowerShell или environment IDE укажите те же существующие AUTH_*/NEO4J_*.
URL `counts-on` можно задать явно в profile вместо `API_BASE_URL`.

```powershell
Set-Location E:\Launch\playwright_node
$env:API_BASE_URL = 'http://localhost:5198'
$env:OCT02_PROFILE_FILE = 'E:\Launch\playwright_node\secrets\october-02-profile.json'

npx.cmd playwright test tests/MatangaChanges/October/october-02-merged-changes.spec.ts --list
npx.cmd playwright test tests/MatangaChanges/October/october-02-merged-changes.spec.ts --grep 'O02-06:' --workers=1
```

Потом можно запустить весь спек:

```powershell
npx.cmd playwright test tests/MatangaChanges/October/october-02-merged-changes.spec.ts --workers=1 --output=test-results/october-02
```

Для одного сервера группы запускаются отдельно:

```powershell
# Flag off, после отдельного restart с RecordCountsEnabled=false:
npx.cmd playwright test tests/MatangaChanges/October/october-02-merged-changes.spec.ts --grep 'O02-(05|17):' --workers=1

# Unified + Responses, после нужного restart:
npx.cmd playwright test tests/MatangaChanges/October/october-02-merged-changes.spec.ts --grep 'O02-(20|21|22|23):' --workers=1
```

Необходимые зависимости уже объявлены в package.json: Playwright, ts-node,
TypeScript, neo4j-driver. Если `node_modules` отсутствует, восстановите зависимости
штатным способом репозитория (`npm.cmd ci`, при наличии актуального lockfile).

Каждый тест создаёт свои сессии; within-case prompts идут последовательно после
persisted Complete и доступного answer-log. Cleanup удаляет только test-owned
сессии через API. Исходные записи Neo4j и пользовательские разговоры не удаляются.
Серверные конфигурации спек не меняет. После ручного изменения profiles восстановите
оригинал и выполните restart.

В HTML/Allure attachments ищите `O02-XX-evidence` и причины `Blocked`.
Не считайте общий зелёный exit code подтверждением продукта, если кейсы skipped.
Discovery и TypeScript compilation также подтверждают только структуру.
