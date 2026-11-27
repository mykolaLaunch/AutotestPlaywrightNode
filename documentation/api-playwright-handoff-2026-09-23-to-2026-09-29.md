# Инструкция для создания API-тестов Playwright

## Область

В тест-плане за 23–29.09.2026 прямой API-запрос требуется для **S29-17** (изменение `7ee7be69`). Остальные кейсы выполняются через DesktopApp, чат или управляемый стенд; R1 — диагностический запрос в Neo4j, а не HTTP API продукта. Этот файл можно передать агенту как инструкцию для реализации API-теста.

## Контракт из исходников

- `POST /chat/stream`, `Content-Type: application/json`, ответ `text/event-stream`, авторизация с политикой `ChatWrite`.
- Тело нового диалога: `{"query":"..."}`. Поля `sessionId`, `retryLatest`, `model`, `attachmentIds`, `includeAnswerLog`, `isAutomation` необязательны; для этого теста их не задавать.
- Первый SSE кадр содержит `event: session` и JSON с `sessionId`, `assistantMessageId`, `answerRevision`.
- Ошибка директивы приходит как `event: error` с JSON `message`; HTTP-код может оставаться 200, поэтому проверять события, а не только статус.
- Поток заканчивается маркером `[DONE]`. Успешный ответ собирается из `event: message`/следующих `data:` кадров; не считайте одно получение HTTP 200 доказательством ответа.
- Источники берутся из реально подключённых коннекторов пользователя. `local-files` — desktop Local files, `file-system` — Server files. Псевдоним `server-files` указывает только на `file-system`.

Источники: `src/Api/LocalApi/Controllers/ChatController.cs`, `src/Api/LocalApi/Contracts/ChatRequest.cs`, `src/Services/Retrieval/QueryDirectiveParser.cs`, `src/Api/LocalApi/Streaming/SseWriter.cs`.

## S29-17 — входные данные и проверки

**Fixture:** отдельный тестовый пользователь с действующей авторизацией и правом `ChatWrite`; ровно один подключённый файловый источник `local-files`; `file-system` не подключён. Дождаться индексации файла `QA29-LOCAL.txt` с единственной контрольной фразой `violet harbor 291`. Приложение должно отвечать на вопрос о файле в UI перед API-прогоном. Если fixture или авторизация отсутствует, пометить **Blocked**; не подменять отсутствующий источник mock-ответом LLM.

### Запрос A — существующий источник

```http
POST /chat/stream
Content-Type: application/json
Accept: text/event-stream

{"query":"@include:local-files What phrase is in QA29-LOCAL.txt?"}
```

Ожидания: HTTP 200; `content-type` содержит `text/event-stream`; есть `session` и `[DONE]`; нет SSE `error` с `Unknown source`; собранный текст ответа содержит `violet harbor 291`. Если система выдаёт citations, они должны указывать на `QA29-LOCAL.txt`; отсутствие citations само по себе не заменяет проверку ответа.

### Запрос B — отключённый Server files

```http
POST /chat/stream
Content-Type: application/json
Accept: text/event-stream

{"query":"@include:server-files What phrase is in QA29-LOCAL.txt?"}
```

Ожидания: HTTP 200 и завершённый SSE поток; после `session` приходит `event: error`, поле `message` содержит `No connected source named 'file-system'`; нет ответа, подставленного из `local-files`. Проверяйте `file-system`, так как parser преобразует `server-files` в canonical ID до сообщения об ошибке.

## Промпт для реализации

> Создай Playwright API spec для кейса S29-17 из этого документа. Используй существующие в репозитории фикстуры `baseURL` и авторизации; не записывай токены в код или лог. Перед тестом проверь, что fixture содержит только подключённый `local-files` с файлом `QA29-LOCAL.txt` и фразой `violet harbor 291`, а `file-system` отключён. Сделай два отдельных `request.post('/chat/stream', { data: { query }, headers: { Accept: 'text/event-stream' } })`. Разбери SSE на события по пустой строке, учитывая несколько `data:` строк, `event: session`, `event: error` и `[DONE]`. Для запроса A проверь HTTP 200, тип ответа, отсутствие ошибки и точную контрольную фразу в собранном сообщении. Для запроса B проверь HTTP 200, событие `error` и `No connected source named 'file-system'`, а также отсутствие ответа из `local-files`. Сохраняй в отчёт только ID сессии, статус, тип события и короткую ошибку; не логируй авторизацию и содержание чужих файлов. При отсутствии реального fixture пометь тест skipped/blocked с понятной причиной, не объявляй его passed.

## Что проверять отдельно от этого API-кейса

`RetrievalExecutor.CountAsync`/`AggregateAsync` из `88bad44b` не вызываются текущим UI/API. Для них уже добавлены unit-тесты на обогащение access scopes. Переключение categorizer (`6c0b8dfe`) проверяется настройкой/метриками, а не утверждением о конкретном тексте ответа. Исправление `80268853` меняет тесты Analytics, без продуктового API-поведения.
