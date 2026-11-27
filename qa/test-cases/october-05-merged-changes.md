# October 05 — анализ и дизайн автоматизации

Источник: `documentation/october/05/api-playwright-handoff-2026-10-05.md`.
BASE exclusive `05645e99e72b1a1a05a899d514893eeae873406f`, HEAD inclusive
`e12b6f2d9faa9ba7cff78d018b5990f64b274be0`.
Упомянутые HTML, Qase CSV, cases JSON и source audit в этой папке отсутствуют.
Исходные 52 API case IDs, 14 companion IDs, предусловия, ожидаемые результаты,
промпты и все fenced data blocks перенесены без изменения в соседний JSON.

## План реализации

1. Один spec с независимой регистрацией каждого из 52 API cases. Запуск по ID
   не использует предыдущие кейсы, общую сессию или прошлое состояние shell.
2. Существующая Corporate авторизация; bigint-aware JSON/SSE и read-only
   DBTool/Neo4jTool. Использовать существующие count assertions и paging patterns.
3. Небольшие scenario-модули по группам: counts, HTTP/paging/security,
   chat/language/actions, controlled faults. Spec только регистрирует inventory.
4. Отдельные заранее настроенные configuration arms. В controlled tests
   использовать только операторскую изолированную fixture implementation,
   собирать реальные наблюдения и восстанавливать её в finally. Новых fault HTTP
   endpoints не вводить.
5. Companion reports сохраняют ID и доказательства реально выполненных .NET/UI
   проверок. Silent gate return, missing evidence и неподготовленные fixtures
   означают Blocked. SQL sampling не заменяет internal methods under test.
6. Проверить parity, TypeScript compilation, discovery и запуск setup gates.
   Продуктовый runtime отдельно от structural/offline checks.

## Группы и особые риски

| IDs | Покрытие | Требуемые условия |
| --- | --- | --- |
| 05–09 | paging, ownership, raw Brotli, Swagger | собственные history fixtures; off/on servers |
| 19–22 | hops, status ordering, deactivation | NEXT/embedding; timestamps; dedicated SSO user + restore |
| 25–43 | exact counts, fields, buckets, follow-up | shared DataItem, effective grants, стабильный snapshot |
| 53–57 | source aliases, apartments, languages, web estimates | control records; model arms; действительный provider trace |
| 59–81 | connector, queue, worker, DB resilience | изолированный fault driver и timestamped observations |
| 82 | RLS API connection reuse | A/B baselines, small pool; live rollback companion |
| 84–88 | passenger search и drafts | live WorldCentral oracle; никаких submit/confirm calls |
| 96 | shipped categorizer config | компонент действительно запускался, без overrides |
| 98 | streamed provider errors | fake Anthropic arms; expected Error отдельно от Complete; Desktop wording |
| 100 | draft из старой страницы | prepared owned draft; server update + main/Sidecar evidence |

14 companion cases остаются отдельными от API assertions. Без UI evidence
API-часть O05-98/100 не подтверждает Desktop regression. O05-99 невозможно
подменить handmade windowContext. Не создавать production fixture records,
не отправлять feedback/webhooks и не запускать destructive .NET gates на shared DB.
