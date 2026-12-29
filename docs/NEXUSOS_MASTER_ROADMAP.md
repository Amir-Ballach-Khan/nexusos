# NexusOS — Master Project Roadmap & Product Vision

> **Document purpose:** This is the canonical product vision, development roadmap, and AI feature specification for NexusOS. It records what the project is intended to become, what has already been implemented, what remains, and how the planned intelligence capabilities should be designed.
>
> **Repository location:** `docs/NEXUSOS_MASTER_ROADMAP.md`
>
> **Status:** Active development  
> **Last updated:** 9 December 2026

---

## 1. Product identity and vision

### Product name

**NexusOS — Enterprise Operations & Workforce Intelligence Platform**

### Product vision

NexusOS is an integrated enterprise platform that manages projects, people, tasks, approvals, support requests, and organizational workflows. Its intelligence layer will use operational data, analytics, machine learning, and large language models to identify risks, predict operational problems, explain findings, and support better management decisions.

NexusOS should do more than record what has happened. Its long-term purpose is to help an organization understand:

1. **What is happening?** — Operational visibility and analytics.
2. **What might happen next?** — Predictive intelligence and forecasting.
3. **What should management consider doing?** — Evidence-based recommendations and decision support.

### Product ambition

The finished product should allow an organization to:

- Create and manage projects.
- Assign employees and coordinate workloads.
- Track tasks, approvals, and support requests.
- Understand organizational structure and responsibilities.
- Identify operational bottlenecks.
- Detect project delivery risks.
- Forecast operational outcomes.
- Ask questions about authorized organizational data using an AI assistant.
- Simulate management decisions before implementing them.

The objective is to build a credible enterprise software product and a flagship engineering portfolio project—not a collection of disconnected CRUD pages or superficial AI demos.

---

## 2. Engineering principles and project rules

These rules should guide future development.

1. **Build a real product.** Every feature must solve a meaningful organizational problem.
2. **Preserve the architecture.** Integrate new capabilities into the existing application rather than unnecessarily replacing working components.
3. **Build operational foundations first.** Tasks, approvals, support, organization, and workflow history must exist before intelligence features depend on them.
4. **Use real data.** Do not present fabricated organizational records, fake predictions, or unsupported AI claims as real.
5. **Build deterministic logic before AI complexity.** Start with reliable business rules, statistics, and validated APIs before introducing LLMs or advanced ML.
6. **Make AI explainable.** Important warnings and recommendations must show the evidence and assumptions behind them.
7. **Respect authorization.** Every API, analytics query, and AI tool must enforce the user's permissions.
8. **Keep humans in control.** AI recommendations must not silently approve requests, reassign employees, or modify business records.
9. **Test each milestone.** Run relevant tests and the frontend production build after meaningful changes.
10. **Document decisions.** Record implementation status, architecture decisions, limitations, and outstanding work in this roadmap.
11. **Do not over-polish too early.** Minor spacing, visual details, and final UI consistency belong primarily in the stabilization phase unless they block usability.
12. **Do not change backend behavior without authorization.** Existing backend contracts and business rules should be respected.

---

## 3. Current technical foundation

The project uses a modular-monolith architecture.

| Layer | Current technology |
|---|---|
| Frontend framework | Next.js 16 |
| UI library | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend framework | Python FastAPI |
| Database | PostgreSQL 18 |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Charts | Recharts |
| UI icons | Lucide |
| Notifications/toasts | Sonner |
| Frontend routing | Next.js App Router |

### Main workspace

```text
C:\Amir-Engineering\nexusos
│
├── backend
│   ├── app
│   ├── migrations
│   ├── scripts
│   └── tests
│
├── frontend
│   └── src
│       ├── app
│       ├── components
│       └── lib
│
├── docs
├── infrastructure
├── scripts
└── tests
```

### Development environment

- Windows development environment.
- Frontend and backend run locally.
- Frontend environment variable:
  `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`
- Frontend development command:

```powershell
cd C:\Amir-Engineering\nexusos\frontend
npm run dev
```

- Frontend production build:

```powershell
cd C:\Amir-Engineering\nexusos\frontend
npm run build
```

- Backend development command:

```powershell
cd C:\Amir-Engineering\nexusos\backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Database environment warning

Two databases exist:

- `nexusos_dev`
- `nexusos_test`

The running FastAPI backend was verified to connect to **`nexusos_test`**. Continue using that database for the current development workflow. Do not accidentally change or seed `nexusos_dev`.

---

## 4. Completed implementation

The following reflects the implementation status established during development as of 9 December 2026. A page existing in the frontend does not automatically mean its full backend workflow is complete.

### 4.1 Technical foundation

- Next.js App Router frontend created.
- React and TypeScript application configured.
- Tailwind styling configured.
- FastAPI backend established.
- PostgreSQL connection established.
- SQLAlchemy models and relationships established for core entities.
- Alembic migrations initialized.
- Modular backend organization established.
- Shared frontend API utilities established.
- Frontend/backend local development workflow established.

### 4.2 Authentication and authorization

Implemented:

- JWT-based authentication.
- Login connected to the FastAPI backend.
- Protected dashboard route group.
- HttpOnly `nexusos_session` cookie.
- Cookie configured with appropriate production security attributes.
- Session validation through `/api/v1/auth/me`.
- Frontend login, session lookup, and logout routes.
- Role-based authorization.
- Admin, Manager, and Employee roles.
- HTTP Bearer authentication in FastAPI dependencies for API/Swagger authorization.

Known limitation:

- Logout clears the frontend cookie; server-side JWT revocation has not been implemented.

### 4.3 Database and organization seed data

Core models established:

- Users
- Roles
- Departments

Roles:

- Admin
- Manager
- Employee

The test database has been seeded with five departments:

- Engineering
- Operations
- Human Resources
- Finance
- Product & Design

Test users include:

- Engineering Manager
- Operations Manager
- Software Engineer
- Operations Executive
- HR Executive

An idempotent test organization seed script was created and verified.

**Security reminder:** Temporary test-user passwords were previously exposed in conversation. Rotate those credentials locally before using the accounts for any real or shared environment. Never put passwords or secrets in this roadmap or source control.

### 4.4 Projects module

The Projects module is the most developed operational module.

Implemented frontend capabilities:

- Fetch projects from the backend.
- Create projects.
- Edit projects.
- Archive projects.
- Display project status.
- Display project metrics.
- Search and filter projects.
- Open a project inspector.
- Retrieve project team members.
- Use directory-backed department selection.
- Use directory-backed project manager selection.
- Display department and manager names rather than raw IDs.
- Enforce role-aware frontend actions consistent with backend permissions.

Implemented backend project endpoints:

```text
POST   /api/v1/projects/
GET    /api/v1/projects/
GET    /api/v1/projects/{project_id}
GET    /api/v1/projects/{project_id}/team
PATCH  /api/v1/projects/{project_id}
POST   /api/v1/projects/{project_id}/archive
```

Directory endpoints:

```text
GET /api/v1/departments
GET /api/v1/users/project-managers
```

Frontend proxy routes:

```text
frontend/src/app/api/departments/route.ts
frontend/src/app/api/users/project-managers/route.ts
```

Important backend facts:

- Canonical project statuses are `planned`, `active`, `on_hold`, `completed`, and `archived`.
- The Project model does not currently have a progress field.
- Admins can see all projects.
- Managers can see projects assigned to them.
- Employees can see projects in their department; employees without a department receive an empty project list.
- Admins can create and archive projects.
- Admins and assigned Managers can update projects, subject to backend rules.
- Managers cannot change the assigned manager and can only update projects assigned to them.
- The project team endpoint returns distinct active users assigned to tasks on that project. A project may legitimately have an empty team.

Known follow-up engineering work:

- Add pagination beyond the current frontend request limit.
- Expand automated tests for frontend behavior and integration.
- Review empty, loading, error, and unavailable-directory states.
- Keep project progress unimplemented unless a real backend field and calculation are designed.

### 4.5 Frontend application structure

The application includes pages/components for:

- Command center / dashboard
- Projects
- Tasks
- Support requests
- Approvals
- Organization
- Organization network graph
- Intelligence
- Activity
- Settings
- Login

Some of these pages still require full backend integration and real operational workflows.

### 4.6 Sidebar and navigation

- NexusOS branding and dark premium sidebar established.
- Navigation groups and active-route styling implemented.
- Mobile navigation behavior implemented.
- Static demo count badges removed from Projects, My tasks, Support requests, and Approvals navigation items.
- Nexus Insight panel retained.

### 4.7 Build verification

The frontend production build was reported successful after the Projects directory integration:

- Next.js compilation passed.
- TypeScript validation passed.
- Page data collection passed.
- Static page generation passed.
- Route optimization passed.
- The departments and project-managers API proxy routes were registered.
- The Projects route was registered.

The sidebar demo-count cleanup was also manually checked in the browser. Re-run `npm run build` after subsequent source changes.

---

## 5. Remaining core product work

The operational foundation must be completed before predictive intelligence is built on top of it.

### Phase 1 — Tasks module

Build a real task management workflow.

Expected capabilities:

- Create, read, update, and manage tasks.
- Assign tasks to employees.
- Link tasks to projects.
- Assign priority and due dates.
- Track task status and transitions.
- Support task dependencies/blockers where appropriate.
- Maintain task history and timestamps.
- Show task ownership and department context.
- Provide role-aware access and actions.
- Expose reliable task APIs for analytics.

The task data model should eventually support workload analysis and project risk calculations. Consider estimated effort and actual effort/time tracking only when the product requirements and workflow are defined.

### Phase 2 — Approvals module

Expected capabilities:

- Create approval requests.
- Assign reviewers/approvers.
- Support approve and reject actions.
- Capture comments and decisions.
- Maintain approval history.
- Record creation, assignment, review, and decision timestamps.
- Track pending and overdue approvals.
- Support escalation rules where appropriate.
- Enforce role and permission checks.

Approval history is a key data source for bottleneck detection.

### Phase 3 — Support requests module

Expected capabilities:

- Create support requests.
- Categorize requests.
- Set priority and status.
- Assign responsible employees/teams.
- Add comments and updates.
- Record resolution details.
- Track response and resolution timestamps.
- Provide filtering and reporting.
- Enforce role-aware visibility and actions.

Support workflow history will later support operational analytics and volume forecasting.

### Phase 4 — Organization management

Expected capabilities:

- Employee directory.
- Employee profile information.
- Department management.
- Manager/employee relationships.
- Team membership and organizational structure.
- Role administration.
- Active/inactive employee handling.
- Permission-aware access to employee and department records.

Do not expose sensitive employee information to unauthorized users or external AI services.

### Phase 5 — Notifications and activity tracking

Notifications:

- In-app notifications.
- Read/unread state.
- Relevant assignment notifications.
- Approval notifications.
- Deadline and overdue notifications.
- Support request updates.
- User-specific notification visibility.

Activity/audit history:

- Record important user actions.
- Record entity and action type.
- Record actor and timestamp.
- Preserve meaningful state changes.
- Make records queryable for authorized users.

The activity log should be auditable and should not be confused with an informal AI-generated summary.

### Phase 6 — Analytics foundation

Before implementing predictive models, build a reliable data and analytics layer.

Expected capabilities:

- Organization-wide KPIs.
- Project and task aggregates.
- Workload aggregates.
- Approval turnaround statistics.
- Support request backlog and resolution statistics.
- Historical snapshots or equivalent reliable historical records.
- Consistent definitions for metrics.
- Permission-aware analytics APIs.
- Data validation and missing-data handling.
- Evidence/provenance for reported values.

Do not build forecasts from data that has not been collected or validated.

---

# 6. Signature capability: Predictive Operations Intelligence

This is the major differentiator of NexusOS.

It will be one shared intelligence layer with six connected capabilities:

1. Project Risk Radar
2. Workforce Intelligence
3. Ask Nexus AI
4. Bottleneck Detection
5. Forecasting Engine
6. What-if Simulator

The system must distinguish between:

- Actual facts retrieved from operational records.
- Deterministic calculations.
- Statistical estimates.
- ML predictions.
- LLM-generated explanations or recommendations.

Never present an estimate as an observed fact.

---

## 7. AI Feature Specification 1 — Project Risk Radar

### Purpose

Identify projects that may fail to meet their deadlines before they actually become delayed.

### Inputs and signals

Potential signals include:

- Number of overdue tasks.
- Number of remaining/incomplete tasks.
- Deadline proximity.
- Unassigned critical tasks.
- Blocked tasks and dependencies.
- Pending approvals that block work.
- Workload/capacity pressure.
- Historical delivery performance, when available.

### Initial implementation: explainable rule-based scoring

Start with a deterministic risk scoring service in Python.

Illustrative structure:

```python
risk_score = (
    overdue_task_score
    + deadline_pressure_score
    + blocked_task_score
    + approval_delay_score
    + workload_score
)
```

This is a conceptual formula, not a finalized scoring model. Define and validate weights using realistic test cases before production use.

Proposed initial score bands:

| Score | Classification |
|---|---|
| 0–29 | Low risk |
| 30–49 | Moderate risk |
| 50–74 | High risk |
| 75–100 | Critical risk |

These are proposed thresholds and must be calibrated. They should not be described as statistically validated probabilities.

### User experience

For each project, show:

- Risk score.
- Risk category.
- Contributing signals.
- Evidence behind each signal.
- Last calculation time.
- Recommended management actions.
- Link to the relevant project/tasks/approval records.

Example explanation:

- Several tasks are overdue.
- The deadline is approaching.
- An approval is blocking a dependent task.

Example suggested actions:

- Assign an owner to unassigned work.
- Escalate the pending approval.
- Review the delivery timeline with the project manager.

### Later ML upgrade

When sufficient historical data and reliable project outcome labels exist:

- Define what counts as a missed deadline or delivery risk.
- Build a clean historical training dataset.
- Establish simple baselines.
- Train and compare classification models.
- Evaluate precision, recall, calibration, and false alarms.
- Avoid data leakage from future information.
- Monitor model drift and performance.
- Display a probability only if the model is appropriately calibrated and validated.

Potential models include Logistic Regression and Random Forest as initial candidates. Model selection must follow evidence and evaluation, not fashion.

---

## 8. AI Feature Specification 2 — Workforce Intelligence

### Purpose

Understand how work is distributed across employees and departments, identify capacity pressure, and support responsible workload planning.

### Data inputs

Potential inputs:

- Tasks assigned per employee.
- Open, completed, and overdue tasks.
- Task priority.
- Estimated effort.
- Actual time spent, if time tracking is implemented.
- Employee availability and working capacity, if maintained.
- Department and team relationships.
- Historical assignment and completion patterns.

### Initial analytics

Build reliable calculations for:

- Assigned workload.
- Overdue workload.
- Workload by department.
- Workload distribution.
- Capacity utilization where capacity data exists.
- Task completion and backlog trends.
- Repeated assignment bottlenecks.

### Later intelligence

Potential advanced capabilities:

- Workload anomaly detection.
- Capacity forecasting.
- Department utilization analysis.
- Task redistribution suggestions.
- Identification of teams with persistent bottlenecks.

### Important fairness constraint

Task counts alone are not a reliable measure of employee productivity. Task complexity, estimated effort, working hours, availability, and context matter. Do not use this feature to make unsupported judgments about individual performance.

Recommendations should support managers, not automatically reassign employees.

---

## 9. AI Feature Specification 3 — Ask Nexus AI

### Purpose

Provide a conversational organizational analyst that answers questions using the user's authorized NexusOS data.

### Example questions

- Which projects are currently at high risk?
- Which department has the most overdue tasks?
- Which employees have the highest assigned workload?
- Which approvals have been pending the longest?
- Summarize the organization's operational performance.
- Why is this project marked as high risk?
- Which projects require management attention?

### Architecture

Use an LLM with controlled tool calling. The model must not have unrestricted database access.

Expected flow:

1. User submits a natural-language question.
2. The LLM identifies intent and chooses an allowed tool.
3. The backend checks user identity and permissions.
4. A predefined service retrieves authorized data.
5. The service returns structured results and evidence.
6. The LLM explains the results using that evidence.
7. The frontend displays the answer, supporting records, and relevant links.

### Initial tool examples

- `get_project_risk_summary`
- `get_overdue_tasks_summary`
- `get_department_workload`
- `get_pending_approvals_summary`
- `get_support_backlog_summary`
- `get_project_details`

These are proposed application-level tool names, not existing implemented endpoints.

### RAG extension

For internal policies, manuals, and project documentation:

- Ingest approved documents.
- Extract and chunk text.
- Generate embeddings.
- Store embeddings in a vector index.
- Retrieve relevant passages for a question.
- Include document/source references in answers.
- Enforce document access permissions during retrieval.

### Security and reliability

- No unrestricted SQL generation or database credentials exposed to the LLM.
- Permission checks happen server-side.
- Tool inputs are validated.
- Sensitive data is minimized before external model calls.
- Responses cite the operational records or documents used.
- The model must say when evidence is missing or insufficient.
- AI must not silently mutate business records.
- Log important tool calls and outcomes in accordance with privacy and retention policies.

---

## 10. AI Feature Specification 4 — Bottleneck Detection

### Purpose

Identify where organizational workflows are slowing down and explain which stages contribute to delays.

### Data requirements

Capture workflow events and timestamps, such as:

```text
Approval created
      ↓
Assigned to reviewer
      ↓
Reviewer opens request
      ↓
Approved / Rejected
```

Similar event histories are needed for tasks and support requests.

### Initial metrics

- Average time in each workflow stage.
- Median time in each workflow stage.
- Number of pending/overdue records.
- Time from creation to assignment.
- Time from assignment to first action.
- Time from request to resolution.
- Repeated delays by department or workflow category.

### Later anomaly detection

Use statistical baselines to identify unusual delays and recurring patterns.

The system should explain:

- Which process is delayed.
- Which stage is contributing to the delay.
- How the current value compares with the historical baseline.
- Which records support the finding.

Do not label a process inefficient based on a single unusual record.

---

## 11. AI Feature Specification 5 — Forecasting Engine

### Purpose

Estimate future operational outcomes using historical data.

### Potential forecasts

- Expected project completion date.
- Task completion rate.
- Department workload for the next month.
- Support request volume.
- Approval backlog.
- Resource capacity requirements.

### Model progression

| Stage | Method |
|---|---|
| Initial baseline | Historical averages |
| Basic forecasting | Moving averages and trend analysis |
| Predictive models | Linear Regression, Random Forest where suitable |
| Classification | Logistic Regression, Random Forest where suitable |
| Advanced forecasting | Appropriate time-series models when sufficient data exists |

Potential libraries include Pandas, NumPy, scikit-learn, and Statsmodels.

### Evaluation

- Compare predictions against actual outcomes.
- Track suitable error metrics.
- Use time-aware validation for forecasting.
- Avoid data leakage.
- Compare against simple baselines.
- Record model version and prediction timestamp.
- Show uncertainty or prediction ranges where appropriate.

Do not promise accurate future dates before enough historical observations exist.

---

## 12. AI Feature Specification 6 — What-if Simulator

### Purpose

Allow managers to simulate possible decisions and compare their expected operational impact before changing real records.

### Example scenario

A project is expected to take 45 days.

A manager asks:

"What if we assign two additional engineers to this project?"

The simulator compares the current plan with the proposed scenario.

Illustrative output:

| Scenario | Estimated duration |
|---|---:|
| Current plan | 45 days |
| With additional resources | 34 days |

These numbers are examples only. Real results must be calculated from explicit task duration, dependency, and resource assumptions.

### User-adjustable variables

- Add or remove team members.
- Change task priorities.
- Adjust deadlines.
- Reassign workloads.
- Change available capacity.
- Simulate approval delays.

### Implementation

The core should be a deterministic simulation engine, not an LLM inventing numerical results.

The engine should use:

- Task durations or estimates.
- Task dependencies.
- Resource capacity.
- Workload assumptions.
- Availability assumptions.
- Approval and workflow constraints where modeled.

The LLM may explain the calculated scenario and its trade-offs, but must not fabricate the calculation.

Simulations must be isolated from live operational records until a user explicitly chooses to apply an approved change through normal workflows.

---

## 13. Shared intelligence architecture

The six capabilities should use a common intelligence foundation rather than becoming six disconnected applications.

Conceptual architecture:

```text
NexusOS Frontend
    |
    v
Core FastAPI Application
    |
    v
Operational Data Layer
(PostgreSQL, workflow history, audit events, snapshots)
    |
    v
Intelligence Services
    |
    +-- Analytics Engine
    |
    +-- Risk Engine
    |
    +-- ML Engine
    |
    +-- Forecasting Services
    |
    +-- Simulation Engine
    |
    +-- LLM Orchestration and Retrieval
    |
    v
Nexus Intelligence API
    |
    +-- Permission checks
    +-- Evidence and provenance
    +-- Scores and predictions
    +-- Explanations and recommendations
    |
    v
NexusOS Intelligence Center
```

### Proposed technology choices

| Layer | Candidate technology |
|---|---|
| Core backend | FastAPI |
| Database | PostgreSQL |
| Data processing | Pandas, NumPy |
| Machine learning | scikit-learn |
| Forecasting | Statsmodels or an appropriate time-series library |
| LLM | Model API with structured tool calling |
| Document retrieval | Embeddings and vector search |
| Visualization | Recharts |
| Frontend | Next.js, React, TypeScript |

Specific LLM providers, models, vector stores, and deployment choices should be selected when implementation begins, considering cost, privacy, reliability, and performance.

---

## 14. AI safety, explainability, and governance

These are product requirements.

1. **Evidence-based:** Important warnings show the records and calculations that generated them.
2. **Permission-aware:** Users only receive information they are authorized to access.
3. **Human-controlled:** AI cannot silently approve, assign, archive, or modify operational records.
4. **Traceable:** Record relevant model versions, data timestamps, tool calls, and recommendation evidence.
5. **Measurable:** Track prediction quality, false positives, false negatives, and model performance.
6. **Honest:** Clearly label facts, deterministic calculations, estimates, ML predictions, and generated explanations.
7. **Privacy-conscious:** Minimize sensitive data sent to external model providers and apply appropriate controls.
8. **Robust:** Handle missing, stale, contradictory, and insufficient data explicitly.
9. **Fair:** Avoid unsupported employee performance judgments or recommendations based only on task counts.
10. **Auditable:** Important AI-assisted decisions and user-approved actions should be traceable.

---

## 15. Ordered implementation roadmap

The agreed implementation order is:

| Order | Milestone | Expected outcome |
|---:|---|---|
| 1 | Authentication | Completed |
| 2 | Database foundation | Completed |
| 3 | Projects | Core functionality completed |
| 4 | Tasks | Integrated operational module |
| 5 | Approvals | Integrated approval workflows |
| 6 | Support | Integrated support workflows |
| 7 | Organization | Employee and department management |
| 8 | Notifications and activity | Operational history |
| 9 | Analytics foundation | Centralized organizational data |
| 10 | Project Risk Radar | Explainable risk scoring |
| 11 | Workforce Intelligence | Workload and capacity analysis |
| 12 | Bottleneck Detection | Workflow intelligence |
| 13 | Forecasting Engine | Predictive estimates |
| 14 | Ask Nexus AI | Conversational organizational analysis |
| 15 | What-if Simulator | Decision intelligence |
| 16 | Production readiness | Testing, security, deployment |
| 17 | Portfolio launch | Documentation, demo, and case study |

The order is intentional. Ask Nexus AI should use reliable analytics and risk services rather than acting as a generic chatbot without operational grounding.

---

## 16. Production readiness and portfolio launch

Before calling NexusOS complete, address:

### Engineering quality

- Backend automated tests.
- Frontend tests for critical workflows.
- API integration tests.
- Authorization and access-control tests.
- Database migration verification.
- Error handling and logging.
- Pagination and query performance.
- Data validation.
- Security review.
- Dependency and secret management.

### User experience

- Responsive behavior.
- Consistent loading, empty, and error states.
- Accessible forms and controls.
- Clear status and workflow feedback.
- Consistent navigation and visual design.
- Final spacing and minor visual refinements.

### Deployment

- Production environment configuration.
- Secure secrets management.
- Database backups and migration strategy.
- HTTPS and secure cookie configuration.
- Monitoring and error reporting.
- Deployment documentation.
- Demo environment with safe sample data.

### Portfolio presentation

- Comprehensive README.
- Architecture diagram.
- Database ERD.
- API documentation.
- Screenshots and demo video.
- Setup instructions.
- Feature walkthrough.
- AI evaluation and limitations.
- Engineering decisions and lessons learned.

---

## 17. Working milestone checklist

Use this list to track implementation. Update it only after a milestone has actually been implemented and verified.

### Core foundation

- [x] Authentication and authorization
- [x] Database foundation and seed data
- [x] Projects core functionality and directory integration
- [x] Sidebar demo-count cleanup
- [ ] Tasks backend and frontend integration
- [ ] Approvals workflow
- [ ] Support requests workflow
- [ ] Organization management
- [ ] Notifications and activity tracking
- [ ] Central analytics data layer

### Intelligence capabilities

- [ ] Project Risk Radar
- [ ] Workforce Intelligence
- [ ] Bottleneck Detection
- [ ] Forecasting Engine
- [ ] Ask Nexus AI
- [ ] What-if Simulator

### Final delivery

- [ ] Production readiness and deployment
- [ ] Technical documentation
- [ ] Portfolio README and case study
- [ ] Demo video and screenshots

---

## 18. Current next milestone

**The immediate next development milestone is Tasks module integration.**

The operational foundation should be completed before starting the predictive intelligence phase.

When beginning the Tasks milestone:

1. Inspect the existing backend models, schemas, services, endpoints, and tests.
2. Document the current backend capabilities and gaps.
3. Agree on any required backend changes before implementing them.
4. Define the frontend-to-backend contract.
5. Integrate one workflow at a time.
6. Test permissions and real database behavior.
7. Run the frontend production build.
8. Update this roadmap after verification.

---

## 19. Permanent six-feature AI reference

These are the six agreed signature intelligence capabilities. Preserve these names and purposes throughout future planning:

| Feature | Purpose |
|---|---|
| **Project Risk Radar** | Explainable project risk scoring and later deadline-risk prediction |
| **Workforce Intelligence** | Workload distribution, capacity analysis, and responsible recommendations |
| **Ask Nexus AI** | Conversational analysis grounded in authorized organizational records and documents |
| **Bottleneck Detection** | Identify slow workflow stages and recurring operational delays |
| **Forecasting Engine** | Estimate future project, task, workload, support, and approval outcomes |
| **What-if Simulator** | Deterministically simulate management scenarios and explain trade-offs |

### Product north star

> NexusOS should demonstrate that its creator can architect and build a real enterprise application, integrate reliable AI and analytics into operational workflows, and solve meaningful business problems with sound engineering judgment.

**Build the operational foundation first. Build intelligence on top of trustworthy data. Make every prediction explainable. Keep people in control.**





NexusOS – Updated Development Roadmap
Phase 1: Task Management
Completed
- Task dependency management.
- Task due dates and overdue detection.
- Deadline notifications.
- Task assignment and reassignment.
- Task activity timeline.
- Backend regression and frontend build verification.
Phase 2: Support Requests
Implementation complete – verification pending
- SR-01: API integration and proxy routes.
- SR-02: Live Support Requests dashboard.
- SR-03: Support Request creation form.
- Task, project and department selection.
- Source department exclusion.
- Backend validation and error handling.
Pending:
- Successful request creation.
- Target Manager notification verification.
- Audit-log verification.
- End-to-end cross-department workflow testing.
Phase 3: Admin User & Access Management
Next priority
Develop an Admin-only user management interface.

3.1 User Management
- Create new users.
- Edit user profiles.
- Activate/deactivate accounts.
- View and search users.
- Reset or manage account credentials.
3.2 Role Management
- Assign Admin, Manager and Employee roles.
- Define role responsibilities.
- Enforce role-based access control.
3.3 Department Management
- Assign users to departments.
- Assign department Managers.
- Manage department membership.
- Prevent invalid department assignments.
3.4 Permissions Management
- Configure permissions by role.
- Control access to modules and operations.
- Enforce permissions at both frontend and backend.
- Maintain an audit trail of administrative changes.
3.5 Security
- Restrict user administration to Admins.
- Validate authorization server-side.
- Protect privileged operations.
- Record user and permission changes.
Phase 4: Organization Management
- Organization hierarchy.
- Department directory.
- Department leadership.
- Employee reporting structure.
- Organization network visualization.
- Department-level access and ownership.
Phase 5: Complete Support Requests Verification
After Admin User Management and department configuration:
- Create active Managers for target departments.
- Test Engineering-to-Finance support requests.
- Verify request creation and status.
- Verify Manager notifications.
- Verify review and allocation workflows.
- Verify audit logs.
- Test permission boundaries.
Phase 6: Organization-wide Activity & Audit
- Central activity timeline.
- User activity tracking.
- Administrative action history.
- Department-level activity.
- Advanced filtering and search.
- Audit reporting.
Phase 7: Analytics Foundation
- Organization dashboard.
- Task performance analytics.
- Department performance.
- Project progress metrics.
- Employee workload analytics.
- Support request analytics.
Phase 8: NexusOS Intelligence
- AI-powered operational insights.
- Workload forecasting.
- Deadline risk detection.
- Bottleneck identification.
- Intelligent recommendations.
- Predictive performance analytics.
Phase 9: Production Readiness
- Security assessment.
- Performance optimization.
- Database optimization.
- Automated testing.
- Backup and recovery.
- Deployment architecture.
- Monitoring and logging.
- Documentation.