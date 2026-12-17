# Buyer Group Creation – Category, Brand and Location

## Buyer flow

1. Buyer chooses a product category.
2. The product-type list is filtered by category.
3. The brand list is filtered by product type.
4. Buyer may optionally enter a model or variant.
5. Buyer selects State/UT, District, then Taluk/Tehsil/Mandal.
6. Buyer enters group name, target, maximum size, deadline and requirements.
7. Backend checks for an active group with the same catalog product, model/variant and LGD location codes.
8. If a matching group still has capacity, the API returns its ID and summary so the UI can direct the buyer to it.
9. If every exact-match group is full, the new group is allowed. Its display name is made unique with a Group 2 / Group 3 suffix when necessary.
10. Creator is automatically added as the first group member, preserving the existing behavior.

## Product taxonomy

The launch taxonomy is curated in `frontend/src/productTaxonomy.ts`. It includes Electronics, Automobiles, Home & Living, Fashion & Lifestyle, Sports & Fitness, Office & Technology, Building & Construction, Agriculture & Garden and Other. Each category has product types and a curated initial brand list. This is a starter catalogue, not a claim that every manufacturer or product variant in India is included. Extend it as the catalogue expands.

The backend creates/reuses a Product catalogue record for the selected category + brand + product type. The optional model/variant and selected administrative location are stored in the group's requirements JSON.

## India location hierarchy

The cascading selectors use the LGD-derived API documented at:

- https://github.com/shrinivas-sn/india-lgd-index-api
- API origin: `https://india-lgd-index-api.vercel.app/v1`
- States: `/states`
- Districts: `/districts?state={LGD state code}`
- Sub-districts: `/subdistricts?district={LGD district code}`

The source repository describes its data as derived from the Government of India's Local Government Directory (LGD), maintained by the Ministry of Panchayati Raj. The API is a community-maintained mirror, not an official Government of India service. Its documentation describes 36 States/UTs, 784 districts and 7,092 sub-districts, and publishes an upstream source date in its response metadata. It applies a per-client request limit, so avoid unnecessary repeated calls. Verify any disputed or newly reorganized boundary against https://lgdirectory.gov.in/.

Set `VITE_LOCATION_API_URL` at build time to use an internally hosted mirror. For production, mirror and periodically refresh the LGD state, district and sub-district data into infrastructure controlled by COLLECTIVE rather than making the public third-party API a runtime dependency. The frontend adapter is in `frontend/src/indiaLocations.ts`.

## Duplicate-group policy

An active group is considered a match when product category/type/brand, optional model/variant, and the LGD state, district and taluk codes match exactly. A matching group with available capacity is suggested to the buyer. A matching group at maximum capacity does not block creation of another group.

The check is repeated inside the database transaction. Group creation locks the selected category row while checking/creating the catalogue product and group, reducing race conditions between concurrent requests. Capacity and membership rules remain enforced by the existing group endpoints.

## Migration note

This update adds no new database columns; product selection reuses the existing Product model and location/product details are stored in the existing BuyingGroup `requirements` JSON field. The existing `0001_initial.py` generated in the user's local working copy should be retained when overlaying this ZIP. If starting from a clean extraction, let the development Compose startup generate the initial migration before running `migrate`. For a production release, generate/review/commit migrations in development and run migrations as a controlled deployment step.
