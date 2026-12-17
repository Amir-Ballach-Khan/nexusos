
"""add task history and assignment lifecycle

Revision ID: 14d86dec3d0e
Revises: f95b5501c882
Create Date: 2026-12-16 10:56:17.629918
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "14d86dec3d0e"
down_revision: Union[str, Sequence[str], None] = "f95b5501c882"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --------------------------------------------------
    # 1. ASSIGNMENT ID: ADD AND BACKFILL
    # --------------------------------------------------

    op.add_column(
        "task_assignees",
        sa.Column("id", sa.Integer(), nullable=True),
    )

    op.execute("CREATE SEQUENCE task_assignees_id_seq")

    op.execute(
        """
        ALTER TABLE task_assignees
        ALTER COLUMN id
        SET DEFAULT nextval('task_assignees_id_seq'::regclass)
        """
    )

    op.execute(
        """
        UPDATE task_assignees
        SET id = nextval('task_assignees_id_seq'::regclass)
        WHERE id IS NULL
        """
    )

    op.execute(
        """
        ALTER SEQUENCE task_assignees_id_seq
        OWNED BY task_assignees.id
        """
    )

    op.alter_column(
        "task_assignees",
        "id",
        existing_type=sa.Integer(),
        nullable=False,
    )

    # --------------------------------------------------
    # 2. CHANGE THE PRIMARY KEY
    # --------------------------------------------------

    op.drop_constraint(
        "task_assignees_pkey",
        "task_assignees",
        type_="primary",
    )

    op.create_primary_key(
        "task_assignees_pkey",
        "task_assignees",
        ["id"],
    )

    # --------------------------------------------------
    # 3. ASSIGNMENT LIFECYCLE
    # --------------------------------------------------

    op.add_column(
        "task_assignees",
        sa.Column(
            "ended_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
    )

    op.create_index(
        "ix_task_assignees_task_id",
        "task_assignees",
        ["task_id"],
        unique=False,
    )

    op.create_index(
        "ix_task_assignees_user_id",
        "task_assignees",
        ["user_id"],
        unique=False,
    )

    op.create_index(
        "uq_task_assignees_active_task_user",
        "task_assignees",
        ["task_id", "user_id"],
        unique=True,
        postgresql_where=sa.text("status != 'removed'"),
    )

    # --------------------------------------------------
    # 4. TASK HISTORY TABLE
    # --------------------------------------------------

    op.create_table(
        "task_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("task_id", sa.Integer(), nullable=False),
        sa.Column("actor_id", sa.Integer(), nullable=True),
        sa.Column("action", sa.String(length=100), nullable=False),
        sa.Column("before_data", sa.JSON(), nullable=True),
        sa.Column("after_data", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["actor_id"],
            ["users.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["task_id"],
            ["tasks.id"],
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        "ix_task_history_actor_id",
        "task_history",
        ["actor_id"],
        unique=False,
    )

    op.create_index(
        "ix_task_history_created_at",
        "task_history",
        ["created_at"],
        unique=False,
    )

    op.create_index(
        "ix_task_history_task_created",
        "task_history",
        ["task_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    # Refuse downgrade if it would destroy history or make
    # the old composite primary key impossible to restore.

    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM task_history) THEN
                RAISE EXCEPTION
                    'Downgrade blocked: task_history contains records.';
            END IF;

            IF EXISTS (
                SELECT 1
                FROM task_assignees
                GROUP BY task_id, user_id
                HAVING COUNT(*) > 1
            ) THEN
                RAISE EXCEPTION
                    'Downgrade blocked: duplicate task/user assignments exist.';
            END IF;
        END
        $$;
        """
    )

    # --------------------------------------------------
    # 1. REMOVE TASK HISTORY
    # --------------------------------------------------

    op.drop_index(
        "ix_task_history_task_created",
        table_name="task_history",
    )

    op.drop_index(
        "ix_task_history_created_at",
        table_name="task_history",
    )

    op.drop_index(
        "ix_task_history_actor_id",
        table_name="task_history",
    )

    op.drop_table("task_history")

    # --------------------------------------------------
    # 2. REMOVE ASSIGNMENT LIFECYCLE INDEXES
    # --------------------------------------------------

    op.drop_index(
        "uq_task_assignees_active_task_user",
        table_name="task_assignees",
        postgresql_where=sa.text("status != 'removed'"),
    )

    op.drop_index(
        "ix_task_assignees_user_id",
        table_name="task_assignees",
    )

    op.drop_index(
        "ix_task_assignees_task_id",
        table_name="task_assignees",
    )

    op.drop_column("task_assignees", "ended_at")

    # --------------------------------------------------
    # 3. RESTORE ORIGINAL PRIMARY KEY
    # --------------------------------------------------

    op.drop_constraint(
        "task_assignees_pkey",
        "task_assignees",
        type_="primary",
    )

    op.drop_column("task_assignees", "id")

    op.create_primary_key(
        "task_assignees_pkey",
        "task_assignees",
        ["task_id", "user_id"],
    )
