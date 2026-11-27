# QA Quick Guide — LocalApi Auth (Corporate Mode)

## 1. Check the API mode first

```bash
curl -k -s https://localhost:5199/auth/mode | jq
```

- `{"mode":"Local"}` → **no token needed**, skip to step 3 and drop the `Authorization` header.
- `{"mode":"Corporate"}` → continue with step 2.

## 2. Get a token (password grant)

Replace `USERNAME` and `PASSWORD` with your test creds (dev seed: `andrii@example.com` / `devpass123`):

```bash
LAUNCHAI_TOKEN=$(curl -s -X POST \
  "http://localhost:8080/realms/launchai/protocol/openid-connect/token" \
  -d "grant_type=password" \
  -d "client_id=launchai-client" \
  -d "username=USERNAME" \
  -d "password=PASSWORD" \
  -d "scope=openid" \
  | jq -r .access_token)

echo "$LAUNCHAI_TOKEN" > /tmp/launchai-token.jwt
echo "Token length: ${#LAUNCHAI_TOKEN}"
```

If `Token length: 4` (i.e. `null`), the fetch failed. Re-run without `jq` to see the error:

```bash
curl -s -X POST "http://localhost:8080/realms/launchai/protocol/openid-connect/token" \
  -d "grant_type=password" -d "client_id=launchai-client" \
  -d "username=USERNAME" -d "password=PASSWORD" -d "scope=openid"
```

Token lives ~5 minutes. When it expires, just re-run the command above.

### Alternative: API key

If you were issued an API key (`la_live_<keyId>_<secret>`), skip step 2 entirely and use the key directly in step 3.

## 3. Call the API

**With Bearer token:**
```bash
curl -k -s -H "Authorization: Bearer $(cat /tmp/launchai-token.jwt)" \
  https://localhost:5199/chat/sessions | jq
```

**With API key:**
```bash
curl -k -s -H "X-Api-Key: la_live_KEYID_SECRET" \
  https://localhost:5199/chat/sessions | jq
```

**Notes:**
- `-k` is required — LocalApi uses a self-signed cert in dev.
- LocalApi port: usually `5199`, sometimes `5247` — check the running terminal.

## 4. Common errors

| Response | Meaning | Fix |
|---|---|---|
| `401`, no body | Missing/invalid header | Add `Authorization` or `X-Api-Key` |
| `401 invalid_token` | Expired JWT | Re-run step 2 |
| `403 Forbidden` | Token valid, user lacks permission | Check user's roles |
| `invalid_grant` (Keycloak) | Wrong password | Verify credentials |
| `unauthorized_client` (Keycloak) | Direct Access Grants disabled | Enable in Keycloak admin → Clients → launchai-client |
| `connection refused` | Service not running | Start Keycloak (`:8080`) or LocalApi (`:5199`) |

## Defaults cheat sheet

| Service | URL |
|---|---|
| Keycloak | `http://localhost:8080` (realm: `launchai`, client: `launchai-client`) |
| LocalApi | `https://localhost:5199` |
| Token endpoint | `http://localhost:8080/realms/launchai/protocol/openid-connect/token` |
| Token TTL | ~5 min |
