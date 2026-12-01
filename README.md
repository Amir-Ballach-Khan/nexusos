
# NexusOS
### Enterprise Operations & Workforce Management Platform

NexusOS is an enterprise-oriented operations and workforce management platform designed to centralize organizational workflows, improve cross-department collaboration, and provide visibility into project execution and workforce activities.

The platform is being developed as a modular monolithic application with a Python REST API, PostgreSQL database, secure authentication, role-based access control, and a modern web interface.

## Core Capabilities

- **Authentication & Authorization:** JWT-based authentication, password hashing, and role-based access control.
- **Organizational Management:** Departments, employees, and organizational roles.
- **Project Management:** Project creation, ownership, deadlines, status management, and access restrictions.
- **Task Management:** Task assignment, submissions, and progress tracking foundations.
- **Cross-Department Collaboration:** Structured support requests between departments.
- **Workforce Allocation:** Assigning employees from receiving departments to approved support requests.
- **Clarification Workflow:** Questions and responses retained as request history.
- **Progress Monitoring:** Individual assignment updates and aggregate progress reporting.
- **Notifications:** Notifications for relevant workflow events.
- **Audit Logging:** Historical records of important operations and decisions.

## Technology Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Validation | Pydantic |
| Authentication | JWT, PyJWT |
| Password Security | Argon2, pwdlib |
| Testing | Pytest, HTTPX |
| Frontend (planned) | Next.js, React, TypeScript, Tailwind CSS |
| Version Control | Git, GitHub |

## Architecture

NexusOS follows a **modular monolithic architecture**.

The backend separates responsibilities into:
- API endpoints
- Business logic and services
- Database models
- Request and response schemas
- Core configuration and security
- Database migrations
- Automated tests

This structure supports maintainability and future expansion without introducing unnecessary microservice complexity.

## Current Development Status

### Implemented
- FastAPI backend foundation
- PostgreSQL database integration
- SQLAlchemy models and Alembic migrations
- JWT authentication and role-based access control
- Project management API
- Cross-department support request workflow
- Department-level request review and clarification
- Employee allocation and progress tracking
- Automatic request fulfilment
- Notifications and audit logging
- Backend automated test suite

**Latest recorded full regression:** 114 tests passed.

### Planned
- Next.js frontend
- Role-specific dashboards
- Frontend and backend integration
- End-to-end testing with Playwright
- Docker-based deployment
- Cloud infrastructure and deployment

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Amir-Ballach-Khan/nexusos.git
cd nexusos
```

### 2. Create a Python virtual environment

```bash
cd backend
python -m venv .venv
```

### 3. Activate the environment

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure environment variables

Create a local `.env` file in the backend directory.

Configure the required database connection settings and application secret. Never commit `.env` or production credentials to GitHub.

### 6. Run database migrations

```bash
alembic upgrade head
```

### 7. Start the development server

```bash
uvicorn app.main:app --reload
```

API documentation:

`http://127.0.0.1:8000/docs`

> A configured PostgreSQL database and valid environment variables are required before running the application.

## Engineering Principles

- Modular architecture
- Relational database design
- Separation of concerns
- Server-side authorization
- Data validation and integrity
- Transaction management
- Auditability
- Privacy-aware access control
- Automated regression testing

## Project Vision

NexusOS aims to provide a unified operational environment connecting departments, employees, projects, tasks, and business workflows through a secure and maintainable enterprise platform.
