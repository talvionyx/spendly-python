"""Add monthly category budgets without modifying transactions."""
from alembic import op
import sqlalchemy as sa

revision = "20261129_0002"
down_revision = "20261128_0001"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "budgets",
        sa.Column("month", sa.Date(), nullable=False),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.PrimaryKeyConstraint("month", "category"),
        sa.UniqueConstraint("month", "category", name="uq_budgets_month_category"),
        sa.CheckConstraint("amount > 0", name="ck_budgets_amount_positive"),
        sa.CheckConstraint("category IN ('Food', 'Transport', 'Shopping', 'Housing', 'Entertainment', 'Bills', 'Other expense')", name="ck_budgets_category"),
    )


def downgrade():
    op.drop_table("budgets")
