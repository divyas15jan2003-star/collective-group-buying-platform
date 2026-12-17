from django.core.management.base import BaseCommand, CommandError
from django.db import connection


class Command(BaseCommand):
    help = (
        'Idempotently repairs the known legacy PostgreSQL BuyingGroup schema drift '
        '(maximum_count, updated_at, and release-candidate indexes/constraints).'
    )

    def handle(self, *args, **options):
        if connection.vendor != 'postgresql':
            self.stdout.write(self.style.WARNING('Schema repair is PostgreSQL-specific; skipped.'))
            return

        table = 'core_buyinggroup'
        with connection.cursor() as cursor:
            tables = connection.introspection.table_names(cursor)
            if table not in tables:
                self.stdout.write(self.style.WARNING(f'{table} does not exist yet; skipped.'))
                return
            columns = {
                column.name
                for column in connection.introspection.get_table_description(cursor, table)
            }
            if 'maximum_count' not in columns:
                cursor.execute(
                    'ALTER TABLE core_buyinggroup '
                    'ADD COLUMN maximum_count integer NOT NULL DEFAULT 50'
                )
                cursor.execute(
                    'ALTER TABLE core_buyinggroup ALTER COLUMN maximum_count DROP DEFAULT'
                )
                self.stdout.write('Added core_buyinggroup.maximum_count.')
            if 'updated_at' not in columns:
                cursor.execute(
                    'ALTER TABLE core_buyinggroup '
                    'ADD COLUMN updated_at timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP'
                )
                cursor.execute(
                    'ALTER TABLE core_buyinggroup ALTER COLUMN updated_at DROP DEFAULT'
                )
                self.stdout.write('Added core_buyinggroup.updated_at.')

            cursor.execute(
                "SELECT lower(name), COUNT(*) FROM core_buyinggroup "
                "GROUP BY lower(name) HAVING COUNT(*) > 1 LIMIT 1"
            )
            duplicate = cursor.fetchone()
            if duplicate:
                raise CommandError(
                    'Cannot create the case-insensitive group-name index: duplicate names exist. '
                    f'Normalize or rename duplicate group name {duplicate[0]!r} first.'
                )

            cursor.execute(
                'CREATE INDEX IF NOT EXISTS group_city_status_idx '
                'ON core_buyinggroup (city, status)'
            )
            cursor.execute(
                'CREATE INDEX IF NOT EXISTS group_product_status_idx '
                'ON core_buyinggroup (product_id, status)'
            )
            cursor.execute(
                'CREATE UNIQUE INDEX IF NOT EXISTS unique_buying_group_name_ci '
                'ON core_buyinggroup (LOWER(name))'
            )
            cursor.execute("""
                DO $$ BEGIN
                    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'group_target_lte_maximum') THEN
                        ALTER TABLE core_buyinggroup
                        ADD CONSTRAINT group_target_lte_maximum CHECK (target_count <= maximum_count);
                    END IF;
                    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'core_buyinggroup_maximum_count_check') THEN
                        ALTER TABLE core_buyinggroup
                        ADD CONSTRAINT core_buyinggroup_maximum_count_check CHECK (maximum_count >= 0);
                    END IF;
                END $$;
            """)
        self.stdout.write(self.style.SUCCESS('BuyingGroup schema check/repair completed.'))
