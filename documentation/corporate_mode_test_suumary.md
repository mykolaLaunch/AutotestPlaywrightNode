• Заключение
Да, corporate mode можно автоматизировать в текущем Playwright-проекте, но не “как есть”. Сейчас проект автотестов технически подходит для API/RBAC-покрытия, однако ему не хватает слоя авторизации: получения JWT/API key,
хранения токенов по ролям и централизованной подстановки Authorization / X-Api-Key в LocalApi-запросы.

Что изучено

- RBAC матрица: rbac_api_role_matrix.md:13
- Инструкция авторизации: authorization_instruction.md:3
- Быстрый QA auth guide: auth-quickstart.md:3
- Текущая Playwright API-архитектура: src/api/repositories/BaseApiRepository.ts:19
- Реализация corporate auth в приложении: E:/LaunchAi/Project_AI/src/Platform/Auth/AuthServiceExtensions.cs:57
- Corporate config приложения: E:/LaunchAi/Project_AI/src/Api/LocalApi/appsettings.Corporate.json:3
- Локальная инструкция запуска corporate: E:/LaunchAi/Project_AI/docs/handoff/mykola-corporate-setup.md:28

Что можно автоматизировать

- GET /auth/mode, GET /auth/config, GET /auth/me.
- Проверку 401 без токена и 403 при недостаточной роли.
- RBAC матрицу по ролям admin, manager, user, viewer для ключевых endpoint-групп.
- Smoke-набор: chat read/write, connector read/write/admin, users/groups/admin endpoints, audit/api-key/scim-token admin-only.
- Двухпользовательские сценарии доступа к connector instance и access rules, если окружение поддерживает две тестовые учетные записи.
- Regression checks для Local mode, чтобы corporate изменения не ломали старое поведение.

Что сейчас мешает

- В тестовом проекте нет общего AuthRepository / TokenProvider для LocalApi.
- BaseApiRepository формирует только content headers, но не умеет централизованно добавлять Bearer/API-key.
- .env не содержит API_BASE_URL и auth-переменных для Keycloak/test users.
- Часть тестов использует https://localhost:5199, часть https://localhost:5198; это надо нормализовать.
- Текущий тест auth boundary допускает 200/401/403, поэтому он не доказывает enforcement corporate mode.
- Есть конфликт в документации: authorization_instruction.md использует launchai-desktop, а текущий corporate config и auth-quickstart.md используют launchai-client. Для автотестов надо выбрать фактический client id окружения,
  скорее всего launchai-client.

Минимальные доработки тестового проекта

1. Добавить src/api/repositories/AuthRepository.ts: /auth/mode, /auth/config, Keycloak password grant, /auth/me.
2. Добавить src/testing/auth/AuthTokenProvider.ts: кэш токенов по ролям, refresh при 401 invalid_token.
3. Расширить BaseApiRepository: опциональный authHeaders или ApiClientContext.
4. Добавить .env-контракт без секретов в репозиторий, например AUTH_KEYCLOAK_TOKEN_URL, AUTH_CLIENT_ID, AUTH_ADMIN_USER, AUTH_ADMIN_PASSWORD, AUTH_USER_USER, AUTH_USER_PASSWORD.
5. Создать draft test cases в qa/test-cases/corporate-rbac.md перед кодом, по правилам репозитория.
6. После утверждения реализовать небольшой smoke suite, не всю RBAC-матрицу сразу.

Рекомендуемый первый automation scope

- @corporate @auth: mode/config/me, no-token 401, invalid token 401.
- @corporate @rbac-smoke: один read endpoint и один write endpoint на каждую ключевую роль.
- @corporate @admin-only: /admin/users, /admin/api-keys, /admin/scim-tokens.
- @corporate @connector-access: 2-user restricted access scenario из project docs.
- @local-regression: проверить, что Local mode по-прежнему работает без JWT.

Риски

- Для manager и viewer нужны реальные роли в Keycloak и корректный RoleMapping; в текущем appsettings.Corporate.json видны только admin и user.
- API-key путь автоматизируем, но только если Auth:ApiKey:Enabled=true и задан pepper env var; по умолчанию это не включено.
- SCIM не покрывается RBAC напрямую, его надо тестировать отдельно через SCIM bearer token.
- Пер-instance access rules имеют известные ограничения в документации; перед баг-репортами надо сверять intent с product.

Итог: автоматизация целесообразна и хорошо ложится на текущий Playwright API-подход, но сначала нужен небольшой auth foundation. Без него тесты будут нестабильными и начнут смешивать “нет токена”, “не та роль”, “не тот client
id” и реальные дефекты RBAC.