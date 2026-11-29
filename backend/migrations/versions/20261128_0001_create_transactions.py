"""Create the Spendly transactions table."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20261128_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "transactions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=80), nullable=False),
        sa.Column("amount", sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column("type", sa.String(length=10), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("amount > 0", name="ck_transactions_amount_positive"),
        sa.CheckConstraint("length(trim(title)) > 0", name="ck_transactions_title_not_blank"),
        sa.CheckConstraint("length(title) <= 80", name="ck_transactions_title_max_length"),
        sa.CheckConstraint("type IN ('INCOME', 'EXPENSE')", name="transactiontype"),
        sa.CheckConstraint(
            "(type = 'INCOME' AND category IN ('Salary', 'Freelance', 'Investment', 'Other income')) "
            "OR (type = 'EXPENSE' AND category IN ('Food', 'Transport', 'Shopping', 'Housing', 'Entertainment', 'Bills', 'Other expense'))",
            name="ck_transactions_category_matches_type",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_transactions_date", "transactions", ["date"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_transactions_date", table_name="transactions")
    op.drop_table("transactions")
