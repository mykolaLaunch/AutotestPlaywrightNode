# Инструкция для Playwright API-тестов: dev после `910d2a37`

Этот документ передайте исполнителю как задачу на **отдельные, независимо запускаемые** API-тесты для кейсов **S30-05, S30-06, S30-07, S30-08, S30-09, S30-19, S30-22** из [HTML-плана](manual-test-plan-2026-09-30.html). Они соответствуют строкам Qase с теми же ID. Не подменяйте требуемую фикстуру ответом mock-сервера: если нет обновлённого LocalApi, пользователя, нужного объёма данных или второго окружения, помечайте тест `skip/Blocked` с конкретной причиной.

## Общая среда и фикстуры

- Используйте уже существующие в Playwright-проекте `baseURL`, авторизацию и сборщик логов. Не храните bearer-токен в spec, trace или отчёте. У тестового пользователя должно быть право `ChatRead`; для S30-22 нужен отдельный Corporate/SSO-стенд и административная возможность деактивации тестового пользователя.
- В текущем `src/Api/LocalApi/appsettings.json` LocalApi слушает `http://localhost:5198` и `https://localhost:5199`. Адрес установленного/Corporate сервера берите из окружения. Схема и порт могут отличаться.
- S30-05: у пользователя ≥6 активных сессий. S30-06: ≥3 архивных. S30-07: своя сессия с ≥5 сообщениями, хотя бы один ответ с citation и, для проверки вложений, один message с attachment. Для cursor чужой сессии нужна вторая собственная сессия. Можно создать эти данные через имеющиеся fixture helpers либо UI; не менять чужие или боевые данные.
- Для диалога с >50 сообщениями найдите кандидата read-only запросом из HTML-плана. `id` PostgreSQL `bigint`: сравнивайте как строку/BigInt, не преобразуйте в JS `number` без проверки диапазона.
- S30-19: нужен `RetrievalAdmin`, LocalApi с `Retrieval:Hops=3` и `Retrieval:RerankerTelemetry=true`, доступ к его журналу и доступный индексированный документ с цепочкой `Chunk-[:NEXT]->Chunk-[:NEXT]->Chunk`. Выберите документ read-only Cypher из HTML-плана. Данные, созданные вручную для S30-18, не подходят: у них нет embedding и NEXT/SIMILAR.
- В S30-22 получите токен пользователя до деактивации. Этот кейс выполняется только на изолированном стенде; восстановите состояние пользователя после проверки через штатный процесс.

## HTTP-контракты из кода

Все перечисленные `GET /chat/sessions...` требуют `ChatRead` (см. `ChatSessionsController`). JSON имена полей сериализуются в camelCase. Сервер ограничивает заданный `limit` до **500**; отсутствие `limit` сохраняет прежний контракт полного списка.

### S30-05 — активные сессии, offset и keyset cursor

```http
GET /chat/sessions
GET /chat/sessions?limit=2&offset=0
GET /chat/sessions?limit=2&offset=2
GET /chat/sessions?limit=2&beforeActivityUtc=<UTC>&beforeId=<ID>
GET /chat/sessions?limit=0
GET /chat/sessions?offset=-1
GET /chat/sessions?limit=2&beforeId=<ID>
```

Первый запрос возвращает все доступные незархивированные сессии. Страница содержит максимум 2 записи, порядок — `lastMessageUtc ?? createdUtc` по убыванию, затем `id` по убыванию. Курсор берите из **последней** строки первой страницы: время — `lastMessageUtc`, если оно есть, иначе `createdUtc`; время сериализуйте ISO 8601 UTC, параметры кодируйте через `URLSearchParams`. Keyset-страница содержит только более старые записи и не повторяет ID первой. `limit=0`, отрицательный `offset`, один параметр курсора без второго дают HTTP 400. Для `limit=501` ожидайте максимум 500, не 400. Отдельно проверьте отсутствие сессий другого owner на Corporate-фикстуре.

### S30-06 — архивные сессии

```http
GET /chat/sessions/archived?limit=2&offset=0
GET /chat/sessions/archived?limit=2&offset=2
GET /chat/sessions/archived?limit=0
GET /chat/sessions/archived?offset=-1
```

Первая страница содержит две записи, страницы не пересекаются. Порядок: `updatedUtc DESC, id DESC`; все строки `archived=true`. Неверные параметры дают HTTP 400. Архивный endpoint использует `limit/offset`; keyset-параметры ему не заявлены.

### S30-07 — страницы сообщений

```http
GET /chat/sessions/<SESSION_ID>/messages
GET /chat/sessions/<SESSION_ID>/messages?limit=2
GET /chat/sessions/<SESSION_ID>/messages?limit=2&before=<OLDEST_ID_FROM_FIRST_PAGE>
GET /chat/sessions/<SESSION_ID>/messages?before=0
GET /chat/sessions/<SESSION_ID>/messages?limit=0
GET /chat/sessions/<SESSION_ID>/messages?limit=2&before=<ID_FROM_OTHER_SESSION>
```

Без параметров возвращается весь диалог, с `limit=2` — два **новейших** сообщения в порядке `createdUtc ASC, id ASC`. `before` — id **первого (самого старого)** сообщения текущей страницы; следующий ответ содержит только более старые. Сравните множества ID с полным списком и убедитесь, что citation/attachment относятся к своему сообщению, а одна реплика с несколькими citations не размножилась. `before=0` и `limit=0` дают 400; чужой cursor даёт пустой массив, а не первую страницу. `limit=501` ограничивается 500. `answerLogJson` и `searchVector` отсутствуют в этой модели ответа: диагностика отдельно доступна через `GET /chat/messages/{messageId}/answer-log` при нужных правах.

### S30-08 — сжатие и компактный JSON

```http
GET /chat/sessions?limit=5
Accept-Encoding: br
```

Нужны **сырые** заголовки и байты ответа: Playwright/Node может автоматически распаковать тело. Если транспорт распаковывает автоматически, проверяйте `Content-Encoding` отдельно и не пытайтесь распаковать второй раз; при необходимости используйте низкоуровневый клиент в том же spec. Ожидайте HTTP 200, `Content-Encoding: br`, корректный JSON-массив после одной распаковки. Повторите без `Accept-Encoding`: `Content-Encoding` отсутствует, тело является компактным JSON без pretty-print отступов. Не сравнивайте размер для пустой фикстуры как доказательство ускорения.

### S30-09 — Swagger в Production/Development

```http
GET /swagger
GET /swagger/v1/swagger.json
```

Запустите две **отдельные конфигурации** LocalApi: `ASPNETCORE_ENVIRONMENT=Production` без `Swagger:Enabled` (оба пути не обслуживаются, HTTP 404), затем Development или Production с `Swagger:Enabled=true` (UI/JSON доступны; `/swagger` может перенаправить на `/swagger/index.html`). Проверьте запись `Swagger/OpenAPI endpoints enabled/disabled` в startup log. Не меняйте настройку на работающем боевом сервисе.

### S30-19 — предел двух переходов между Chunk

```http
POST /bench/rerank
Authorization: Bearer <RETRIEVAL_ADMIN_TOKEN>
Content-Type: application/json

{"query":"<distinctive phrase from seedText>","sources":["<source from Neo4j query>"],"limit":10}
```

Этот endpoint вызывает retrieval напрямую и передаёт настроенное `Retrieval:Hops`; обычный агентный `search` задаёт `GraphHops=0`, поэтому проверка через чат не доказывает S30-19. Запускайте на тестовом LocalApi после установки `Hops=3` и `RerankerTelemetry=true` и перезапуска. Перед тестом выполните Cypher из S30-19 в HTML-плане, выберите доступный документ с embedding и двумя NEXT и подставьте его `source` и характерную фразу из `seedText`. При отсутствии фикстуры — `skip/Blocked`; подготовьте документ обычной синхронизацией коннектора, не ручным `CREATE` узлов.

На сервере с `Auth:Mode=Local` авторизация выдаётся локальному пользователю автоматически. В Corporate-режиме используйте bearer token с `retrieval:admin` либо, если API keys включены, ключ с тем же разрешением в заголовке `X-Api-Key` вместо `Authorization`. HTTP 401 указывает на отсутствие/отклонение учётных данных или неверный сервер; HTTP 403 — на недостаточные права. Не записывайте token/API key в spec или журнал.

Для ручного прогона двух запросов есть [готовый PowerShell-скрипт](s30-19-bench.ps1). Его значения по умолчанию используют обнаруженный индексированный документ National Taichung Theater из коннектора `navigator`; параметрами `-Query`, `-Source` и `-BaseUrl` можно выбрать другой результат запроса или сервер. Для проверки предупреждения передайте `-LogPath` с файлом журнала LocalApi.

Первый ответ: HTTP 200, JSON с `chunks > 0`, `dataItems`, `elapsedMs`; запрос заканчивается без зависания, журнал LocalApi содержит одно предупреждение `Retrieval:Hops is 3 but neighbor expansion is capped at 2 hops`. Повторите идентичный POST без перезапуска: снова `chunks > 0`, нового такого предупреждения нет. Предупреждение возникает только после непустого начального поиска и только один раз на экземпляр `Neo4jGraphStore`, поэтому сравнивайте журнал в окне данного запуска. HTTP 404 означает выключенный `RerankerTelemetry`, 401/403 — отсутствие роли/токена; эти ответы не являются результатом проверки графа. Не делайте жёсткий порог `elapsedMs` без базового замера стенда.

### S30-22 — деактивация SSO-пользователя

```http
GET /chat/sessions
Authorization: Bearer <TOKEN_FROM_TEST_IDP>
```

Сначала выполните несколько запросов одним валидным токеном: ожидайте 200. Деактивируйте этого же тестового пользователя через штатный IdP/SCIM; **следующий** запрос с прежним токеном должен быть отклонён по политике стенда (не закрепляйте 401 против 403 без проверки конфигурации auth handler). Повторно получать токен нельзя: проверяется именно немедленная ревокация доступа при сохранённом claim-sync cache. Отмечайте Blocked, если нет изолированной SSO-фикстуры или безопасного способа деактивации.

## Правила реализации и отчёт

Создайте один spec с семью `test(...)`, один на ID; каждый тест сам проверяет свою фикстуру и не зависит от порядка других. Запросы выполняйте через API-контекст Playwright, кроме проверки сырых сжатых байтов, если он их распаковывает. Используйте существующую авторизацию и конфигурацию проекта; не создавайте токены в исходниках. В assertions проверяйте статус, форму JSON, порядок и ID, границы страниц, отрицательные запросы и отсутствие дубликатов. Для S30-09/S30-19/S30-22 нужны отдельные настроенные окружения, поэтому настройте явные env-гейты и пишите причину пропуска. Для S30-19 сверяйте наличие предупреждения в журнале только на изолированном запуске LocalApi: глобальный счётчик предупреждений общего сервера непригоден для независимого API-теста.

Логируйте ID кейса, endpoint без секрета, HTTP status, число строк/ID и тип ошибки. Не логируйте `Authorization`, cookie, тела личных сообщений, цитаты из чужой почты и секреты. Завершённый `GET` — достаточен для этих endpoint; если по желанию используете `POST /chat/stream` для создания fixture, разбирайте SSE до `[DONE]`, проверяйте `event: error` даже при HTTP 200 и не объявляйте такой запрос успешным по статусу 200.

Источники контрактов: `src/Api/LocalApi/Controllers/ChatSessionsController.cs`, `src/Api/LocalApi/Controllers/RerankerBenchController.cs`, `src/Services/Retrieval/SearchToolExecutor.cs`, `src/Adapters/Storage/Neo4jGraphStore.cs`, `src/Services/Chat/PostgresChatHistoryService.cs`, `src/Domain/Model/Chat/ChatSessionPaging.cs`, `src/Domain/Model/Chat/ChatMessagePaging.cs`, `src/Api/LocalApi/Program.cs`, `src/Platform/Auth/JitProvisioningMiddleware.cs`.
