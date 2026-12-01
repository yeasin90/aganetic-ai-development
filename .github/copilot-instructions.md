# car-management

Vehicle management system. Backend serves dummy in-memory data; React frontend consumes it. No auth, no database.

## Stack
- Backend: .NET 10 Web API, controller-based (NOT minimal APIs), in `/backend`. In-memory dummy data behind an `ICarService` interface.
- Frontend: React (Vite) in `/frontend`, simple UI.
- AI assistant: `POST /api/assistant/chat` uses `Microsoft.Extensions.AI` (`IChatClient`) with tool calling over `ICarService`. See the Assistant section of the contract.
- No unit tests or committed E2E tests for now, except the assistant evaluation cases in `docs/assistant-eval.md`.
- Never commit API keys; use user-secrets or environment variables.

## Rules
- `docs/api-contract.md` is the source of truth. Change it first, then code.
- Each agent edits only its own folder (backend-developer: `/backend`, frontend-developer: `/frontend`).
- Backend must pass `dotnet build` before work is declared done; frontend must pass `npm run build`.
- Enable CORS for the frontend dev origin. Keep the API base URL configurable in the frontend.

## Workflow
backend-developer -> frontend-developer -> qa-reviewer
