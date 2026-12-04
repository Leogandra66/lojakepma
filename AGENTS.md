# Project Architecture

- Institutional home cards use a locally curated photo selection and ordering, separate from catalogue queries; this keeps visual curation from changing storefront, B2B or product records.
- Institutional series pages constrain grid children and thumbnail strips with zero minimum widths; only thumbnails scroll horizontally, so galleries cannot expand the mobile page.

- The representative catalogue is a protected B2B module backed by dedicated clients, terms, orders and transactional approval RPCs; this isolates wholesale operations from the B2C cart and payments.
- Bling synchronization writes sale prices only to `products.price_b2b` and maps GTIN, gross weight and package dimensions to the product logistics fields; `products.price` is B2C-managed and must never be changed by Bling. Bling package dimensions arrive already in centimeters, so the `unidadeMedida` flag must never trigger a conversion; only values below 1 are meters and may be scaled, and the endpoint must return the stored numbers unchanged.
- Public B2C product queries must explicitly select public columns and never request `price_b2b`; this prevents B2B pricing permissions from affecting the storefront.
- B2B clients require complete tax, contact and address data except address complement; legacy rows remain nullable until edited, and state is restricted to a valid Brazilian UF.
- Representative self-registration always creates a pending B2B account; only the separate admin role can approve access, and representatives never receive admin privileges.
- B2B order pricing is derived server-side from the selected client's state: MG uses `price_b2b`, other states receive 14% off, and a missing state blocks ordering; this preserves trustworthy item price snapshots.
- B2B catalogue search, category filtering and the optional "somente com estoque" toggle all run client-side before ten-item pagination so product selection remains intact across pages.
- B2B order PDFs are generated locally from saved order snapshots; no external document service or recalculation of historical prices is allowed.
- The public product integration endpoint exposes B2B price, Bling SKU, GTIN, gross package weight and dimensions only for active products with a registered GTIN; its explicit server-side projection must not broaden direct public table access.- B2B order approval is commercial only; Bling is the sole source of stock, so approval never changes `products.stock_quantity`.
- Admin B2B order edits go through `admin_update_b2b_order`, only while status is `aguardando_aprovacao`, re-deriving prices server-side with the same MG/14% rule; never edit order rows directly.
- Admin B2B editing loads its catalogue through `admin_list_products` and displays saved item snapshots while loading or on failure; direct wholesale-column reads are restricted, and saving requires a valid loaded catalogue.
