# ER overview
```mermaid
erDiagram
 USER ||--o| SELLER_PROFILE : has
 USER ||--o| BUYER_PROFILE : has
 CATEGORY ||--o{ PRODUCT : contains
 PRODUCT ||--o{ BUYING_GROUP : requested_for
 BUYING_GROUP ||--o{ GROUP_MEMBER : includes
 USER ||--o{ GROUP_MEMBER : joins
 BUYING_GROUP ||--o{ SELLER_INVITATION : invites
 SELLER_PROFILE ||--o{ SELLER_INVITATION : receives
 SELLER_INVITATION ||--o| QUOTATION : receives
 QUOTATION ||--o{ QUOTATION_TIER : defines
 BUYING_GROUP ||--o{ GROUP_OFFER : publishes
 QUOTATION ||--o{ GROUP_OFFER : source
 GROUP_OFFER ||--o{ OFFER_RESPONSE : receives
 USER ||--o{ OFFER_RESPONSE : responds
 OFFER_RESPONSE ||--o| PURCHASE : may_create
 USER ||--o{ NOTIFICATION : receives
```
