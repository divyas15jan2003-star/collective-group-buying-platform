# Release notes — COLLECTIVE group management hardening

This release retains the existing buyer, seller, admin, catalogue, group, invitation, quotation, offer, purchase, notification and dashboard workflows.

Added/hardened:
- Case-insensitive group name uniqueness at serializer and PostgreSQL constraint levels.
- Group name whitespace normalization and clear field-level duplicate errors in the buyer UI.
- Configurable maximum group size (default 50; API ceiling 500).
- Database constraint that target count cannot exceed maximum count.
- Transaction-locked join operation with membership cap enforcement.
- Creator is automatically enrolled as first member.
- Buyer-only join/leave operations; membership locks once negotiation starts.
- Owner/admin authorization for editing and cancelling a group.
- Group indexes for city/status and product/status discovery.
- API throttling defaults and environment-driven secure cookie/HTTPS settings.
- Production-oriented Gunicorn and static frontend Dockerfiles plus a production Compose template.
- Backend tests for uniqueness, creator membership, group limits and repeated joins.

Validation performed while packaging:
- Python source syntax compilation passed.
- Docker Compose YAML parsing passed.
- Full Django test suite, frontend TypeScript build, Docker image build and end-to-end browser tests were not run in this packaging environment.

## Buyer group creation update – 2026-12-15
- Reworked the buyer group-creation form into category → product type → brand selection, with optional model/variant.
- Added India State/UT → District → Taluk/Tehsil/Mandal cascading selectors using LGD codes from a community-maintained mirror of the Ministry of Panchayati Raj's Local Government Directory.
- Added exact-match detection for product/model and administrative location. An available matching group is returned for the buyer to join; a full matching group does not prevent creation of another group.
- Preserved the existing buyer group creation endpoint for clients still sending an existing Product ID.
- Added an idempotent PostgreSQL `repair_group_schema` management command for the known release-candidate schema drift.
- Added focused backend tests for the new group creation and duplicate/full-group behavior. Runtime test execution and frontend production build still need to be run in the user's Docker environment.
