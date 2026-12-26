# Google Sheet catalogue — how it works

The Google Sheet is the **single source of truth** for product text and prices.

## Sheet layout

One tab per main category (exact names):

`Electrical`, `Plumbing`, `Hardware`, `Sanitary`, `Berger Paints`, `Water Tanks`,
`Pipes & Fittings`, `Bathroom & Kitchen`, `Domestic Pumps`, `Tools & Adhesives`

Row 1 = headers (any order, case-insensitive):

| Column | What to put in it |
|---|---|
| `product_id` | **Required, unique across all tabs.** Never reuse an ID. e.g. `ELE-0001` |
| `name` | **Required.** Full product name |
| `category` | Sub-category shown as a filter, e.g. `Wires & Cables`, `Fans` |
| `brand` | e.g. `Havells` |
| `short_description` | One line for product cards |
| `long_description` | Full description (blank line = new paragraph) |
| `specifications` | One per line, or separated by `;` — `Label: Value` e.g. `Size: 1.5 sq.mm; Length: 90 m` |
| `applications` | One per line, or separated by `;` |
| `mrp` | Printed Maximum Retail Price (number). Shown struck-through. **Only approved customers and admins see it.** |
| `selling_price` | Your selling price (number) or text like `On request`. Shown prominently with `Save ₹X (Y%)` = (MRP − selling) ÷ MRP. An older single `price` column still works as the selling price. |
| `stock_status` | `In Stock`, `Made to Order`, `Out of Stock` (anything else = "Enquire for Availability") |
| `image_ref` | Photo web link(s), Google Drive share link(s) (file must be "Anyone with the link"), or a file name placed in `public/products/`. Several = separate with new lines. |
| `featured` | Optional: `TRUE` to show on the home page |

`Domestic Pumps` tab also: `phase` (1/3), `type` (Submersible/Monoblock), `hp`, `body_type` (SS or CI), `head_feet` (maximum head in **feet**),
`delivery_size` and `suction_size` (dropdown: 1, 1.25, 1.5, 2, 2.5, 3 inch), `delivery_range_feet_lpm`
(shown in the specifications table and compare page). Older names `delivery_pipe_size`, `suction_pipe_size` and `head_meters` still work (metres are converted to feet).

## Pump Selector

The **Pump Selector** page (`/pump-selector`) lists every product that has pump columns filled in (normally the *Domestic Pumps* tab).

- `phase`: `1` or `3`
- `type`: `Submersible` or `Monoblock`
- `hp`: a number such as `0.5`, `1`, `1.5`
- `body_type`: `SS` (Stainless Steel) or `CI` (Cast Iron) — gives the **Body type** filter
- `head_feet`: maximum head in **feet** (all water-head values on the site are in feet)
- `delivery_size`, `suction_size`: pick from the dropdown (`1 inch` … `3 inch`); suction applies to monoblock pumps only
- `delivery_range_feet_lpm`: the flow (litres per minute) the pump gives at different heads. Type it as
  `0-50:100; 50-75:90; 75-100:80` (0–50 ft = 100 LPM, 50–75 ft = 90 LPM, 75–100 ft = 80 LPM).
  JSON also works: `[{"range_start_feet":0,"range_end_feet":50,"lpm":100}]`.

**Delivery-head filter:** the customer types one head in feet. A pump is shown if that head lies inside **any** of its ranges
(both end points included). At a shared boundary (e.g. 50 ft in `0-50` and `50-75`) the lower flow is shown. A pump with no ranges is
shown when the head is not above its `head_feet`.

Dropdown lists in the Sheet: import `public/catalog-template.xlsx` (lists are built in) **or** paste `google-sheet-dropdowns.gs`
into *Extensions → Apps Script* and run `applyPumpDropdowns` once.

Customers can tick pumps and **Download / Print PDF** a comparison with full specifications. Prices (MRP, selling price, savings) are never shown to guests and appear in the PDF only for approved customers.

## Sync

- **Daily:** Vercel Cron calls `/api/cron/sync-catalog` once a day (06:00 IST, `vercel.json`).
- **Instant:** sign in as an admin → **Admin** → **Sync now**.
- Products are matched by `product_id`: changed rows update, new rows appear, **deleted rows disappear**
  from the site (kept hidden in the database; re-adding the row restores it, same web address).
- Safety: if the Sheet can't be read or has no rows, nothing is changed and the site keeps the last good copy.
- Pages use ISR (60 s), so the site updates within a minute after a sync.
- Until the Sheet is connected (and synced at least once), the site shows the Sanity / sample catalogue.

## Prices & customer approval

- Guests see "Sign in to see price". New accounts are **customers** and see "Price shown after approval".
- Admins approve people in **Admin → Customers & access** (set to *Approved*).
- Prices are served only by the authenticated `GET /api/prices` route — they are never in page HTML.

## Vercel setup checklist

1. MongoDB Atlas free cluster → `MONGO_URL`, `DB_NAME`.
2. Google service account → `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CATALOG_SHEET_ID`; share the Sheet with the service-account email (Viewer).
3. Clerk (free) → `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_DISABLE_PROXY=1`, `ADMIN_EMAIL`.
4. `CRON_SECRET` (random 16+ chars). Redeploy after changing it.
5. Deploy, sign up with an admin email, open **/admin** and press **Sync now**.
