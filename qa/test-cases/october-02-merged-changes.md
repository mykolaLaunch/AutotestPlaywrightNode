# October 02 — анализ и дизайн API-покрытия

Источник требований: `documentation/october/02/api-playwright-handoff-2026-10-02.md`.
Упомянутые в нём HTML/JSON/Qase-файлы в этой папке отсутствуют. Инвентарь
`october-02-merged-changes.json` сохраняет 20 ID, предусловия, шаги, английские
промпты и исходные read-only Cypher из handoff. Это перенос исходных сценариев,
а не самостоятельное утверждение новых требований.
Единая priority P1 в перенесённом JSON — предварительная QA-оценка, не приоритет
из handoff. Automation candidate для hybrid O02-04 условный: нужен реальный capture.

## Архитектура и границы

- Один спек; каждый тест создаёт свою авторизацию, oracle и собственные сессии.
- Общий API-клиент: существующий AuthTokenProvider, Corporate preflight, SSE,
  bigint-safe JSON, ожидание persisted Complete и answer-log, cleanup в finally.
- Read-only oracle наследует Neo4jTool; права берутся из подтверждённого профиля
  и сверяются с identity `/auth/me`. Числа берутся из БД, не из changelog.
- Разные конфигурации используют отдельные заранее запущенные серверы.
- Проверки текста детерминированные, без LLM-судьи; диагностические ветки
  требуют наблюдаемого маршрута/параметров, иначе Blocked.
- O02-04: только настоящий Desktop capture; без него Blocked.
- O02-01–03 остаются вне API-спека, согласно handoff.

## Группы сценариев

| ID | Проверка | Особые данные / риски |
| --- | --- | --- |
| O02-04 | категории и origin multipart | 6 настоящих Desktop reports, отдельный receiver |
| O02-05 | flag-off listing и честная полнота | >25 квартир; известную ошибку формулировки не скрывать |
| O02-06 | полный count и отсутствие дублей | >100 квартир и multi-chunk документ |
| O02-07 | OR Bedrooms и AND Deck | 2/3 и 7; ненулевой результат |
| O02-08 | пять примеров и полный count | >5; проверка каждой distinct citation по БД |
| O02-09 | exact numeric + text fallback | нет точного Seward, есть Seward, Alaska |
| O02-10 | aliases и breakdown | FA и Fitness Activity; <=100 raw buckets |
| O02-11 | first-field distribution | все buckets и отдельный missing tail |
| O02-12 | ambiguous Status и уточнение | >=2 полных Status labels, нет standalone Status |
| O02-13 | absent label и ошибочное поле | Nation Indonesia; Port Indonesia отсутствует |
| O02-14 | настоящий zero | Bedrooms есть, exact/token 99 нет |
| O02-15 | undeclared events | отдельный сервер без events в declaration |
| O02-16 | metadata September | 0 < September < all; tool dates |
| O02-17 | authorEmail при flag-off | целевой и другой автор; каждую citation проверить |
| O02-18 | Corporate scope isolation | две подтверждённые identity; разные totals |
| O02-19 | >100 значений | top 100, other values, no value отдельно |
| O02-20 | ordinary follow-up COUNT | carry-forward с источниками; route proof |
| O02-21 | redirected follow-up COUNT | другая коллекция; redirect proof |
| O02-22 | новая тема сбрасывает dates | 4 последовательных хода; Responses proof |
| O02-23 | same period сохраняет dates | 2 последовательных хода; Responses proof |

Проверка сборки и discovery не является runtime-проверкой продукта. Отсутствие
фикстур/диагностик фиксируется отдельно от assertion/transport/provider failure.
