# Console Commands

## Install
```bash
npm install
```

## Tests
```bash
npm test
```

```bash
npm run test:instances
```

```bash
npx playwright test --grep "@regression"
```

```bash
npx playwright test --grep "@slack"
```

```bash
npx playwright test --grep "@google-drive"
```

```bash
npx playwright test --grep "@google-calendar"
```

```bash
npx playwright test --grep "@gmail"
```

```bash
npx playwright test --grep "@local-files"
```

```bash
npx playwright test --grep "@dynamic"
```

```bash
npx playwright test --grep "@order-test"
```

```bash
npx playwright test --grep "@new-object-load"
```

```bash
npx playwright test --grep "@check-duplicates"
```


## Typecheck
```bash
npm run typecheck
```

## Chat Logs
```bash
npm run evaluate:chat
```

```bash
npm run report:chat
```

## System Cleanup (Postgres + Neo4j)
```bash
npm run cleanup:system
```

Required env vars:
- Postgres: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- Neo4j: `NEO4J_LOGIN`, `NEO4J_PASSWORD`, `NEO4J_DATABASE`
- Optional: `NEO4J_URI` (default `bolt://localhost:7687`)

allure generate allure-results -o allure-report --clean
allure open allure-report

