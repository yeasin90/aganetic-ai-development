# API Contract

Car: `{ "id": 1, "make": "Toyota", "model": "Corolla", "year": 2020, "price": 15000, "status": "Available" }`
`status` is `"Available"` or `"Sold"`.

| Method | Route | Success | Errors |
|---|---|---|---|
| GET | `/api/cars` | 200, Car[] (all) | |
| GET | `/api/cars/available` | 200, Car[] with status Available | |
| GET | `/api/cars/sold` | 200, Car[] with status Sold | |
| GET | `/api/cars/starts-with/{letter}` | 200, Car[] whose make starts with letter, case-insensitively | 400 if letter is missing or is not a single Unicode letter |
| PUT | `/api/cars/{id}/sold` | 200, updated Car | 404 if id unknown |
| PUT | `/api/cars/{id}/available` | 200, updated Car | 404 if id unknown |

- Marking is idempotent: marking an already-sold car as sold returns 200.
- Letter matching uses ordinal, case-insensitive comparison. A valid letter is a single Unicode letter.
- Dummy data: ~10 cars, mix of statuses, held in memory (resets on restart).

## Assistant (LLM with tool calling)

| Method | Route | Success | Errors |
|---|---|---|---|
| POST | `/api/assistant/chat` | 200, `{ "reply": string, "toolCalls": [{ "name": string, "args": object, "result": string }], "dataChanged": boolean }` | 400 if `messages` is empty, last message is not from `user`, or any message exceeds 1000 chars; 503 if the LLM is unavailable |

Request: `{ "messages": [{ "role": "user" | "assistant", "content": "Mark the red Toyota as sold" }] }`
The server is stateless; the client sends the full chat history on every call.

Tools exposed to the LLM (each wraps `ICarService`, no duplicated logic):
- `list_cars(status?: "Available" | "Sold")`
- `mark_sold(id)`
- `mark_available(id)`

Guardrails:
- Only these three tools may be called. Maximum 5 tool-call iterations per request.
- Ambiguous requests (e.g. "the Toyota" matches 2 cars) must produce a clarifying question and change nothing.
- `mark_sold` / `mark_available` run only when the user's latest message clearly asks for that change.
- `dataChanged` is true if any mark tool succeeded, so the UI knows to refresh.
- Every request logs: tool names, args, latency, and token usage if available. Never log the API key.
- LLM settings come from configuration (`LLM:Endpoint`, `LLM:Model`, `LLM:ApiKey` via user-secrets or env vars). Never commit keys.
