# Buying group name uniqueness

Group names are unique across the platform without regard to letter case. The API trims
leading/trailing whitespace and collapses repeated internal whitespace before checking.
Duplicate names return HTTP 400 with a `name` validation message. PostgreSQL also enforces
a case-insensitive unique constraint to prevent simultaneous requests from creating duplicates.

After updating an existing checkout, restart Compose so Django generates and applies the
new migration:

```powershell
docker compose up --build -d
docker compose logs -f backend
```

The existing database volume is preserved. If a database already contains duplicate group
names that differ only by case, resolve those records before the unique constraint migration.
