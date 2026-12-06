from alembic import op
import sqlalchemy as sa

revision = 'e4b8d2f6a1c3'
down_revision = 'd7b3e9a1c5f2'
branch_labels = None
depends_on = None

def upgrade() -> None:
    with op.batch_alter_table('library_settings') as batch:
        batch.add_column(sa.Column('badge_options', sa.JSON(), nullable=True))
    with op.batch_alter_table('style_profile') as batch:
        batch.add_column(sa.Column('badge_options', sa.JSON(), nullable=True))

def downgrade() -> None:
    with op.batch_alter_table('style_profile') as batch:
        batch.drop_column('badge_options')
    with op.batch_alter_table('library_settings') as batch:
        batch.drop_column('badge_options')
