# Architecture

A modular monolith keeps transactional workflows consistent while leaving domain boundaries clear. React communicates with versioned REST APIs. Django owns authorization, validation and all business state. PostgreSQL is the system of record; Redis backs Celery and caching. Nginx config is supplied for a production-style reverse proxy.

## Trust boundaries
- Buyer data is not exposed to sellers by default; seller-facing group responses expose aggregate verified demand and non-identifying requirements.
- Only admins can approve/publish offers and verify sellers.
- Buyers can respond only for themselves. Acceptance does not accept on behalf of the group.
- Purchases are tracked as referrals/status records; platform does not collect full purchase payments.
- Financial totals are calculated/validated server-side from seller-submitted line items.

## Domain modules (MVP)
`core` contains identity, catalog, groups, seller invitations, quotations, offers, purchases and notifications. The model boundaries are separated and can be extracted into Django apps as the product grows. API endpoints are versioned under `/api/v1/`.

## Deployment topology
```mermaid
flowchart LR
  Browser --> Nginx
  Nginx --> React
  Nginx --> Django
  Django --> PostgreSQL
  Django --> Redis
  Redis --> Celery
  Celery --> PostgreSQL
```

## Important state transitions
- Group: FORMING → NEGOTIATION → OFFERS_PUBLISHED → COMPLETED/EXPIRED/CANCELLED.
- Invitation: INVITED → VIEWED/QUOTED/DECLINED/EXPIRED.
- Quotation: SUBMITTED → APPROVED/REJECTED/REVISION_REQUESTED → PUBLISHED (through offer).
- Buyer response: ACCEPTED/REJECTED/WITHDRAWN; independent per buyer.
- Purchase: LEAD → CONTACTED → CONFIRMED → COMPLETED or CANCELLED.
