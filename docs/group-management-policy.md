# COLLECTIVE group management policy

## Roles
- Buyer: create groups, join/leave while forming, view offers for joined groups, respond independently.
- Seller: maintain a seller profile, receive invitations, submit quotations only for their own invitations.
- Admin: verify sellers, invite sellers, review quotations, publish offers, moderate platform activity.

## Group lifecycle
`FORMING -> NEGOTIATION -> OFFERS -> COMPLETED`; groups can also become `EXPIRED` or `CANCELLED`.
The API currently locks membership when a group leaves `FORMING`. Automatic deadline transition and notification scheduling require a scheduled Celery task and operational schedule before launch.

## Limits
- Minimum target: 2.
- Default maximum: 50.
- API hard ceiling: 500.
- A target must not exceed maximum.
- Category-specific caps can be introduced through admin-configurable policy data as volume and category risk become clear.

## Duplicate policy
Names are globally unique case-insensitively. This is intentionally stricter than uniqueness scoped to city/product so that buyers receive one clear platform-wide namespace. If product strategy later prefers scoped uniqueness, change both serializer validation and the database constraint together.

## Membership
- One membership per buyer per group is enforced by a database unique constraint.
- Creator is automatically enrolled as the first member.
- Group maximum is checked while locking the group row to reduce race conditions.
- Creator cannot leave while they remain owner; cancellation/ownership transfer is required.
- Membership changes are blocked after negotiation begins.

## Operational decisions still needed
Set formal email/phone verification policy, group extension policy, ownership transfer process, group cancellation rules after invitations/quotations, seller response deadlines, and dispute/refund handling before launch.
