# Ask Nexus AI — implementation status (26 December 2026)

## Implemented in source

- Replaced the Intelligence page's static AI Analyst placeholder with an interactive question-and-answer panel.
- Added authenticated Next.js proxy routes for provider status and questions.
- Added FastAPI `GET /api/v1/intelligence/ask/status` and `POST /api/v1/intelligence/ask` endpoints.
- Added an OpenAI-compatible Chat Completions integration with backend-only API key configuration.
- Added a restricted, server-executed `get_authorized_operational_overview` tool. The current user is resolved by FastAPI and the existing intelligence service applies the user's role visibility before any data is sent to the model.
- No arbitrary SQL, unrestricted database access, or write-capable tools are exposed to the model.
- Added source attribution and provider-not-configured UI states.
- Added unit tests for provider readiness and context minimization.

## Required local configuration

Add to `backend/.env` and restart FastAPI:

```env
NEXUS_AI_API_KEY=your_provider_api_key
NEXUS_AI_PROVIDER=openai-compatible
NEXUS_AI_MODEL=gpt-4o-mini
NEXUS_AI_BASE_URL=https://api.openai.com/v1
```

The integration is provider-compatible; use a provider endpoint and model that support OpenAI-style Chat Completions and tool calling. Never put the API key in frontend environment variables or source control.

## Current scope and honest limitations

The first AI tool provides the existing authorized intelligence overview: project risk, task/workload counts, current bottlenecks, and explicit data limitations. It is not yet a general document-RAG assistant, does not have arbitrary project/task detail tools, and cannot perform write actions. Forecasting and simulation remain unavailable until the required historical/effort/capacity data is implemented.

## Verification

- Python `compileall` passed for `backend/app` and `backend/tests`.
- TypeScript transpile syntax checks passed for the new analyst panel, updated command center, and new API proxy.
- Full backend import/integration test could not be run in this container because `psycopg` is unavailable and no PostgreSQL instance is attached.
- Full frontend typecheck/build could not be run because `frontend/node_modules` is not installed in this container.
- Provider behavior still requires a valid API key and a live provider call in the user's environment.
