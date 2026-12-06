from alembic import op
import sqlalchemy as sa

revision = 'f5c9a3e7b2d4'
down_revision = 'e4b8d2f6a1c3'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column('library_item', sa.Column('audience_rating', sa.Float(), nullable=True))

def downgrade() -> None:
    with op.batch_alter_table('library_item') as batch_op:
        batch_op.drop_column('audience_rating')
