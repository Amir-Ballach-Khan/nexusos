# NexusOS — Database Design Decisions

## 1. Purpose

This document explains the database design principles, normalization choices, relationships, and integrity decisions used in NexusOS.

The database is designed for an internal enterprise operations platform supporting users, departments, projects, tasks, approvals, cross-department collaboration, notifications, and audit history.

The current architecture uses PostgreSQL with SQLAlchemy models and Alembic migrations.

## 2. Normalization Strategy

The schema follows relational database normalization principles, with a design intended to reduce unnecessary duplication and maintain data consistency.

### First Normal Form (1NF)

The tables use individual columns for individual attributes rather than storing multiple values in a single field.

Examples:
- User identity information is stored in `users`.
- Department information is stored in `departments`.
- Role information is stored in `roles`.
- Task assignments are represented through individual rows in `task_assignees`.

This allows records to be queried and updated independently.

### Second Normal Form (2NF)

The design separates entities and uses relationship tables where appropriate.

The `task_assignees` table uses a composite primary key:

- `task_id`
- `user_id`

Assignment-specific attributes, such as status, progress, and assigned time, belong to the relationship rather than being duplicated in the task or user records.

### Third Normal Form (3NF)

Independent entities are stored separately to reduce transitive dependencies.

Examples:
- Role names and descriptions are maintained in `roles`, not repeated in every user record.
- Department names and descriptions are maintained in `departments`.
- User records reference roles and departments through foreign keys.
- Project records reference their manager and department rather than duplicating their details.

This makes changes to role and department information easier to maintain consistently.

## 3. Relationship Design

### Users, Roles, and Departments

- Each user references one role.
- A user may belong to one department.
- A role can be assigned to multiple users.
- A department can contain multiple users.

This supports centralized role and department management.

### Projects and Tasks

- A project may belong to a department.
- A project may have an assigned manager.
- A project can contain multiple tasks.
- Each task belongs to a project.
- A task records the user who created it.

This separates project-level organization from individual task execution.

### Many-to-Many Task Assignments

The `task_assignees` table represents the many-to-many relationship between tasks and users.

A task can have multiple assigned employees, and an employee can work on multiple tasks.

The composite primary key prevents the same user from being assigned to the same task more than once.

## 4. Separate Cross-Department Workflow

NexusOS uses a separate workflow for requesting assistance from another department.

The following tables support this process:

- `department_work_requests`
- `department_work_request_assignees`
- `department_work_request_clarifications`

These tables are deliberately separate from the normal project and task assignment relationship.

### Why separate assignment records?

Cross-department support employees should not automatically become members of the original project's task team.

Keeping support allocations separate helps preserve project-team visibility and allows the platform to manage external departmental assistance independently.

### Workflow history

Clarification messages are stored separately so questions and responses remain available as workflow history.

Support requests also retain their review and allocation information.

## 5. Submission and Approval History

The `task_submissions` table stores task submissions independently from the task itself.

Each submission has a submission number associated with its task.

The unique constraint on `(task_id, submission_number)` prevents duplicate submission numbers for the same task.

The `approvals` table references submissions rather than storing approval decisions directly on the task.

This design supports multiple submission and review cycles while preserving earlier decisions.

## 6. Notifications and Audit Logs

### Notifications

The `notifications` table stores user-specific messages and read status.

This keeps notification history separate from the business records that generate notifications.

### Audit Logs

The `audit_logs` table records system actions with information such as:

- User responsible for the action, where available.
- Action name.
- Entity type and entity identifier.
- Additional details.
- IP address, where available.
- Creation timestamp.

The `details` field uses PostgreSQL JSON to support additional structured information without requiring a new database column for every possible event attribute.

## 7. Data Integrity

The schema uses primary keys, foreign keys, unique constraints, and indexes to support data integrity.

Important examples include:

- Unique role names.
- Unique department names.
- Unique user email addresses.
- Unique task submission numbers within each task.
- Unique support allocation per employee and request.
- Foreign-key relationships between dependent records.

Application-level authorization and validation complement database constraints. Database relationships alone do not enforce all business permissions.

## 8. Indexing Strategy

Indexes support primary-key lookups, unique-value enforcement, and selected relationship or filtering operations.

Existing indexes should be reviewed as query patterns and data volumes evolve.

Potential future optimization should be based on actual query plans and measured performance rather than adding indexes indiscriminately.

## 9. Design Trade-offs

| Decision | Reason |
|---|---|
| Modular relational schema | Keeps business entities organized and maintainable |
| Separate roles and departments | Avoids repeating organizational information |
| Junction table for task assignments | Supports multiple employees per task |
| Separate cross-department allocations | Preserves normal project-team boundaries |
| Separate submissions and approvals | Retains review history |
| Separate clarification records | Preserves workflow communication |
| JSON audit details | Supports flexible event metadata |
| PostgreSQL | Provides relational integrity and structured data support |

## 10. Future Considerations

The following areas can be evaluated as NexusOS evolves:

- Additional composite indexes based on measured query performance.
- Data-retention and archival policies.
- More detailed audit-event standards.
- Database backup and recovery procedures.
- Fine-grained permission policies.
- Multi-tenant data isolation if the product later evolves into a SaaS platform.

These are future considerations and are not claims that the current implementation already provides them.

---

**Document status:** Initial database design documentation
**Database:** PostgreSQL
**ORM:** SQLAlchemy
**Migration management:** Alembic