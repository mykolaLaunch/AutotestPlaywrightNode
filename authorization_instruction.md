# Инструкция по авторизации и использованию токена (LocalApi)

## 1. Как устроена авторизация
В API используется схема `DualMode`:

- `Local` mode:
  - JWT не требуется.
  - Запросы проходят через `LocalAnonymous` handler.

- `Corporate` mode:
  - Для защищенных endpoint требуется аутентификация.
  - Если в запросе есть заголовок API key (`X-Api-Key` по умолчанию), используется схема `ApiKey`.
  - Иначе используется `JwtBearer` (OIDC/JWT).

Практически это означает: в `Corporate` режиме для обычной работы клиента нужен `Authorization: Bearer <jwt>`.

---

## 2. Нужна ли предварительная авторизация через Keycloak?
Да, в `Corporate` режиме JWT выдается провайдером идентификации (например, Keycloak).

То есть:
1. Пользователь проходит логин в Keycloak (или другом OIDC IdP).
2. Клиент получает `access_token` (JWT).
3. Этот токен передается в LocalApi как Bearer токен.

Без этапа логина в IdP JWT не получить.

---

## 3. Последовательность запросов для получения токена

### Шаг 1. Определить режим авторизации
```bash
curl -s http://localhost:5199/auth/mode
```
Ожидаемо:
```json
{ "mode": "Local" }
```
или
```json
{ "mode": "Corporate" }
```

Если `Local`, JWT не нужен.
Если `Corporate`, идем дальше.

### Шаг 2. Получить OIDC-конфиг от backend
```bash
curl -s http://localhost:5199/auth/config
```
Пример ответа:
```json
{
  "authority": "http://localhost:8080/realms/launchai",
  "clientId": "launchai-desktop"
}
```

### Шаг 3 (рекомендуемый). Пройти OIDC Authorization Code + PKCE flow
Далее используется `authority` и `clientId` из шага 2.
Общий поток:
1. Открыть authorize endpoint Keycloak.
2. Пользователь логинится.
3. Получить `code` на `redirect_uri`.
4. Обменять `code` + `code_verifier` на `access_token`.

Пример token endpoint (обмен `code` на токен):
```bash
curl -s -X POST "http://localhost:8080/realms/launchai/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "client_id=launchai-desktop" \
  -d "code=<AUTH_CODE>" \
  -d "redirect_uri=http://localhost:3000/callback" \
  -d "code_verifier=<CODE_VERIFIER>"
```

Из ответа взять `access_token`.

### Шаг 3 (dev shortcut). Получить токен напрямую по username/password
Только для dev/локальной отладки (если в Keycloak это разрешено):
```bash
curl -s -X POST "http://localhost:8080/realms/launchai/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=password" \
  -d "client_id=launchai-desktop" \
  -d "username=<USER_EMAIL_OR_LOGIN>" \
  -d "password=<PASSWORD>"
```

Из JSON-ответа использовать поле `access_token`.

---

## 4. Использование полученного токена

Сохранить токен в переменную:
```bash
TOKEN="<JWT_ACCESS_TOKEN>"
```

### Пример 1. Проверить текущего пользователя
```bash
curl -s http://localhost:5199/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

Пример ответа:
```json
{
  "id": "...",
  "principalId": "...",
  "email": "user@company.com",
  "displayName": "User Name",
  "roles": ["user"],
  "groups": ["team-a"]
}
```

### Пример 2. Получить список чатов
```bash
curl -s http://localhost:5199/chat/sessions \
  -H "Authorization: Bearer $TOKEN"
```

### Пример 3. Получить список prompts
```bash
curl -s http://localhost:5199/prompts \
  -H "Authorization: Bearer $TOKEN"
```

### Пример 4. Админский endpoint (только при нужной роли)
```bash
curl -s http://localhost:5199/admin/users \
  -H "Authorization: Bearer $TOKEN"
```

Если у токена недостаточно прав, будет `403 Forbidden`.
Если токен отсутствует/невалиден, обычно `401 Unauthorized`.

---

## 5. Логаут и отзыв токенов

### Логаут текущего токена
```bash
curl -i -X POST http://localhost:5199/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

Текущий JWT попадет в denylist и перестанет работать.

### Отозвать все токены пользователя (admin)
```bash
curl -i -X POST http://localhost:5199/auth/revoke-all/<USER_ID> \
  -H "Authorization: Bearer $TOKEN"
```

Требуется роль/permission уровня `UserWrite` (обычно admin).

---

## 6. Мини-чеклист интеграции клиента
1. На старте вызвать `GET /auth/mode`.
2. Если `Corporate`:
   - вызвать `GET /auth/config`,
   - получить JWT через Keycloak,
   - добавлять `Authorization: Bearer <jwt>` ко всем API-запросам,
   - после логина вызвать `GET /auth/me` и использовать `id/roles/groups`.
3. Если `Local`: работать без Bearer токена.
