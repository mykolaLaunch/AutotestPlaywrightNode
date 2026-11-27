# Инструкция для Codex: автоматизация PDF-01, OPS-01 и BUILD-01

Работай в текущем проекте Playwright-автотестов Launch.AI. Не ограничивайся анализом: реализуй тесты, исправь связанные существующие тесты и выполни доступные проверки.

Источник требований — последние три кейса тест-плана:

1. `PDF-01` — PDF с неподдерживаемым image color space не должен приводить к отказу парсинга всего документа.
2. `OPS-01` — штатная остановка AgentHost не должна создавать ложные ERROR-логи с `OperationCanceledException` из `RestDataShard` или `IngestionPipeline`.
3. `BUILD-01` — solution и тестовые проекты должны собираться и запускаться на .NET 8.

## Подготовка

Сначала изучи структуру репозитория:

- `playwright.config.ts`;
- `package.json` и доступные npm scripts;
- `tests/api` и существующие process/build/integration suites;
- `src/testing/repositories/AuthenticatedChatRepository.ts`;
- существующие fixtures корпоративной авторизации;
- `DBTool`, `Neo4jTool` и имеющиеся polling/process helpers.

Следуй существующим соглашениям проекта. Не дублируй auth, API, DB и process helpers.

## Общие требования

- API base URL бери из `API_BASE_URL` или общего Playwright config. Не хардкодь localhost и порты.
- В Corporate mode используй существующую корпоративную авторизацию и test user с `chat:read` и `chat:write`.
- Не добавляй секреты, токены и пароли в код.
- Не обходи авторизацию дополнительным незащищённым request context.
- Используй polling по наблюдаемому состоянию вместо фиксированных `sleep`.
- Добавь понятные tags: `@pdf`, `@attachments`, `@api`, `@neo4j`, `@ops`, `@shutdown`, `@build`, `@slow`.
- Если инфраструктурная предпосылка отсутствует, делай контролируемый skip с точной причиной, а не тест, который формально проходит без проверки поведения.

## PDF-01

Добавь API/E2E-тест для реального regression PDF, содержащего:

- читаемый текст с уникальным стабильным маркером;
- изображение с color space, который воспроизводит исходную ошибку iText;
- небольшой размер и разрешение на хранение fixture в репозитории.

Не заменяй regression fixture обычным PDF: такой файл не проверяет исправление.

### API-контракт приложения

1. Загрузить `multipart/form-data`:

   ```http
   POST /chat/attachments
   ```

   Имя multipart-поля: `file`.
   Content-Type файла: `application/pdf`.

2. Проверить HTTP 200 и поля ответа:

   - `attachmentId`;
   - `fileName`;
   - `mimeType`;
   - `sizeBytes`;
   - `fileHash`;
   - `wasDeduped`.

3. Отправить запрос:

   ```http
   POST /chat
   ```

   ```json
   {
     "query": "Summarize the text content of the attached PDF. If some images cannot be read, still answer from the readable text.",
     "attachmentIds": [123],
     "includeAnswerLog": true
   }
   ```

4. Проверить:

   - запрос завершился успешно;
   - ответ не пустой;
   - ответ содержит смысл или уникальный текстовый маркер из читаемой части PDF;
   - отсутствует fatal parse error.

Одного успешного ответа LLM недостаточно: PDF может быть передан модели напрямую, минуя серверный parser. После chat-запроса проверь результат фонового ingestion через существующий Neo4j helper. Poll до появления `DataItem`/`Chunk`:

- `d.source = "chat"`;
- `d.externalId = fileHash`;
- chunk text содержит уникальный маркер из PDF.

Именно эта проверка доказывает, что unsupported image был пропущен, а читаемый текст документа сохранился.

Учитывай deduplication: не требуй `wasDeduped=false` без гарантированной очистки. Не удаляй deduplicated attachment, если он мог быть создан другим тестом. Для созданного текущим тестом attachment используй безопасный teardown через:

```http
DELETE /chat/attachments/{id}
```

Применяй тот же corporate auth.

## OPS-01

Это process-level integration test, а не browser test.

Используй существующий механизм запуска AgentHost, Docker/service harness или process helper. Тест должен:

1. Запустить AgentHost с активным connector/ingestion worker.
2. Дождаться признака начала работы.
3. Выполнить именно штатную остановку: `SIGINT`, service stop или `docker stop` с grace period.
4. Собрать структурированные логи stdout/stderr или логи контейнера.
5. Проверить нормальное завершение.
6. Проверить отсутствие ERROR-записей, где:
   - exception — `OperationCanceledException` или `TaskCanceledException`, вызванный shutdown;
   - source/context — `RestDataShard` или `IngestionPipeline`.

Information/Debug/Warning cancellation log допустим.

Не используй force kill: он не проверяет graceful shutdown. Если текущий Windows/process harness не умеет гарантированно послать `Ctrl+C` или service stop, добавь необходимый helper либо skip с описанием недостающей возможности.

Отдельно сохрани различие между shutdown cancellation и настоящим HTTP timeout: timeout внешнего endpoint не должен ошибочно считаться штатной остановкой.

## BUILD-01

Используй `LAUNCH_AI_REPO` или существующую настройку пути к application repository. Не хардкодь локальный абсолютный путь.

Через безопасный process helper без shell interpolation выполни:

```powershell
dotnet build Launch.Ai.sln
dotnet test tests/Unit/Launch.Ai.Tests.Unit.csproj
```

Требования:

- разумный timeout;
- stdout/stderr прикладываются к Playwright report при падении;
- проверяется exit code 0;
- отсутствие application repository или .NET 8 SDK оформляется как явный infrastructure skip/error согласно правилам проекта;
- тест пометь `@build` и не включай в быстрый browser smoke, если существующая CI-структура отделяет build jobs.

Проверь, что тестовые `.csproj` используют `net8.0`. Не устанавливай SDK автоматически.

## Исправление связанных существующих тестов

Найди все specs, repositories и fixtures, использующие:

- `/chat/attachments`;
- `/chat/attachments/{id}`;
- `/chat/attachments/{id}/metadata`;
- `/chat`;
- `/chat/stream`.

Исправь их при необходимости:

- используй `API_BASE_URL`;
- передавай corporate bearer auth существующим способом;
- учитывай политики `chat:read`/`chat:write`;
- используй multipart field `file`;
- приведи DTO к актуальным camelCase-полям;
- не делай нестабильное предположение `wasDeduped=false`;
- исправь teardown, чтобы тесты не удаляли чужие deduplicated attachments;
- сохрани Local/Corporate различия: старые ожидания анонимного 200 не должны применяться в Corporate mode;
- не ослабляй проверки до `status < 500`.

Также найди process/integration tests `RestDataShard` и `IngestionPipeline`. Убедись, что они различают:

- ожидаемую cancellation при shutdown;
- реальный timeout или provider failure, который должен остаться ошибкой.

## Проверка результата

После изменений выполни:

- npm typecheck/lint, если scripts существуют;
- новые тесты отдельно по tags или конкретным файлам;
- затронутые существующие attachment/chat tests;
- build/process suites, если окружение предоставляет application repo и AgentHost.

В финальном отчёте перечисли:

- созданные и изменённые файлы;
- реализованные кейсы;
- исправленные связанные тесты;
- выполненные команды и результаты;
- skips и конкретные отсутствующие prerequisites;
- остаточные риски, особенно наличие настоящего regression PDF и возможность graceful shutdown.

> Критичный момент для `PDF-01`: проверка только ответа чата недостаточна. Реальное исправление находится в серверном PDF parser, поэтому нужен результат ingestion в Neo4j.
