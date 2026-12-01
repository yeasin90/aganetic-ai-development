---
description: Run a feature or bug fix through backend, frontend and QA
agent: agent
---
Task: ${input:task:Describe the feature or bug}

Work in this order, telling me which custom agent to switch to at each step:
1. backend-developer: update docs/api-contract.md if needed, implement
2. frontend-developer: update the UI
3. qa-reviewer: review including a browser check; send blockers back to the owning agent
Start by listing the concrete tasks for step 1.
