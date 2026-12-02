
# NexusOS — Entity Relationship Diagram

## 1. Overview

NexusOS uses a relational PostgreSQL database to manage organizational
structures, users, projects, tasks, approvals, cross-department
collaboration, notifications, and audit records.

The ERD below represents the foreign-key relationships retrieved from
the migrated `nexusos_test` PostgreSQL database.

The `alembic_version` table is excluded because it is migration metadata,
not an application entity.

## 2. Entity Relationship Diagram

```mermaid
erDiagram

    ROLES ||--o{ USERS : assigns
    DEPARTMENTS o|--o{ USERS : organizes

    DEPARTMENTS o|--o{ PROJECTS : owns
    USERS o|--o{ PROJECTS : manages

    PROJECTS ||--o{ TASKS : contains
    USERS ||--o{ TASKS : creates

    TASKS ||--o{ TASK_ASSIGNEES : has
    USERS ||--o{ TASK_ASSIGNEES : receives

    TASKS ||--o{ TASK_SUBMISSIONS : receives
    USERS ||--o{ TASK_SUBMISSIONS : submits

    TASK_SUBMISSIONS ||--o{ APPROVALS : has
    USERS ||--o{ APPROVALS : reviews

    TASKS ||--o{ DEPARTMENT_WORK_REQUESTS : supports
    USERS ||--o{ DEPARTMENT_WORK_REQUESTS : requests
    DEPARTMENTS ||--o{ DEPARTMENT_WORK_REQUESTS : receives
    USERS o|--o{ DEPARTMENT_WORK_REQUESTS : reviews

    DEPARTMENT_WORK_REQUESTS ||--o{ DEPARTMENT_WORK_REQUEST_ASSIGNEES : allocates
    USERS ||--o{ DEPARTMENT_WORK_REQUEST_ASSIGNEES : assigned_employee
    USERS ||--o{ DEPARTMENT_WORK_REQUEST_ASSIGNEES : assigned_by

    DEPARTMENT_WORK_REQUESTS ||--o{ DEPARTMENT_WORK_REQUEST_CLARIFICATIONS : contains
    USERS ||--o{ DEPARTMENT_WORK_REQUEST_CLARIFICATIONS : sends

    USERS ||--o{ NOTIFICATIONS : receives
    USERS o|--o{ AUDIT_LOGS : generates

    ROLES {
        int id PK
        varchar name UK
        varchar description
    }

    DEPARTMENTS {
        int id PK
        varchar name UK
        varchar description
    }

    USERS {
        int id PK
        varchar full_name
        varchar email UK
        varchar hashed_password
        boolean is_active
        int role_id FK
        int department_id FK
    }

    PROJECTS {
        int id PK
        varchar name
        text description
        varchar status
        int department_id FK
        int manager_id FK
        date start_date
        date due_date
    }

    TASKS {
        int id PK
        varchar title
        text description
        varchar status
        varchar priority
        int project_id FK
        int created_by FK
        date due_date
    }

    TASK_ASSIGNEES {
        int task_id PK, FK
        int user_id PK, FK
        varchar status
        int progress
    }

    TASK_SUBMISSIONS {
        int id PK
        int task_id FK
        int submitted_by FK
        int submission_number
        text submission_notes
    }

    APPROVALS {
        int id PK
        int submission_id FK
        int reviewer_id FK
        varchar status
        text comments
    }

    DEPARTMENT_WORK_REQUESTS {
        int id PK
        int task_id FK
        int requested_by FK
        int target_department_id FK
        varchar status
        text request_notes
        int reviewed_by FK
        text review_comments
        text required_skills
        varchar priority
        date requested_deadline
    }

    DEPARTMENT_WORK_REQUEST_ASSIGNEES {
        int id PK
        int request_id FK
        int employee_id FK
        int assigned_by FK
        varchar status
        int progress
    }

    DEPARTMENT_WORK_REQUEST_CLARIFICATIONS {
        int id PK
        int request_id FK
        int sender_id FK
        text message
        varchar message_type
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        varchar title
        text message
        varchar type
        boolean is_read
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        json details
        varchar ip_address
    }
```

## 3. Relationship Design

### Identity and Organization

- Each user references one role.
- A user may belong to zero or one department.
- A department may contain multiple users.
- A project may optionally belong to a department.
- A project may optionally reference a manager.

### Project and Task Management

- A project contains tasks.
- Each task belongs to one project.
- Each task references its creator.
- Users and tasks have a many-to-many assignment relationship
  through `task_assignees`.

### Task Submission and Approval

- A task may have multiple submissions.
- Each submission references its submitting user.
- A submission may have multiple approval records.
- Each approval references its reviewer.

### Cross-Department Collaboration

- A support request references an existing task.
- Each request has a requesting user and target department.
- A request may have a reviewing user.
- A request can allocate multiple employees through
  `department_work_request_assignees`.
- Each clarification belongs to one request and one sender.

### Notifications and Audit Logging

- Notifications belong to individual users.
- Audit records may reference a user, but `user_id` is nullable.

## 4. Important Design Distinction

NexusOS maintains two separate assignment mechanisms:

1. `task_assignees`: Normal task assignments within project management.
2. `department_work_request_assignees`: Employee allocations made
   through cross-department support requests.

These mechanisms are deliberately separate to preserve the
privacy boundaries between the original project team and
employees supporting that project from another department.

## 5. Database Metadata

The inspected PostgreSQL database contains:

- 13 application tables.
- 1 Alembic metadata table.
- 95 application and metadata columns.
- Primary and foreign-key constraints.
- Unique indexes and operational indexes.

The diagram is based on the migrated `nexusos_test` database.
