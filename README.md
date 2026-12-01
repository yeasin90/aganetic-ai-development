# car-management

A small **Vehicle Management System** built as a learning project for **agentic AI development** with GitHub Copilot in VS Code.

- **Backend:** .NET 10 Web API (controller-based, not minimal), in-memory dummy data, no database, no auth.
- **Frontend:** React (Vite), simple UI.
- **Agents:** custom Copilot agents (backend, frontend, QA, and a coordinator) defined as Markdown files.

The app is intentionally small. The real subject of this repo is **how the Markdown files steer AI agents** (the "AI harness").

**Contents:** 1 Agentic AI development · 2 How this repo teaches it · 3 Project scope · 4 Scope to agentic setup · 5 Features · 6 Folder structure · 7 Run it · 8 AI harness · 9 The Markdown files · 10 Workflow · 11 Manual vs `feature-lead` · 12 Why separate agents · 13 Token optimization · 14 Readiness · 15 Playwright QA · 16 Skills · 17 Roadmap · 18 Safety · 19 Key learnings

---

## 1. What is agentic AI development?

Normally you ask an AI for a snippet and paste it yourself. In **agentic AI development**, the AI works as an *agent*: it reads your project, plans, edits files, runs commands (build, test, browser), looks at the results, and repeats until the task is done. You supervise and approve instead of typing every line.

Key ideas:
- **Agent** = an LLM + tools + a loop (think, act, observe, repeat).
- **Roles:** different agents specialize (build backend, build UI, review), like a small team.
- **Context:** project rules and contracts are written down so every agent works from the same facts.
- **Verification:** builds, tests and a separate reviewer check the work.
- **Human in the loop:** you approve tool calls, review diffs and decide what ships.

The model supplies reasoning; everything around it (tools, rules, roles, checks) is the **harness** (see section 8).

## 2. How this repo teaches it

The app is a deliberately tiny car inventory. The learning is in how it was built:
- Agents are defined as Markdown files (`.github/agents/`) with roles, tool limits and handoffs.
- A written **API contract** keeps backend, frontend and QA in sync.
- A read-only **QA agent** reviews work, including a real browser check through Playwright MCP.
- A **coordinator agent** (`feature-lead`) runs the whole pipeline from one prompt.
- A planned in-app **LLM assistant** shows how to *build* a harness (tool calling, guardrails, evaluation), not just configure one.
- Sections 9 to 19 record the reasoning and gotchas, taken from real questions asked while building it.

## 3. Project scope (the starting point)

Vehicle Management System:
- An API that returns the list of cars.
- An API that marks a car as sold, and one that marks it as available.
- An API that returns available cars, and one that returns sold cars.
- A simple front-end that talks to the backend. No authentication or authorization.
- No database: the backend serves in-memory dummy data.

Tech stack: backend .NET 10 Web API (controller-based, not minimal); front-end React. No unit or E2E tests committed at this stage.
Agents wanted: a backend developer and a QA reviewer (QA reviews front-end changes, possibly with Playwright).

## 4. From scope to an agentic setup

Each part of the scope was mapped to an element of the agentic structure:

| Scope item | Agentic element |
|---|---|
| Five car endpoints | `docs/api-contract.md` (single source of truth, written first) |
| .NET controller-based API, no database | `backend-developer.agent.md` (controllers only, `ICarService` with in-memory data) and project rules in `copilot-instructions.md` |
| Simple React front-end | `frontend-developer.agent.md` (added, because someone has to build the UI) |
| QA reviews front-end changes | `qa-reviewer.agent.md`, read-only, with Playwright MCP (`.vscode/mcp.json`) |
| "No tests for now" | Stated in the instructions so agents don't add them; verification is by builds and QA instead |
| Repeating the pipeline | `build-feature.prompt.md` (plan) and `feature-lead.agent.md` (automated run) |
| Future AI features | Contract section for the assistant plus `docs/assistant-eval.md` |

How it flows for a new feature:
1. **Contract first:** the request changes `docs/api-contract.md`.
2. **Backend** implements it and runs `dotnet build`.
3. **Frontend** consumes it and runs `npm run build`.
4. **QA** verifies endpoints and the UI in a browser and reports PASS/FAIL.
5. **Loop:** blockers go back to the owning agent until QA is clean. You review the diff and commit.

Then the following sections explain each file and how to use them.

---

## 5. Features

| Method | Route | Description |
|---|---|---|
| GET | `/api/cars` | All cars |
| GET | `/api/cars/available` | Available cars |
| GET | `/api/cars/sold` | Sold cars |
| GET | `/api/cars/starts-with/{letter}` | Cars whose make starts with the letter |
| PUT | `/api/cars/{id}/sold` | Mark a car as sold (404 if unknown) |
| PUT | `/api/cars/{id}/available` | Mark a car as available (404 if unknown) |

The full, authoritative definition is in [`docs/api-contract.md`](docs/api-contract.md).
The contract also describes a planned **AI assistant** endpoint (`POST /api/assistant/chat`). It is specified but **not necessarily implemented yet**.

## 6. Folder structure

```
car-management/
├── .github/
│   ├── copilot-instructions.md      # always-on project rules
│   ├── agents/
│   │   ├── backend-developer.agent.md
│   │   ├── frontend-developer.agent.md
│   │   ├── qa-reviewer.agent.md
│   │   └── feature-lead.agent.md    # coordinator
│   └── prompts/
│       └── build-feature.prompt.md  # reusable /build-feature prompt
├── .vscode/
│   └── mcp.json                     # Playwright MCP server (browser testing)
├── docs/
│   ├── api-contract.md              # source of truth for the API
│   └── assistant-eval.md            # evaluation cases for the AI assistant
├── backend/                         # .NET 10 Web API
│   ├── Controllers/CarsController.cs
│   ├── Models/Car.cs
│   ├── Services/ICarService.cs, InMemoryCarService.cs
│   └── Program.cs
├── frontend/                        # React + Vite
└── README.md
```

## 7. Run it

Prerequisites: .NET 10 SDK, Node.js, VS Code.

```powershell
# Backend (http://localhost:5125)
cd backend
dotnet run

# Frontend (http://localhost:5173), in a second terminal
cd frontend
copy .env.example .env     # VITE_API_BASE_URL=http://localhost:5125
npm install
npm run dev
```

Checks: `dotnet build` in `/backend`, `npm run build` in `/frontend`.
CORS allows `http://localhost:5173`. Data is in memory and resets on restart.

---

## 8. What is an "AI harness"?

The **model** (LLM) reasons. The **harness** is the program around it that:
- sends your prompt plus instructions and context to the model,
- offers tools (read/edit files, run commands),
- runs the loop: model asks for a tool, harness runs it, result goes back, repeat,
- enforces permissions, approvals, and limits.

VS Code Copilot agent mode, Claude Code and Cursor are harnesses. The Markdown files in this repo are **configuration of Copilot's harness**: they set roles, tool limits, rules and workflow. That is *customizing* a harness, not building one.

| Level | What you do | In this repo |
|---|---|---|
| Use | Prompt an agent | Copilot chat |
| Configure | Write instructions, agents, skills, MCP config, checks | `.github/`, `docs/`, `.vscode/` |
| Build | Write the loop and tools yourself | The planned in-app assistant (`IChatClient` + tools over `ICarService`) |

"Harness engineering" means shaping this environment so the agent performs well: clear context, tools, guardrails, verification, evaluation, cost control.

## 9. The Markdown files explained

### How VS Code finds them (convention, not magic)

| Path pattern | Treated as | When it applies |
|---|---|---|
| `.github/copilot-instructions.md` | Always-on instructions | Added to **every** chat request automatically |
| `.github/agents/*.agent.md` | Custom agents | When you select that agent |
| `.github/prompts/*.prompt.md` | Prompt templates | Only when you run `/name` |
| `.github/instructions/*.instructions.md` | File-scoped instructions (`applyTo:` glob) | When matching files are in context |
| `.github/skills/<name>/SKILL.md` | Skills | Loaded on demand when relevant |
| `.vscode/mcp.json` | MCP servers | When started |

Location and file name are what trigger the behavior. A file called `architecture-check.md` in the root (or in `.github/`) is **not** loaded unless something references it (an instruction line, `#file` attachment, or renaming it to `*.instructions.md`). Nothing is "executed"; these are text files added to the model's context.

### The files in this repo

| File | Purpose |
|---|---|
| `.github/copilot-instructions.md` | Project-wide facts: stack, rules, workflow. Keep it short, because it is sent on every request. |
| `docs/api-contract.md` | **Source of truth.** Change it first, then code. Every agent checks against it. A normal file the agents read by path. |
| `docs/assistant-eval.md` | 10 test messages with expected tool calls for the AI assistant. QA scores them. |
| `agents/backend-developer.agent.md` | .NET developer. Edits only `/backend` and the contract. Updates the contract first. Controllers only. |
| `agents/frontend-developer.agent.md` | React developer. Edits only `/frontend`. |
| `agents/qa-reviewer.agent.md` | **Read-only** reviewer. Builds, calls endpoints, checks the UI in a real browser with Playwright, runs assistant evals. |
| `agents/feature-lead.agent.md` | Coordinator. Runs the three agents above as subagents, loops on QA blockers (max 3 rounds). Writes no code. |
| `prompts/build-feature.prompt.md` | A planning template: `/build-feature <task>` produces a step plan across agents. It does not run the agents. |
| `.vscode/mcp.json` | Starts the Playwright MCP server so QA can drive a browser. |

### Anatomy of an agent file

```yaml
---
name: backend-developer
description: What it does and when to use it
tools: ['codebase', 'search', 'editFiles', 'runCommands', 'problems']   # permission list
handoffs:                       # buttons shown after the agent finishes
  - label: Review with QA
    agent: qa-reviewer
    prompt: Review the backend changes just made against docs/api-contract.md.
    send: false                 # false = pre-fill only; you press Enter
---
(Body: the role, rules and limits, written in plain language)
```

- **`tools`** controls what the agent *can do*. Anything not listed is unavailable. This is why `qa-reviewer` has no `editFiles`. Tool names are built in (`codebase`, `editFiles`, ...), come from MCP servers (`playwright/*`), or from extensions. Names vary by VS Code version; use the tools picker (wrench icon) to see yours.
- **`handoffs`** controls *where the work goes next*. Buttons appear only after the agent's response finishes.

## 10. Which file do I prompt? (workflow)

You never prompt a `.md` file. You **select an agent** in Copilot Chat (Agent mode) and write a prompt. At that moment the model receives: `copilot-instructions.md` + that agent's file + your prompt.

### Always loaded vs. only when invoked

| Item | Loaded on every prompt? | When it is used |
|---|---|---|
| `copilot-instructions.md` | **Yes, always** | Automatically added to every chat request, whatever agent you chose |
| The **selected** agent's `.agent.md` | Only that one | Only the agent currently selected in the chat dropdown. The other agents' files are not sent |
| Other agents (e.g. `qa-reviewer` while `backend-developer` is selected) | **No** | Only when you select them, click a handoff button, or `feature-lead` calls them as subagents |
| `feature-lead` + its subagents | Only if `feature-lead` is selected | It then invokes backend, frontend and QA itself, each with its own context |
| `*.prompt.md` | **No** | Only when you type `/name` |
| `*.instructions.md` | Only if `applyTo` matches files in context | Automatically, for matching files |
| Skills | **No** | Loaded on demand when the task matches the skill's description |
| `docs/api-contract.md`, `docs/assistant-eval.md` | **No** | Only when an instruction, an agent, or you point to them. Agents are told to read the contract first |
| Any other `.md` (e.g. `architecture-check.md`) | **No, never** | Ignored unless referenced or attached with `#file` |
| MCP servers (`mcp.json`) | Started once; tools available | Only agents that list the tool (e.g. `playwright/*` for QA) can use them |

Rule of thumb: **always-on = `copilot-instructions.md` plus the selected agent. Everything else is on demand.** That is why keeping `copilot-instructions.md` short saves tokens on every request.

| Goal | Select | Example prompt |
|---|---|---|
| New or changed API | `backend-developer` | `Add GET /api/cars/starts-with/{letter} ... Update the contract first, then implement. Run dotnet build.` |
| UI change | `frontend-developer` | `Add a "Starts with" filter using the new endpoint per the contract.` |
| Verify | `qa-reviewer` | `Review the starts-with endpoint and UI filter against the contract.` |
| Whole feature, one prompt | `feature-lead` | `Add a "sort by price" option to the car list.` |
| Plan only | none (run `/build-feature`) | `/build-feature Add an endpoint ...` |

**Bug fix flow:** select `backend-developer` (or frontend) and give *actual vs. expected behavior, how to reproduce, and ask for the root cause*. Then run QA, paste any findings back to the owning agent, repeat, commit. **Do not edit the `.md` files for a normal bug fix.** Edit them only when:
- the same mistake keeps recurring (add a rule to the agent file),
- a check is missing (add it to QA's file or the evals),
- expected behavior changes (update the contract).

**Passing QA findings back is manual.** QA is read-only, and handoffs only go forward. Paste the finding (with file and line) into a prompt for the owning agent. (`feature-lead` automates this loop.)

**Two-step contract-first rule:** the backend agent updates `docs/api-contract.md` before coding, so the frontend and QA stay aligned.

## 11. Manual pipeline vs. `feature-lead`

- **Manual:** you switch agents and prompt each step. You see every step; most control; best while learning.
- **`feature-lead`:** select it once, send one prompt. It reads the contract, runs backend then frontend then QA as **subagents**, sends blockers back (max 3 rounds), and reports. Requires a VS Code version that supports subagents (`agent` tool and `agents:` field); if names differ, use the tools picker.

Caveats: the coordinator is an LLM following instructions, so order is followed *most* of the time, not guaranteed. Only code-based orchestration (Copilot CLI/SDK, Agent Framework) is fully deterministic. Tool approvals still ask for confirmation.

## 12. Why separate agents instead of one big file?

You *can* put every role in one file, but you lose:

| Area | Separate agents | One combined file |
|---|---|---|
| Context/tokens | Only the selected agent's rules load | All roles load on every request |
| Focus | One role | Blended roles, accidental cross-edits |
| Tool permissions | Enforced per agent (QA read-only) | One tool set; "read-only" is only a request |
| Independent review | QA has fresh context and persona | Same session reviews its own code |
| Handoffs | Buttons | Gone |
| Model choice | Per agent | One model |
| Maintenance | Edit one role | One growing file with side effects |

The value comes from **enforced boundaries** (tool lists, separate contexts, a separate review step), not from the natural-language style. Merging backend and frontend into one `developer` agent would lose little; keep QA separate.

## 13. Token and cost optimization

For this project it is **not required**: Copilot is billed per premium request, not per token, and prompt caching is automatic. These habits still help:

- Keep `copilot-instructions.md` and agent files **short** (loaded on every request).
- Put long, occasional procedures in **skills** (loaded on demand), not in always-on files.
- Start a **new chat per feature**; long chats carry stale context.
- Attach specific files with `#file` instead of letting the agent scan everything.
- Give each agent a **narrow scope and tool list** to reduce wandering.
- Use a cheaper model for simple agents and a stronger one for complex logic (`model:` in frontmatter).
- Know the trade-off: `feature-lead` saves **your time**, not tokens. Every subagent loads its own instructions and re-reads files, so total tokens usually go up (though the lead's own context stays small).
- Don't use a coordinator for a one-line fix; select the agent directly.

## 14. Readiness

- **Model readiness:** the model must support tool calling, have enough context, and be good at code. Not every model in the picker works well in agent mode.
- **Agent readiness:** the project must let an agent succeed: clear instructions and contract, runnable build/test commands, checks that verify output, narrow roles and permissions, and a repo that builds from a clean checkout.

## 15. Browser QA with Playwright MCP

1. Node.js installed (`node -v`).
2. Open `car-management` itself as the VS Code folder, so `.vscode/mcp.json` is read.
3. Open `.vscode/mcp.json` and click **Start** on the `playwright` server (or run `MCP: List Servers`).
4. In Agent mode, open the tools picker and confirm Playwright tools are listed.
5. If a browser is missing: `npx playwright install chromium`.
6. `qa-reviewer` lists `playwright/*` in its `tools:`. Without that, it cannot use the browser even if the server runs.

The Playwright server only controls a browser. QA must still start the backend and frontend (or you tell it the URLs).

Troubleshooting: the tools icon appears only in **Agent** mode; a custom agent shows only its own `tools:` list; MCP may be disabled by org policy (`chat.mcp.enabled`).

## 16. Skills (optional)

Use a skill (`.github/skills/<name>/SKILL.md`) for a repeatable multi-step procedure that is too long for an agent file and needed only sometimes, for example `add-api-endpoint`. Rule of thumb:

- Always-true project facts -> `copilot-instructions.md`
- A role's behavior -> `.agent.md`
- A sometimes-needed procedure -> skill

Not needed for this small project; add one when you keep repeating the same long instructions.

## 17. Roadmap: building a harness *inside* the app

The planned assistant (see the Assistant section of the contract) is a small harness you build yourself:

```
React chat box -> POST /api/assistant/chat -> AssistantController
   -> LLM via IChatClient (tool calling) -> ICarService tools -> reply
```

Flow for "Mark the red Toyota as sold": the backend sends system prompt + message + tool definitions; the LLM requests `list_cars`; the backend runs it and returns the result; the LLM requests `mark_sold(3)`; the backend runs it; the LLM writes the final answer; the UI shows it and refreshes the list when `dataChanged` is true. The LLM decides which tool to call; **your code decides what tools can do**.

| Harness part | In this app |
|---|---|
| Model call | `Microsoft.Extensions.AI` `IChatClient` (e.g. GitHub Models) |
| System prompt | "Use only tools; ask when ambiguous" |
| Tools | `list_cars`, `mark_sold`, `mark_available` wrapping `ICarService` |
| Loop | Function invocation until a plain-text answer |
| Memory | Client sends the chat history each call |
| Guardrails | Tool allowlist, 5-iteration cap, input limits, 400/503 handling |
| Observability | Log tool names, args, latency, tokens (never the key) |
| Evaluation | `docs/assistant-eval.md` cases scored by QA |

**LLM setup:** GitHub Models needs a token with the `models` permission (your Copilot subscription alone does not give an API key for your own app).
```powershell
cd backend
dotnet user-secrets init
dotnet user-secrets set "LLM:ApiKey" "<token>"
dotnet user-secrets set "LLM:Endpoint" "https://models.github.ai/inference"
dotnet user-secrets set "LLM:Model" "openai/gpt-4o-mini"
```
Never commit keys. Rate limits (429) apply.

**QA's two roles:** for deterministic code it checks output against the contract (PASS/FAIL). For the non-deterministic assistant it acts as an **evaluation layer**: check tool calls and data state (not exact wording), rerun failing cases a few times, report "blocked" (not "passed") if the LLM is not configured. Because QA is itself an LLM, the strongest setup is a script that runs the eval cases and prints scores, with QA reviewing the results.

**Suggested build order:** (1) tool-calling endpoint, (2) guardrails and confirmation, (3) logging, (4) eval runner script, (5) expose the same tools as an MCP server, (6) optional second "pricing" agent for multi-agent orchestration.

### Where this maps to AI engineering skills

| Concept | Feature idea |
|---|---|
| Tool calling, building tools for APIs | The assistant and its tools |
| MCP | Wrap the Cars API as an MCP server |
| Prompt engineering | Generated car descriptions, system prompts, JSON output |
| Embeddings + vector DB, RAG, ranking | Semantic search ("cheap family car"), Q&A over documents |
| Multi-agent, ReAct/planning | Pricing agent + inventory agent + coordinator |
| Evaluation, monitoring, CI/CD | Eval set, logging, pipeline running evals |
| Time series | Sales forecasting |

## 18. Safety notes

- Instructions are guidance, not enforcement. Hard rules need **tool limits, tests, build checks and CI**.
- Agents may add or change files; always review diffs (especially `docs/api-contract.md`) before committing, and commit per feature.
- `mark_sold` changes data. Fine for a POC; a real system needs confirmation and audit logging.
- Never commit secrets (`dotnet user-secrets` or environment variables).

## 19. Key learnings (quick reference)

1. The harness is the loop and tools around the model; the `.md` files configure it.
2. Contract first: one source of truth keeps agents aligned.
3. File name and location make Copilot files special; unreferenced files are ignored.
4. `tools:` limits capability; `handoffs:` routes work. Both are per agent.
5. Separate QA from builders for an independent review.
6. Handoffs and `/build-feature` do not run the pipeline; `feature-lead` can.
7. Coordination saves your time, not tokens.
8. Non-deterministic features need evaluation sets and repeated runs.
9. Automated checks (build, tests, CI) beat instructions for hard rules.
10. Don't edit `.md` files for ordinary fixes; edit them when a pattern of mistakes appears.
