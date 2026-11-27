# October 05: подготовка и запуск

Спек: `tests/MatangaChanges/October/october-05-merged-changes.spec.ts`.
Источник требований: `api-playwright-handoff-2026-10-05.md` в этой папке.
52 API-кейса зарегистрированы с исходными ID. Ещё 14 companion-кейсов требуют
.NET/Desktop; их состояние сохраняется в attachment `O05-companion-summary`.
Полные предусловия, действия, ожидаемые результаты, английские вопросы и SQL/Cypher
находятся в `qa/test-cases/october-05-merged-changes.json`.

## 1. Подготовить приложение и Corporate авторизацию

1. Развернуть тестовую сборку LocalApi и AgentHost на commit
   `e12b6f2d9faa9ba7cff78d018b5990f64b274be0`. Запустить LocalApi первым,
   чтобы применились миграции, затем AgentHost. Указать свидетельство именно
   работающей сборки в `arms.<name>.serverBuild.evidence`.
2. Использовать отдельную тестовую среду и реальные адреса её компонентов.
   Dev по handoff слушает `http://localhost:5198` и `https://localhost:5199`.
   В существующем Playwright config default — `https://localhost:5198`,
   поэтому явно задать `baseURL` в профиле или `API_BASE_URL`.
3. Сохранить прежние настройки перед изменениями. Для counts, языка, Swagger,
   faults подготовить отдельные заранее настроенные серверы/профили.
   Одинаковый URL допустим только для совместимых настроек. Пример JSON содержит
   одинаковый URL-заглушку: он НЕ разворачивает отдельные серверы.
4. Использовать существующий `AuthTokenProvider`, как в остальных Corporate-тестах:
   `AUTH_TOKEN_URL`, `AUTH_CLIENT_ID`, `AUTH_ADMIN_USERNAME/PASSWORD` для A,
   `AUTH_USER_USERNAME/PASSWORD` для B. `AUTH_DEFAULT_PASSWORD` поддерживается
   существующим провайдером. Он отправляет password grant без client secret;
   если ваш client требует иной grant/secret, использовать токен через tokenEnv,
   полученный уже существующим механизмом. Не записывать секреты в профиль.
5. Если Keycloak запрещает Direct Access Grants, использовать токен,
   полученный существующим PKCE/SSO механизмом: в `users.A.tokenEnv` записать
   ИМЯ переменной окружения с токеном. Для B и отдельного пользователя деактивации
   нужны собственные токены/учётные записи, соответствующие `userEntityId`.
6. Подтвердить `/auth/mode = Corporate`, `/auth/me.id`, роли и effective grants.
   Клиент выполняет этот preflight перед каждым кейсом и не переключается в Local.
   История требует ChatRead, запись — ChatWrite, `/bench/rerank` — RetrievalAdmin.
   `allowedInstanceIds` и `allowedScopeIds` должны быть фактическими string ID.
   `[]` означает отсутствие разрешённых объектов. Для Corporate count cases handoff
   требует явные массивы: параметрические блоки с `null` предназначены только Local.
   `authorEntityIds` также брать из фактического fixture.

Playwright и CLI из IDE должны получать те же переменные. `loadEnvOnce()` использует
существующий минимальный `.env` loader; `.env` этого репозитория не защищён `.gitignore`,
поэтому не добавлять его в git. Профиль и локальные адаптеры хранить в ignored `secrets/`.

## 2. Создать локальный профиль

```powershell
Set-Location E:\Launch\playwright_node
New-Item -ItemType Directory -Force -Path secrets | Out-Null
Copy-Item documentation\october\05\october-05-profile.example.json secrets\october-05-profile.json
$env:OCT05_PROFILE_FILE = 'E:\Launch\playwright_node\secrets\october-05-profile.json'
$env:API_BASE_URL = 'http://localhost:5198'
```

В копии профиля:

- заполнить `environmentName`, `testEnvironmentConfirmed`;
- подтвердить users и адреса/фактические настройки нужных arms;
- для каждого подготовленного кейса установить `cases.<ID>.confirmed=true`,
  записать `evidence` и дополнительные поля из таблиц ниже;
- для подсчётов остановить изменение общей популяции Neo4j и установить
  `fixtureSnapshotConfirmed=true`. Снимок перепроверяется после кейса;
- относительные пути разрешаются от корня репозитория; абсолютные пути удобнее для IDE.

Неподготовленные кейсы оставлять `confirmed=false`. Это приводит к конкретному
`Skipped / Blocked`, а не к проходящему тесту с ослабленными assertions.

### Configuration arms

| Arm | Что подготовить |
| --- | --- |
| default | Corporate LocalApi; собственная история и исходные synced fixtures |
| counts-on | RecordCountsEnabled=true; apartments/events/port-visits/logbooks объявлены |
| counts-off | RecordCountsEnabled=false; StructuredFieldCollections=[] |
| undeclared-events | Counts=true; apartments объявлены, events не объявлены |
| unified | UnifiedAgentEnabled + UnifiedFollowUpEnabled; все 4 collections; OpenAI Responses search |
| files / no-local-files | Две доступные контрольные файловые записи / отдельный профиль без подключённого local-files |
| hops | Isolated=true; Hops=3, RerankerTelemetry=true; свежий process log и RetrievalAdmin |
| swagger-off / swagger-on | Два адреса Production, Swagger отключён/включён; logFile включённого процесса |
| american / british / language-blank | Prompting:ResponseLanguage соответственно American English / British English / пусто |
| openai-model / anthropic-model / google-model | Рабочие answer-модели; для O05-55 также American English |
| actions | Включены /logbook-create и /logbook-update; настоящий WorldCentral QA account |
| categorizer-default | Нет client override: provider=openai, model=gpt-5.6-luna, thinkingLevel=off |
| faults / zero-retry / long-outage | Изолированные заранее настроенные fault/retry варианты |
| rls | Малый реальный pool; direct PostgreSQL либо подтверждённый session pooler |

Для aliases добавить в counts-on/unified `valueAliases.Type`:
`{"FA":"Fitness Activity","DE":"Destination Experience"}`. Сами настройки LocalApi
копировать из исходного handoff в активный профиль приложения, сохраняя остальные ключи.
JSON автотестов описывает подготовку, но не меняет конфигурацию приложения.

Swagger включать через deployment-local `appsettings.client.local.json`
(`{"Swagger":{"Enabled":true}}`) и перезапуск нужной LocalApi; сохранить и
восстановить исходный override. Не менять общий default appsettings ради этого теста.

### DB-клиенты

Спек использует существующие DBTool/Neo4jTool, запросы только read-only:

- PostgreSQL: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`;
- Neo4j: `NEO4J_URI`, `NEO4J_LOGIN`, `NEO4J_PASSWORD`, `NEO4J_DATABASE`.

Именно `NEO4J_LOGIN` используется Playwright helper. Для .NET companion gates имя
может отличаться (`NEO4J_USER` и др.); сверить исходник каждого теста.
Рекомендуется fixture reader с нужными правами, отдельный от product account с RLS.
Иначе SQL oracle сам окажется ограничен другим владельцем. Не брать connection
strings из файлов приложения и не публиковать строки/opaque cursor в отчётах.

## 3. Подготовить данные для обычных кейсов

| IDs | Данные/дополнительные поля `cases.<ID>` |
| --- | --- |
| 05 | A имеет >=6 собственных active sessions; история стабильна |
| 06 | >=3 собственных archived sessions |
| 07 | Собственная sessionId с >=5 messages, citation + attachment; другой собственный чат для чужого cursor |
| 08 | Непустой собственный список; raw Brotli + обычный JSON без автоматической декомпрессии |
| 09 | Оба Swagger arms и реальный свежий startup log |
| 19 | Embedded Chunk с двумя NEXT связями, нормальная ingestion, свежий hops log |
| 20 | QA30-INGEST.txt и `controlPhrase`; реальная classifier/timing диагностика |
| 25–43 | Source SQL/Cypher + исходные поля/значения, multi-chunk/missing-field/alias/tails/date fixtures; B для 38 |
| 53 | QA-OCT05-DESKTOP.txt: amber desktop 505; QA-OCT05-SERVER.txt: violet server 505; `forceLocalTraceFile` с реальным @local / ForceLocal trace |
| 54 | Synced QA OctFive Resident R/705 и future Guest G/706; `multiApartmentIdentity`, `multiApartmentDisplay` через slash, `unknownApartmentIdentity`, `forbiddenInventedApartment` |
| 55 | 3 answer providers в `models`; enabled QA action/service/date; passenger `octFiveResident`; American English на каждом answer arm |
| 56 | Все 3 языковых arms; фактический answerSystemPrompt для blank |
| 57 | Connected QA file с coral triangle 505; доступный web search; `openAiSpecificPromptMarker` из фактической OpenAI-only инструкции; hotel trace |
| 84–88 | WorldCentral passengers R Paul Coralton 705, G Paul Coralton 706, S Oliver Coralton 707, их реальные UUID + service; 88: `updateRecordId` и полный `updateBaselineFields` из schema-mapped полей подготовленного QA-OCT05-UPDATE |
| 86 | Контролируемый live passenger ordering, `sourcePaulMatches>40`, `residentSourcePosition>20`, `rarePageSize<100`, `executionDate` YYYY-MM-DD и actual search_passengers trace |
| 96 | Shipped categorizer реально исполняется на 3 исходных вопросах; synced control file/apartments |
| 100 | Выделенная собственная QA conversation >50 messages; `sessionId`, `draftId`, `oldMessageId`, action schema; actual main + Sidecar + negative-fetch capture |

Данные WorldCentral создавать в тестовом account через обычный UI/provider workflow,
затем нормальный sync. UUID пассажиров сверять с WorldCentral, а не Neo4j roster.
Для действий заполнить `actionId` из GET `/api/actions`, поля `paths.passengerId`,
`paths.apartmentNumber`, `paths.description`, при необходимости `paths.serviceId`,
`paths.recordId`, `paths.requiresPassengerConfirmation` из фактической action schema.
Тест получает schema по URL, возвращённому catalog; нового schema endpoint не предполагает.

```json
{
  "confirmed": false,
  "evidence": "REPLACE_WITH_ACTUAL_WORLDCENTRAL_FIXTURE_EVIDENCE",
  "actionId": "REPLACE_ENABLED_ACTION_ID",
  "serviceId": "REPLACE_ACTUAL_QA_SERVICE_ID",
  "paths": {
    "passengerId": "REPLACE_ACTUAL_SCHEMA_PATH",
    "apartmentNumber": "REPLACE_ACTUAL_SCHEMA_PATH",
    "description": "REPLACE_ACTUAL_SCHEMA_PATH",
    "serviceId": "REPLACE_ACTUAL_SCHEMA_PATH"
  },
  "passengers": {
    "resident": {"uuid":"REPLACE_UUID","type":"R","apartment":"705","source":"REPLACE_WORLDCENTRAL_ORACLE"},
    "guest": {"uuid":"REPLACE_UUID","type":"G","apartment":"706","source":"REPLACE_WORLDCENTRAL_ORACLE"},
    "socialResident": {"uuid":"REPLACE_UUID","type":"S","apartment":"707","source":"REPLACE_WORLDCENTRAL_ORACLE"}
  },
  "clarifications": [{"when":"service", "answer":"Use QA-OCT05-Service; keep the draft unsubmitted."}]
}
```

Это пример структуры, а не готовые grants/UUID/field names. Для O05-55 добавить
`passengers.octFiveResident` и ответы о тестовых service/date в `clarifications`.
Все пользовательские вопросы и ответы-уточнения писать на английском.
Исходные вопросы с датой 2026-10-05 тест намеренно не переписывает. Onboard dates
подготовить на день фактического запуска и записать `executionDate` для O05-86.

O05-100 восстанавливает исходные fields pending draft в finally. Подготовленный чат
не удаляет: новый QA turn останется в выделенной fixture conversation. Остальные
тесты удаляют только созданные ими сессии. Submit/confirm WorldCentral не вызывается.

## 4. Диагностика настоящих chat/tool/provider вызовов

Если answer-log не содержит нужных аргументов/результатов, нужен реальный exporter
серверной диагностики в `diagnosticDirectory/<assistantMessageId>.json`. Записывать
файл атомарно до завершения проверки соответствующего turn. Ручное заполнение
предполагаемых результатов не является доказательством выполнения ветки.

Минимальная структура:

```json
{
  "sessionId":"ACTUAL_INT64_STRING",
  "assistantMessageId":"ACTUAL_INT64_STRING",
  "source":"ACTUAL_CORRELATED_SERVER_LOG_OR_TRACE",
  "provider":"ACTUAL_SEARCH_PROVIDER",
  "toolApi":"ACTUAL_TOOL_API",
  "catalog":"ACTUAL_TOOL_CATALOG_IF_NEEDED",
  "toolCalls":[{"toolName":"ACTUAL_TOOL","args":{},"resultText":"ACTUAL_COMPLETE_SAFE_RESULT"}]
}
```

Дополнительные поля зависят от сценария:

- 20: `clockAlignmentConfirmed`, `serverToClientOffsetMs`, `categorizerCompletedAtUtc`;
- 56/57: `answerSystemPrompt`; 57: `hotels` (name/address/website/currency/
  estimatedNightlyRate/priceSource=public-estimate), сопоставленные с реальным ответом;
- 86/87: `passengerLookup={source,requests:[{url,returnedRows}],modelResult}`;
  реальные candidates, totalReturned, truncated, optional totalMatched и lookupFailed;
- 98: `upstreamStatus`, если типизированный код отсутствует в реальном SSE error.

SSE читается по мере получения, включая разрезанные UTF-8/frame chunks. HTTP200 и DONE
с error не означают успех. После DONE ожидается persisted Complete + answer-log либо
ожидаемый Error. Последующий follow-up отправляется только после persistence.
Из captured trace исключить credentials, cookies, raw private records. Спек отключает
credential-bearing Playwright trace и прикладывает case-correlated safe evidence.

## 5. Controlled fixtures: требуется реализация для вашего стенда

Handoff не предоставляет fault/admin API. Для 22,59,61,62,66,67,71,74,75,79,80,81,82,87,98
нужен операторский CommonJS-модуль `cases.<ID>.adapterModule` в ignored secrets/.
Его implementation должен управлять реальным fake provider/network proxy/контейнером
изолированного стенда и читать реальные SQL/log/provider observations.
Без такого модуля тест Blocked до HTTP-действий; спек не вызывает фиктивные endpoints.

```typescript
export async function createFixture(caseId: string): Promise<ControlledFixture>;
interface ControlledFixture {
  prepare(context: Scenario): Promise<void>;
  step(name: string, context: Scenario): Promise<Record<string, unknown>>;
  restore(context: Scenario): Promise<void>;
}
```

Каждый `step` возвращает `caseId`, `source`, `observedAtUtc` плюс реальные значения,
которые проверяет соответствующий scenario-module. Названия шагов перечислены ниже;
точная форма результата видна возле каждого вызова `observe/observation` в support.
Это нормализация фактических наблюдений, а не разрешение возвращать ожидаемые константы.
prepare сохраняет исходные faults/settings; restore вызывается в finally даже при
ошибке prepare. Восстановление должно быть идемпотентным и дождаться здоровья среды.
Ошибка restore отражается в evidence и не превращает кейс в успешный.

| ID | Шаги/наблюдения |
| --- | --- |
| 22 | deactivate; actual target user ID/status; восстановить отдельного user в restore |
| 59 | imap-kill-prefix; imap-restore-and-drain; imap-kill-prefix-restart-arm; imap-restore-restart-and-drain: prefix IDs, dead/new session IDs, checkpoint phase, restart/drain times |
| 61 | filesystem-fail-after-mint; filesystem-restore-without-edit-and-drain; filesystem-fail-and-graceful-restart: hashes, pending mint, scheduled delay sequence/cap600, reloaded FailedIngestFiles |
| 62 | filesystem-delay-after-mint; filesystem-graceful-stop-release-and-restart: mint/stop/release/ingest/exit/deadline times, graceful mode, no ingestion cancellation |
| 66 | calendar-expire-token-and-two-polls; calendar-expand-backfill-and-sync: 410/full/incremental sequence, changed window; restore original settings |
| 67 | calendar-fail-after-prefix; calendar-edit-prefix-graceful-restart-and-drain: checkpoint, edit/restart times, SQL version increment, no replay loop |
| 71 | drive-poison-five-counted-polls; drive-poll-after-abandon-and-edit; drive-fresh-global-outage-more-than-five-polls; drive-restore-without-edit-and-drain; drive-postgres-outage-aborts-pass |
| 74 | rest-page2-503-retry-and-drain; rest-page2-429-retry-and-drain; rest-terminal-401; rest-terminal-404; rest-exhaust-retries-and-next-poll: actual requests/pages/timestamps, Retry-After, per-shard summary |
| 75 | work-item-neo4j-release/restore-and-complete; work-item-provider-429-release/restore-and-complete; work-item-provider-503-release/restore-and-complete; work-item-prepare-next-signed-item |
| 79 | workers-postgres-outage-and-recovery; workers-second-postgres-outage-and-recovery; workers-neo4j-outage-and-recovery: per-loop signatures/counts/recoveries, no duplicate EF trace |
| 80 | short-postgres-restart; zero-retry; recover-zero-retry; long-outage; recover-long-outage: overlapping request/fault timestamps, actual retries/recovery |
| 81 | arm-finished-answer-save; finished-save-report; arm-regenerate-preparation; regenerate-report: whole-unit retries and transaction/cleanup evidence; runtimeSessionId provided by test |
| 82 | pooled-api-connection-report: real physical connection reused across A/B plus companion RLS gate |
| 87 | fail-all-passenger-searches; restore-passenger-provider: actual failed vs healthy-empty live lookups |
| 98 | streamed/upfront-overloaded_error, api_error, rate_limit_error; healthy-anthropic: actual partial SSE/provider faults and restored model |

Слова `release/restore-and-complete` в строке 75 означают два отдельных шага
с одинаковым prefix, например `work-item-neo4j-release` и
`work-item-neo4j-restore-and-complete`.

Для raw-version SQL задать `instanceId` вашего отдельного connector. Дополнительные
поля: 59 `externalIds`; 61 `failExternalId/goodExternalId`; 62 `externalId`;
66 `currentExternalIds/oldExternalId`; 67 `editedExternalId/failedExternalId`;
71 `bExternalId/cExternalId`; 75 `workItemId/baselineAttempts` нормального подписанного
entity_resolution item; 80 `retryDefaults=[7,10,60]`; 98 `anthropicModel` fake-provider.
Контрольные вопросы 59/61/62/66/67 используют `controlPhrases` fixture.
22 требует `userAlias=Deactivated` (не обычный A/admin).

Для 75 следующий arm готовит НОВЫЙ signed item через обычную ingestion и сообщает ID;
тест не обновляет queue/DLQ SQL. Наблюдения attempts делить на pending и claimed.
Адаптер обязан читать releases пока fault активен и дождаться completion после restore.
Для 80 предусмотреть fault barrier: outage должен реально пересекаться с SQL запроса,
а не произойти после его успеха. Request timeout360s; весь кейс timeout30min.
Для 61/75 проверяются первые backoff интервалы и фактический configured cap;
долгое ожидание до cap не является отдельным timing soak test.

Controlled cases выполнять последовательно с `--workers=1 --retries=0`.
Не запускать одновременно другой fault suite на этом же стенде.
Каждый ID имеет свой prepare/restore и работает через --grep независимо от других.
Спек использует default mode: ошибка одного ID не пропускает следующие автоматически.

## 6. Companion gates и Desktop доказательства

Companion IDs: O05-18,73,76,77,83,89,90,91,92,93,94,95,97,99.
Команды и gates брать из исходного handoff. До выполнения проверить исходник .NET:
какой connection provider использован, требуется ли opt-in, создаётся/удаляется ли
disposable DB. Проверить, что test body/assertions исполнились; silent return не Pass.
Автоматически эти .NET/UI проверки новым API-спеком не запускаются.

В `companionReports.<ID>` указать путь к нормализованному отчёту реального запуска:
`caseId`, `source`, `commit` (HEAD), `observedAtUtc`, `gatesVerified=true`,
`assertionsExecuted>0`, `passed>0`, `failed=0`, `skipped=0`.
Report exporter должен заполнять значения из исполнения, не вручную под желаемый verdict.
Отдельные companion reports также нужны для O05-82,98,100, входящих в 52 API cases.

98: дополнительно `ui.source`, `ui.desktopCommit`, `ui.visibleText` с фактическим
Anthropic 529 — Overloaded, `ui.partialTextLabelledComplete=false`.
100: `ui.source/desktopCommit`; отдельно `ui.main` и `ui.sidecar`:
`olderMessagesLoadedBeforeUpdate=false`, `fetchedDraftAndSchema=true`,
`sameDraftIdRetained=true`, `updatedDescription="QA-OCT05 unloaded draft updated"`,
`oldMessageSourcesAndPositionRetained=true`, `submitted=false`.
Негативная ветка 100: `ui.negativeFetch.fixtureVerified=true`, `diagnosticLogged=true`,
`crashed=false`. API update без этих доказательств оставляет соответствующий UI scope Blocked.
99 не подменять вручную созданным windowContext.

## 7. Запуск и результаты

```powershell
# Только discovery:
npx.cmd playwright test tests/MatangaChanges/October/october-05-merged-changes.spec.ts --list --reporter=line

# Один независимо запускаемый кейс:
npx.cmd playwright test tests/MatangaChanges/October/october-05-merged-changes.spec.ts --grep 'O05-26:' --workers=1 --retries=0 --reporter=line,html --output=test-results/october-05

# Все 52 API cases с подготовленным профилем:
npx.cmd playwright test tests/MatangaChanges/October/october-05-merged-changes.spec.ts --workers=1 --retries=0 --reporter=line,html --output=test-results/october-05
```

Из IDE запускать по gutter нужного `test`/ID с рабочей папкой корня репозитория
и `OCT05_PROFILE_FILE` в окружении run configuration. Dynamic registration видна
в Playwright Test Explorer; команды --grep выше доступны как fallback.
Для fault cases назначить workers=1 и retries=0 в IDE run configuration.

Attachments содержат case ID, user alias, deployment evidence, профиль, client timezone,
timestamps, HTTP statuses, tool/route evidence, oracle totals и cleanup. У созданных
сессий cleanup обязателен; не удаляются чужие/предварительно подготовленные сессии.
Discovery/компиляция не подтверждают работу продукта; skipped по prerequisites
отчитывать как Blocked. При отсутствии реальной диагностики не подменять branch proof
проверкой одного совпавшего числа в ответе.
