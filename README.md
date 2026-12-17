# COLLECTIVE — Buy Together. Save Together.

COLLECTIVE is a group-buying marketplace reference implementation. Buyers create demand groups and join them; verified sellers receive invitations and submit structured quotations; administrators review quotations and publish offers; each buyer makes an independent decision.

> **Release status: pre-production / deployment candidate, not certified production-ready.** This ZIP preserves the existing MVP workflows and adds group policy, uniqueness, authorization, and deployment foundations. It has not been penetration-tested or run against your specific Windows/Docker database in this environment. Real production launch still requires the checklist below.

## Stack
- Frontend: React 18, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, Lucide React, Recharts.
- Backend: Python 3.12, Django 5.1, Django REST Framework, SimpleJWT, PostgreSQL, Redis, Celery, drf-spectacular.
- Local runtime: Docker Compose.

## Quick start (Windows PowerShell)
1. Install and start Docker Desktop.
2. Extract the ZIP into a new folder.
3. Copy `.env.example` to `.env`.
4. Run `docker compose up --build -d`.
5. Check `docker compose ps`.
6. Check backend startup with `docker compose logs --tail=100 backend`.
7. Seed local sample data: `docker compose exec backend python manage.py seed_demo_data`.
8. Open `http://localhost:5173`.

Demo accounts (all use `CollectiveDemo!2026`):
- Admin: `admin`
- Buyer: `buyer`
- Seller: `seller`

Demo credentials are for local development only. Never deploy seeded demo accounts.

## Main workflow
1. Buyer registers and chooses a category → product type → brand (with optional model/variant).
2. Buyer selects State/UT → District → Taluk/Tehsil/Mandal and submits a group request.
3. The backend checks exact product + location matches. An available matching group is suggested; if all exact matches are full, a new group is allowed.
4. Group creator is automatically added as its first member.
5. Other buyers discover and join the group.
6. Admin verifies seller profiles and invites selected sellers.
7. Invited sellers submit itemised quotations.
8. Admin reviews and approves a quotation, then publishes an offer.
9. Group members independently accept or reject the offer.
10. Accepted responses create purchase-tracking records. The platform does not collect purchase payments.

## Group rules added in this release
- Group names are normalized for whitespace and validated case-insensitively.
- PostgreSQL enforces a case-insensitive unique group-name constraint.
- Target size must be at least 2 and cannot exceed the configured maximum.
- Maximum group size defaults to 50 and is capped at 500 by API validation.
- Group creator is added as the first member.
- Only buyers can create or join groups.
- Joining is serialized with a database row lock and checks the maximum membership count.
- Buyers may leave while a group is FORMING, except the creator cannot leave without cancellation/ownership transfer.
- Membership is locked once the group leaves FORMING.
- Only the owner or an administrator can edit/cancel a group while it is FORMING.
- Sellers cannot create or join buyer groups.
- Legacy group-name uniqueness remains enforced case-insensitively. The buyer wizard assigns a unique display suffix when a new group is legitimately created because an exact-match group is full.
- New buyer group creation uses a category → product type → brand cascade and India State/UT → District → Taluk/Tehsil/Mandal selectors.
- Exact product/model and LGD location matches are suggested when the existing group still has capacity; full matching groups do not block a new group.

## Important database migration note
The local Compose command runs `makemigrations core`, `migrate`, and the idempotent `repair_group_schema` check at startup. The repair command addresses the known earlier release-candidate database drift where `maximum_count` and `updated_at` were missing even though `core.0001_initial` was recorded as applied. It also checks the expected group indexes and constraints. For a controlled production release, generate migration files in development, review and commit them, and run `migrate` as a one-off deployment step. Do not rely on automatic `makemigrations` in a production release pipeline.

If an existing database already contains duplicate group names that differ only by case, the new unique constraint migration will fail. Resolve duplicates before applying it. Do not run `docker compose down -v` unless you intentionally want to delete the local PostgreSQL data volume.

## Local verification
- `docker compose ps`
- `docker compose logs --tail=100 backend`
- `docker compose exec backend python manage.py check`
- `docker compose exec backend python manage.py test`
- `docker compose exec frontend npm run build`

## Production deployment template
A production-oriented Compose template is provided as `docker-compose.production.yml`, with a static Nginx-served frontend and Gunicorn backend. It is a starting point, not a turnkey hosted deployment.

1. Copy `.env.production.example` to `.env.production`.
2. Replace every placeholder with strong unique values. Use a long random `SECRET_KEY`, database password, and Redis password. Avoid special characters in Redis password unless URL-encoded.
3. Point `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` to your real domain.
4. Put the service behind a TLS-terminating load balancer/reverse proxy and confirm HTTPS before enabling HSTS.
5. Run with Compose interpolation from the production env file:
   `docker compose --env-file .env.production -f docker-compose.production.yml up --build -d`
6. Configure backups, monitoring, alerting, log retention, vulnerability scanning, and a rollback plan.

Before production, generate and commit migrations and change the production backend startup command to run only `migrate` followed by Gunicorn. Use a managed PostgreSQL/Redis service where appropriate, restrict database and Redis network access, and do not expose either port publicly.

## Production readiness work still required
- Independently review and commit all Django migrations; verify clean install and upgrade paths.
- Configure a real email/SMS provider and implement email/phone verification, password reset, and account recovery.
- Add robust seller KYC/business-document review and fraud/abuse operations.
- Add privacy policy, terms, consent, retention/deletion, grievance and jurisdictional legal review.
- Add payment integration only if the business model requires it; this implementation does not process payments.
- Add audit trails for all administrative actions, structured application logging, error monitoring, metrics, backups and restore drills.
- Add CI pipelines, dependency/security scans, load tests, penetration testing and disaster recovery exercises.
- Review API rate limits, JWT refresh rotation/revocation, password policy, CORS/CSRF, TLS, secrets management and account lockout policies.
- Add operational handling for expired groups, scheduled reminders, seller response SLAs and dispute workflows.
- Validate all critical journeys with automated browser tests and real staging infrastructure.

## Architecture
See `project-architecture.md`, `docs/erd.md` and `docs/buyer-group-creation.md` for the new buyer group creation flow and location data source.

## Buyer group wizard update
The buyer wizard now uses a curated category/product-type/brand taxonomy in `frontend/src/productTaxonomy.ts` and cascading India administrative selectors in `frontend/src/indiaLocations.ts`. Location options are served by a community-maintained LGD data mirror, derived from the Ministry of Panchayati Raj's Local Government Directory. See `docs/buyer-group-creation.md` for endpoints, exact-match behavior, attribution and production recommendations. For production, host a controlled LGD mirror and set `VITE_LOCATION_API_URL` at frontend build time instead of relying on a third-party public endpoint.
