
# NexusOS — Database Schema Reference

## 1. Database Overview

| Property | Value |
|---|---|
| Database engine | PostgreSQL 18 |
| Database name inspected | nexusos_test |
| ORM | SQLAlchemy |
| Migration tool | Alembic |
| Application tables | 13 |
| Migration metadata tables | 1 |
| Total tables | 14 |
| Schema | public |

This document describes the database structure observed in the
migrated PostgreSQL test database.

## 2. Identity and Organization

### 2.1 roles

Stores application role definitions.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| name | varchar | No | Unique |
| description | varchar | Yes | |

Unique constraint: `roles_name_key`.

### 2.2 departments

Stores organizational departments.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| name | varchar | No | Unique |
| description | varchar | Yes | |

Unique constraint: `departments_name_key`.

### 2.3 users

Stores employee and system user accounts.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| full_name | varchar | No | |
| email | varchar | No | Unique |
| hashed_password | varchar | No | |
| is_active | boolean | No | |
| role_id | integer | No | FK → roles.id |
| department_id | integer | Yes | FK → departments.id |

Unique index: `ix_users_email`.

Passwords are stored as password hashes, not plaintext values.

## 3. Project and Task Management

### 3.1 projects

Stores organizational projects.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| name | varchar | No | |
| description | text | Yes | |
| status | varchar | No | |
| department_id | integer | Yes | FK → departments.id |
| manager_id | integer | Yes | FK → users.id |
| start_date | date | Yes | |
| due_date | date | Yes | |
| created_at | timestamptz | No | |
| updated_at | timestamptz | No | |

### 3.2 tasks

Stores project tasks.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| title | varchar | No | |
| description | text | Yes | |
| status | varchar | No | |
| priority | varchar | No | |
| project_id | integer | No | FK → projects.id |
| created_by | integer | No | FK → users.id |
| due_date | date | Yes | |
| created_at | timestamptz | No | |
| updated_at | timestamptz | No | |

### 3.3 task_assignees

Junction table connecting tasks and assigned users.

| Column | Type | Nullable | Key |
|---|---|---|---|
| task_id | integer | No | Composite PK, FK → tasks.id |
| user_id | integer | No | Composite PK, FK → users.id |
| status | varchar | No | |
| progress | integer | No | |
| assigned_at | timestamptz | No | |

Composite primary key: `(task_id, user_id)`.

This implements a many-to-many relationship between tasks and users.

## 4. Task Submission and Approval

### 4.1 task_submissions

Stores task submission records.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| task_id | integer | No | FK → tasks.id |
| submitted_by | integer | No | FK → users.id |
| submission_number | integer | No | |
| submission_notes | text | Yes | |
| submitted_at | timestamptz | No | |

Unique constraint: `(task_id, submission_number)`.

### 4.2 approvals

Stores review and approval decisions.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| submission_id | integer | No | FK → task_submissions.id |
| reviewer_id | integer | No | FK → users.id |
| status | varchar | No | |
| comments | text | Yes | |
| decision_at | timestamptz | No | |

## 5. Cross-Department Collaboration

### 5.1 department_work_requests

Stores requests for support from another department.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| task_id | integer | No | FK → tasks.id |
| requested_by | integer | No | FK → users.id |
| target_department_id | integer | No | FK → departments.id |
| status | varchar | No | |
| request_notes | text | Yes | |
| reviewed_by | integer | Yes | FK → users.id |
| review_comments | text | Yes | |
| reviewed_at | timestamptz | Yes | |
| created_at | timestamptz | No | |
| updated_at | timestamptz | No | |
| required_skills | text | Yes | |
| priority | varchar | No | |
| requested_deadline | date | Yes | |

### 5.2 department_work_request_assignees

Stores employee allocations against support requests.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| request_id | integer | No | FK → department_work_requests.id |
| employee_id | integer | No | FK → users.id |
| assigned_by | integer | No | FK → users.id |
| status | varchar | No | |
| progress | integer | No | |
| assigned_at | timestamptz | No | |
| updated_at | timestamptz | No | |

Unique constraint: `(request_id, employee_id)`.

### 5.3 department_work_request_clarifications

Stores questions and responses associated with support requests.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| request_id | integer | No | FK → department_work_requests.id |
| sender_id | integer | No | FK → users.id |
| message | text | No | |
| message_type | varchar | No | |
| created_at | timestamptz | No | |

Messages are retained as separate records to preserve clarification history.

## 6. System Operations

### 6.1 notifications

Stores notifications for individual users.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| user_id | integer | No | FK → users.id |
| title | varchar | No | |
| message | text | No | |
| type | varchar | No | |
| is_read | boolean | No | |
| created_at | timestamptz | No | |
| read_at | timestamptz | Yes | |

### 6.2 audit_logs

Stores records of system operations.

| Column | Type | Nullable | Key |
|---|---|---|---|
| id | integer | No | PK |
| user_id | integer | Yes | FK → users.id |
| action | varchar | No | |
| entity_type | varchar | No | |
| entity_id | varchar | Yes | |
| details | json | Yes | |
| ip_address | varchar | Yes | |
| created_at | timestamptz | No | |

The nullable user reference allows audit records without an associated
user account.

## 7. Migration Metadata

### alembic_version

Maintained by Alembic to track the currently applied migration.

| Column | Type | Nullable | Key |
|---|---|---|---|
| version_num | varchar | No | PK |

This is an infrastructure table rather than a business entity.

## 8. Important Constraints and Indexes

### Primary keys

Every application table has a primary key, except `task_assignees`,
which uses a composite primary key:

- `task_assignees(task_id, user_id)`

### Unique constraints

The inspected database includes:

- `roles.name`
- `departments.name`
- `users.email`
- `task_submissions(task_id, submission_number)`
- `department_work_request_assignees(request_id, employee_id)`

### Foreign keys

Foreign keys enforce relationships between users, roles, departments,
projects, tasks, submissions, approvals, support requests, assignments,
clarifications, notifications, and audit records.

### Additional indexes

Indexes are present on selected identifiers and frequently used
lookup columns, including:

- User email and identifiers
- Project and task identifiers
- Support request status, requester, target department and task
- Support assignment employee, request and allocator
- Clarification request and sender
- Notification user
- Audit user and creation timestamp

## 9. Data Types and Conventions

- `integer`: Entity identifiers and numeric values.
- `varchar`: Names, statuses, email addresses and short text.
- `text`: Longer descriptions, messages and notes.
- `boolean`: Binary states.
- `date`: Calendar dates.
- `timestamp with time zone`: Time-aware event timestamps.
- `json`: Structured audit details.

## 10. Schema Accuracy and Maintenance

This reference is based on the migrated PostgreSQL test database
inspected during December 2026.

Whenever a database migration changes a table, column, constraint,
relationship or index, this document should be reviewed and updated.

Alembic migrations remain the authoritative mechanism for applying
database schema changes.
