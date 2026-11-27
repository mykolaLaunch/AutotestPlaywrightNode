### SEP-17 · Голос за ответ сохраняется по версии ответа

**Источник:** `200195b1`. **Условия:** Локальный API доступен, есть свой assistant message ID и answer_revision из ответа/истории; токен с ChatWrite.

| Шаг | Действие | Ожидаемый результат |
| --- | --- | --- |
| 1 | Отправьте POST /chat/messages/12345/feedback с JSON {"verdict":"down","answerRevision":0,"comment":"QA2309"}, заменив ID и ревизию на реальные. | Ответ accepted=true, superseded=false. |
| 2 | Выполните SQL с фактическим ID: SELECT owner_id, message_id, verdict, answer_revision, dirty FROM chat.message_feedback WHERE message_id = 12345; | Одна строка с verdict=down, правильной ревизией и dirty=true до прохода детектора. |

### SEP-18 · Устаревший голос не перезаписывает новый

**Источник:** `200195b1,daa7a1e3`. **Условия:** Есть сообщение с доступной функцией Regenerate и API-доступом владельца.

| Шаг | Действие | Ожидаемый результат |
| --- | --- | --- |
| 1 | Сохраните ревизию ответа, сделайте Regenerate, затем отправьте голос up с новой ревизией через POST /chat/messages/12345/feedback. | Новый голос принят. |
| 2 | Отправьте down с прежней ревизией; проверьте SQL: SELECT owner_id, message_id, verdict, answer_revision, dirty FROM chat.message_feedback WHERE message_id = 12345; | API возвращает accepted=false, superseded=true; в БД остаётся up для новой ревизии. |