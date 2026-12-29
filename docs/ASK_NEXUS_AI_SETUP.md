# Ask Nexus AI setup

Ask Nexus AI is implemented as a backend-mediated, evidence-grounded assistant in the Intelligence page.

## Architecture and safeguards

- The browser calls the authenticated Next.js proxy at `/api/intelligence/ask`.
- The proxy forwards the existing `nexusos_session` token to FastAPI.
- FastAPI resolves the current user and obtains the existing permission-scoped intelligence overview.
- The model receives one restricted application tool: `get_authorized_operational_overview`.
- The tool has no arguments; the backend derives scope from the authenticated user. The model cannot submit SQL, choose another user's ID, or mutate records.
- Only a compact operational overview is forwarded to the provider. Provider credentials remain on the backend.
- The system prompt requires evidence-based answers and clear disclosure of missing data. AI cannot approve or modify records.

## Configuration

Add these variables to `backend/.env`:

```env
NEXUS_AI_API_KEY=your_provider_api_key
NEXUS_AI_PROVIDER=openai-compatible
NEXUS_AI_MODEL=gpt-4o-mini
NEXUS_AI_BASE_URL=https://api.openai.com/v1
```

The integration uses the OpenAI-compatible Chat Completions API. A compatible provider can be selected by changing the model and base URL. Do not put the API key in frontend environment variables or source control.

Restart FastAPI after changing `.env`. The Intelligence page reports whether the provider is configured. Without a key, the panel remains safely disabled and explains the required configuration.

## Endpoints

- `GET /api/v1/intelligence/ask/status` — authenticated provider readiness (never returns the key).
- `POST /api/v1/intelligence/ask` — authenticated question and evidence-grounded answer.

Example request:

```json
{"question":"Which projects need the most attention right now?"}
```

## Current limitations

The assistant is grounded in the current intelligence overview: project risk, assigned workload, task-review bottlenecks and department work-request queues. It does not yet perform document RAG, arbitrary project/task lookup, historical forecasting, or write actions. Those require their own permission-scoped tools and data foundations.
