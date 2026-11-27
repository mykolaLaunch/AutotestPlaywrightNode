# October 02 — отчёт по реализации API-спека

Дата: 2026-10-02. Workspace: `E:\Launch\playwright_node`.

## Объём

- Реализован один независимо запускаемый Playwright spec:
  `tests/MatangaChanges/October/october-02-merged-changes.spec.ts`.
- Все 20 ID `O02-04…O02-23` сохранены. O02-01…03 исключены исходным handoff
  как Desktop UI checks. O02-04 условно проверяет настоящий user-assisted capture.
- Сохранены 30 exact English prompts и 36 исходных read-only Cypher blocks
  в `qa/test-cases/october-02-merged-changes.json`; parity сверена с handoff.
- Приоритет P1 в inventory — предварительная QA-оценка, не новая requirement.
- HTML/JSON/Qase, упомянутые в handoff, не найдены в предоставленной папке.

## Реализация

- Existing `AuthTokenProvider` + `AuthRepository`, Corporate preflight и сверка
  user identity с подтверждёнными effective grants. Optional bearer-env fallback.
- Два support-модуля: API/SSE/setup/evidence/cleanup и Neo4j/count/branch assertions.
- Bigint-safe response parsing и numeric int64 sessionId без round-trip через Number.
- `POST /chat/stream`, error-event detection, завершённый DONE frame,
  polling persisted Complete + answer-log перед следующим prompt.
- Counts/buckets сопоставляются с access-scoped Neo4j oracle; источники listing
  сверяются с доступными graph records. Count-only не требует citations.
- Изолированные configuration arms; server configuration не изменяется спеком.
- Sanitized attachments, отдельные Blocked reasons, cleanup только owned test sessions.
  Ошибка cleanup не скрывает первоначальную assertion/transport failure.
- Инструкция: `documentation/october/02/october-02-setup.md`.
  Шаблон: `documentation/october/02/october-02-profile.example.json`.

## Выполненная проверка

| Проверка | Результат | Что подтверждено |
| --- | --- | --- |
| Изолированная strict TypeScript compilation | PASS | spec и зависимости компилируются |
| Playwright `--list` | 20 tests / 1 spec | discovery всех ID |
| Parity исходного handoff | PASS | 30 prompts + 36 Cypher без изменений |
| Offline helper checks | PASS | fragmented CRLF/LF SSE, unnamed events, multiline/error/DONE, int64, contextual totals, table/inline buckets, negative assertions |
| Setup-gate execution с заведомо отсутствующим локальным профилем | 0 passed / 0 failed / 20 skipped | ни один сценарий не обращается к приложению без setup; все 20 имеют Blocked evidence |

Машинный отчёт gate run: `test-results/october-02-setup-gate.json` (Git ignored).
Проверены его статусы, skip reasons и 20 JSON attachments со статусом `blocked`.
Продуктовый runtime против Матанги **не выполнялся**. Ни compiler/discovery,
ни зелёный exit code setup-gate не подтверждают исправления приложения.

## Условия полного runtime-покрытия

Нужно заполнить подтверждённый профиль, подготовить реальные fixture populations,
Corporate grants A/B, доступ к той же Neo4j и необходимые configuration arms.
O02-04 требует Desktop/receiver capture; O02-05 — каталог и tool output;
O02-22/23 — реальное Responses/provider evidence. O02-16 и shortened O02-19
могут требовать full tool diagnostics. Exporter этих captures в репозитории
не реализован; формат входного доказательства и ограничения описаны в setup.

Детерминированное извлечение count/buckets покрывает распространённые английские
формулировки, таблицы и actual inline COUNT output. Неподдерживаемый формат
ответа потребует анализа attachment и узкого расширения parser; случайное
совпадение цифры из даты/deck/citation не засчитывается.

Несвязанные рабочие и staged изменения не редактировались. Все новые файлы
этой задачи добавляются в Git index, без commit и без секретов/runtime artifacts.
