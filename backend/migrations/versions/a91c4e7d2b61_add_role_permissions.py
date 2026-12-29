"""Add role-based permission management.

Revision ID: a91c4e7d2b61
Revises: 76d5dbc7b7ba
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a91c4e7d2b61"
down_revision: Union[str, Sequence[str], None] = "76d5dbc7b7ba"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


PERMISSIONS = [
    {
        "key": "users.view",
        "name": "View users",
        "description": "View organizational user records.",
    },
    {
        "key": "users.create",
        "name": "Create users",
        "description": "Create new organizational accounts.",
    },
    {
        "key": "users.update",
        "name": "Update users",
        "description": "Edit user profiles and assignments.",
    },
    {
        "key": "users.deactivate",
        "name": "Manage account status",
        "description": "Activate or deactivate user accounts.",
    },
    {
        "key": "roles.view",
        "name": "View roles",
        "description": "View available organizational roles.",
    },
    {
        "key": "roles.manage_permissions",
        "name": "Manage role permissions",
        "description": "Assign permissions to organizational roles.",
    },
    {
        "key": "departments.view",
        "name": "View departments",
        "description": "View organizational departments.",
    },
    {
        "key": "departments.manage",
        "name": "Manage departments",
        "description": "Create and update departments.",
    },
]


def upgrade() -> None:
    op.create_table(
        "permissions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("key", sa.String(length=100), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=True),
        sa.UniqueConstraint("key", name="uq_permissions_key"),
    )

    op.create_index(
        "ix_permissions_id",
        "permissions",
        ["id"],
        unique=False,
    )

    op.create_index(
        "ix_permissions_key",
        "permissions",
        ["key"],
        unique=True,
    )

    op.create_table(
        "role_permissions",
        sa.Column("role_id", sa.Integer(), nullable=False),
        sa.Column("permission_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["role_id"],
            ["roles.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["permission_id"],
            ["permissions.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint(
            "role_id",
            "permission_id",
            name="pk_role_permissions",
        ),
    )

    permissions_table = sa.table(
        "permissions",
        sa.column("key", sa.String()),
        sa.column("name", sa.String()),
        sa.column("description", sa.String()),
    )

    op.bulk_insert(permissions_table, PERMISSIONS)

    # Grant the initial permissions to the existing Admin role.
    op.execute(
        sa.text(
            """
            INSERT INTO role_permissions (role_id, permission_id)
            SELECT roles.id, permissions.id
            FROM roles
            CROSS JOIN permissions
            WHERE LOWER(roles.name) = 'admin'
            ON CONFLICT DO NOTHING
            """
        )
    )


def downgrade() -> None:
    op.drop_table("role_permissions")

    op.drop_index(
        "ix_permissions_key",
        table_name="permissions",
    )

    op.drop_index(
        "ix_permissions_id",
        table_name="permissions",
    )

    op.drop_table("permissions")