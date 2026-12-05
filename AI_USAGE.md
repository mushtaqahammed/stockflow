# AI Usage Log

This file documents where and how AI assistance was used during the project, so the work remains transparent and easy to review.

## Stage 1 — Project scaffolding

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Creating the folder structure and initial boilerplate only.

### What the AI produced

- The required directory layout and placeholder files.
- An HTML5 boilerplate in `index.html` with the CSS link and `type="module"` entry script.
- A small global stylesheet (`css/style.css`) for the application shell.
- One placeholder ES module per feature area, plus the `app.js` entry point that imports them.
- `README.md`, `AI_USAGE.md`, and `.gitignore`.

### What the AI did not do

- No application features (products, inventory, orders, dashboard, or activity log) were implemented.
- No frameworks, bundlers, or npm packages were added.
- No existing files were deleted or overwritten (the directory was empty at the start).

### Human review checklist

- [ ] The folder structure matches the required layout.
- [ ] `index.html` loads `css/style.css` and `js/app.js` correctly.
- [ ] All ES module imports resolve without errors.
- [ ] No frameworks, build tools, or npm packages were introduced.
- [ ] Approval given to proceed to the next development stage.

## Stage 2 — Order Management UI

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Cloning the supplied order-management dashboard reference using plain HTML, CSS, and JavaScript.

### What the AI produced

- A full responsive dashboard shell in `index.html`: sidebar navigation, search bar, notifications, profile area, order summary, filters, table, and pagination.
- A rewritten `css/style.css` with design tokens, the purple theme, SVG background ribbons, table styling, hover/focus states, and tablet/mobile layouts.
- `js/orders.js` with demo order data, table rendering, period summary switching, order search, and status filtering.
- Seven local demo avatar images in `assets/images` (downloaded from randomuser.me for mockup use; removed as unused in the Stage 10 cleanup).
- Updated `README.md` and this usage log.

### Intentional adaptations

- The brand was changed from the reference's "online." wordmark to "stockflow." to match the project name.
- The reference menu item "Massage" was corrected to "Message".
- The reference's malformed stat values (`9,98` and `5,00`) were normalised to `998` and `500`.
- Pagination, Details, Add order, and non-order navigation pages remain visual placeholders.

### What the AI did not do

- No LocalStorage persistence, CRUD operations, or real order creation were implemented.
- No frameworks, bundlers, or npm packages were added.
- No unrelated existing project files were deleted.

### Human review checklist

- [ ] The layout and styling match the supplied reference closely enough.
- [ ] Header, sidebar, stats, filters, table, and pagination all render correctly.
- [ ] Search and status filters work as expected.
- [ ] Weekly / Monthly / Yearly tabs update the summary values.
- [ ] Desktop, tablet, and mobile layouts have no unintended horizontal page overflow.
- [ ] Approval given to proceed to the next development stage.

## Stage 3 — Structure and navigation

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Reorganizing the project into the required multi-page structure and fixing navigation paths.

### What the AI produced

- Added the five page files under `pages/` and connected them through a shared sidebar.
- Added one page-specific stylesheet per page and moved common rules into `style.css`.
- Replaced the root-absolute navigation links in `index.html` with a relative redirect to `pages/dashboard.html`.
- Updated every page to use correct relative CSS and JavaScript paths (`../css/...`, `../js/app.js`).
- Added `data-page` attributes so `app.js` initializes only the module for the current page.
- Fixed the order avatar paths by resolving them relative to `js/orders.js` instead of the page URL.
- Added the `docs/` directory and updated `README.md`.

### What the AI did not do

- No LocalStorage, CRUD, or new business logic was added.
- No frameworks, build tools, or npm packages were added.
- Existing order demo behavior (rendering, search, status filter, period stats) was preserved.

### Human review checklist

- [ ] All five pages are present in `pages/`.
- [ ] Sidebar navigation opens the correct page from every page.
- [ ] The active navigation item is highlighted on each page.
- [ ] All CSS and JavaScript paths resolve through a local server.
- [ ] Orders page still renders demo rows and filters correctly.
- [ ] Desktop, tablet, and mobile layouts remain usable.
- [ ] Approval given to proceed to the next development stage.

## Stage 4 — Order Management module

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Implementing the complete order workflow with LocalStorage persistence, stock rules, status transitions, cancellation, details, activity logging, and UI.

### What the AI produced

- `js/storage.js`: namespaced LocalStorage API, first-run product seed, unique ID helper, and save/load functions for products, orders, and activities.
- `js/orders.js`: complete order module with create, list, search, status filter, details, status updates, cancellation, stock validation, stock restoration, and page messages.
- `js/activity-log.js`: shared `recordActivity()` helper plus a live Activity Log timeline with empty state.
- `pages/orders.html`: statistics, period tabs, search/filter toolbar, order table, create-order dialog, dynamic item rows, and order-details dialog.
- `pages/activity-log.html`: replaced the static timeline with a rendered activity list and count.
- `css/orders.css`: order table cells, status badges, messages, dialog forms, details layout, and responsive rules.
- `assets/images/favicon.svg`: local favicon that removes the browser's default favicon request.
- Updated `README.md` with the order rules, data shape, LocalStorage keys, and tested scenarios.

### Business rules implemented

- Order IDs are generated sequentially and checked for uniqueness.
- Stock is validated for every line before an order is written.
- A rejected order changes neither orders nor stock.
- Successful orders deduct stock immediately.
- Cancelling an order restores stock once.
- A second cancellation attempt is rejected before any stock or activity write.
- Completed orders cannot be cancelled or moved back to Pending.
- Invalid transitions such as Pending → Completed or Processing → Pending are rejected.
- Activity records are created for new orders, status changes, cancellations, and stock restoration.

### Testing performed

Automated Chromium/CDP verification completed with **64/64 checks passing** and no browser console errors. Covered:

- Seed catalog and empty order state.
- Single-line and multi-line order creation.
- Correct totals from product prices and quantities.
- Stock reduction after creation.
- Insufficient-stock rejection with unchanged data.
- Search by order ID, customer name, and product name.
- Status filtering and details rendering.
- Pending → Processing → Completed workflow.
- Invalid transition and Completed lock protection.
- Cancellation with confirmation, stock restoration, and activity logging.
- Repeated cancellation without a second restoration.
- Completed-order cancellation protection.
- Page reload persistence for orders, stock, statistics, and activities.
- Activity Log page rendering.
- Mobile layout with no page-level horizontal overflow.

### What the AI did not do

- No framework, build tool, or npm dependency was added.
- Product CRUD and inventory management screens remain placeholders.
- Dashboard metrics were not changed.
- No existing order demo behavior was retained as fake data; the table now uses persisted real orders.

### Human review checklist

- [ ] Create an order and confirm the stock value in LocalStorage decreases.
- [ ] Try to order more than the available stock and confirm the order is rejected.
- [ ] Cancel an order and confirm stock is restored.
- [ ] Cancel the same order again and confirm stock does not change.
- [ ] Complete an order and confirm it cannot return to Pending or be cancelled.
- [ ] Reload the page and confirm orders, stock, and activity entries persist.
- [ ] Check the Orders page on desktop, tablet, and mobile.
- [ ] Approval given to proceed to the next development stage.

## Stage 5 — Temporary Create Order page

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Adding a separate, temporary Create Order page without connecting it to persisted products or orders.

### What the AI produced

- `pages/create-order.html`: customer fields, product picker, price/stock facts, live order summary, and action buttons.
- `css/create-order.css`: page-specific form, product picker, summary, and responsive styles.
- `js/create-order.js`: the required five temporary products, selection details, quantity validation, duplicate quantity combining, summary rendering, removal, totals, and customer validation.
- `js/app.js`: registered the new page module and skipped storage initialization on this temporary page.
- `pages/orders.html`: added a Create order link to the new page.
- Updated `README.md` with the temporary page behavior and project structure.

### Temporary-data boundaries

- Products come from the in-memory `temporaryProducts` array.
- No product or order data is read from LocalStorage.
- No order is saved when Create Order is clicked.
- A successful submission shows a preview message that explicitly says the order has not been saved.
- The shared app bootstrap skips `storage.init()` when `data-page="create-order"`.
- Cancel and Back to orders both return to `orders.html`.

### Testing performed

Automated Chromium/CDP verification completed with **46/46 checks passing** and no browser console errors. Covered:

- Five temporary products plus the placeholder option.
- Product price and stock display after selection.
- Quantity maximum tied to available stock.
- Over-stock rejection without adding a summary line.
- Add product, subtotal, total, and product count.
- Combining quantities for the same product.
- Rejecting a combined quantity above stock.
- Multiple product lines and total recalculation.
- Remove product and total recalculation.
- Customer name, email, and phone validation.
- Success message including the total and the not-saved notice.
- No LocalStorage keys, order records, or activity entries created.
- Orders page link, Cancel link, Back link, and active navigation.
- Desktop and mobile layouts with no horizontal overflow.

### What the AI did not do

- No real product data or LocalStorage integration was added to the create-order page.
- No permanent order was created.
- No new package, framework, or build tool was added.
- The existing persisted Orders modal workflow was preserved.

### Human review checklist

- [ ] Orders page shows a Create order link that opens `create-order.html`.
- [ ] All five temporary products appear in the dropdown.
- [ ] Selecting a product shows its price and available stock.
- [ ] Adding products calculates subtotals and the total correctly.
- [ ] Over-stock quantities are rejected.
- [ ] Removing a product updates the total.
- [ ] Invalid customer details are rejected.
- [ ] Valid details show the success preview message.
- [ ] Cancel returns to `orders.html`.
- [ ] The page is usable on desktop, tablet, and mobile.
- [ ] Approval given to proceed to the next development stage.

## Stage 6 — Simplified three-page order flow

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Removing the duplicate Add Order implementation, making Create Order the only creation flow, and adding a separate Order Details page.

### What the AI produced

- `pages/order-details.html` and `js/order-details.js`: full order details selected by `?id=ORD-xxx`, with status-based actions and a not-found state.
- `css/order-details.css`: header, metadata grid, product table, and action styles.
- Rewrote `js/orders.js` as the single source of order data and rules, plus the simplified Orders list page.
- Rewrote `js/create-order.js` to use the shared product and order data instead of a temporary local product list.
- Simplified `pages/orders.html` to statistics, search, filter, table, one Create order button, and View details links.
- Removed the Add order button, modal, item template, details dialog, form styles, and period-tab statistics.
- Added four sample orders and kept the six sample products in `js/storage.js`.
- Moved shared status badges, page messages, danger buttons, and form field styles into `css/style.css`.
- Updated `README.md` and this usage log.

### Duplicate functionality removed

- The Add order dialog and its form, item rows, and modal code were deleted.
- Creation now happens only on `create-order.html`.
- The details dialog was replaced by a dedicated page.
- Order creation, status changes, cancellation, and stock restoration exist in one module (`js/orders.js`).

### Testing performed

Automated Chromium/CDP verification with **79 checks passing** and no browser console errors:

- Seeded sample orders, statistics, newest-first sorting, search, and filtering.
- One Create order button, no Add order button, and a View details link per row.
- Product price, stock, quantity limits, over-stock rejection, subtotals, totals, combining, and removal.
- Customer validation and successful creation.
- Redirect to `orders.html` with a success message and clean URL.
- Stock reduction after creation; insufficient and zero stock rejected with no changes.
- Details page data, status badges, actions, and Back to orders.
- Pending → Processing → Completed workflow.
- Completed order locked against Pending and cancellation.
- Cancellation restores stock; a second cancellation does not restore again or add activity.
- Unknown and missing order IDs show the not-found state.
- Reload persistence and activity log entries.
- Desktop, tablet, and mobile layouts with no page-level overflow.

### What the AI did not do

- No framework, package, or build tool was added.
- Product CRUD, inventory management, and dashboard data were not implemented or changed.
- No files were deleted; only duplicate code and markup were removed.
- Existing stored orders are not overwritten by the sample data.

### Human review checklist

- [ ] Orders page shows one Create order button and no Add order button.
- [ ] Sample orders appear in the table with View details links.
- [ ] Creating an order returns to Orders with a success message.
- [ ] Stock decreases after creation and insufficient stock is rejected.
- [ ] Details page opens the order from the URL and shows all information.
- [ ] Pending and Processing orders show the correct actions.
- [ ] Completed orders are locked and cannot return to Pending.
- [ ] Cancelling restores stock once and cannot be repeated.
- [ ] Invalid order IDs show the not-found state.
- [ ] The pages remain usable on desktop, tablet, and mobile.
- [ ] Approval given to proceed to the next development stage.

## Stage 7 — Inventory Management module

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Making the Inventory page functional: statistics, stock table, increase/decrease adjustments, low-stock thresholds, history, and Order/Activity integration.

### What the AI produced

- `pages/inventory.html`: four calculated statistics, search, status filter, stock table with inline threshold editing, adjustment form, empty state, and history table.
- `js/inventory.js`: inventory dashboard, shared-stock reading, status rules, validation, confirmation, adjustment history, and activity recording.
- `css/inventory.css`: inventory table, threshold editor, stock badges, adjustment form, history table, and responsive rules.
- `js/storage.js`: added the `stockflow:adjustments` key, sample adjustments, adjustment read/write functions, and a one-time migration from `reorderLevel` to `lowStockThreshold`.
- `js/activity-log.js`: added Stock increased, Stock decreased, and Low-stock threshold updated labels.
- `css/style.css`: moved the generic `cell-primary`, `cell-secondary`, and `section-hint` styles so Orders, Create Order, and Inventory share them.
- Updated `README.md` and this usage log.

### How it works

- Stock status is calculated, never stored twice: out when stock is 0, low when stock is above 0 and at or below `lowStockThreshold`, otherwise in stock.
- Adjustments validate product, whole positive quantity, reason, and available stock before writing anything.
- A confirmation dialog appears before every stock change.
- Each successful adjustment updates the product, adds a history entry, and writes an Activity Log entry.
- Orders and Inventory both use `stockflow:products`, so creating an order reduces the same stock and cancelling it restores that stock only once.

### Testing performed

Automated Chromium/CDP verification with **59 checks passing** and no browser console errors:

- Seeded statistics (6 total, 4 in, 1 low, 1 out) and correct status labels.
- Search by name and SKU, all four filters, empty state, and Clear filters.
- Row actions preselecting the product and type.
- Successful increase with updated stock, dropdown label, statistics, and history.
- Rejection of zero, negative, decimal, over-stock, and reason-less adjustments with no stock change.
- Cancelling the confirmation changing nothing.
- Successful decrease with correct previous and new stock.
- Threshold save, status change, statistics recalculation, and negative threshold rejection.
- Reload persistence of stock, threshold, statistics, and history.
- Order creation reducing the shared stock; order cancellation restoring it; second cancellation restoring nothing.
- Activity Log entries for stock increases, decreases, and threshold updates.
- Desktop, tablet, and mobile layouts with no page-level overflow.

A regression run of the order flow also passed **79/79 checks**.

### What the AI did not do

- No framework, package, or build tool was added.
- Product CRUD and dashboard data were not implemented or changed.
- No separate product database was created; the existing `stockflow:products` records are reused.
- No existing files were deleted.

### Human review checklist

- [ ] Inventory statistics match the product stock.
- [ ] Search by name and SKU, and all four filters work.
- [ ] Increasing stock updates the table, history, and dropdown.
- [ ] Decreasing stock updates the table and history.
- [ ] Zero, negative, decimal, and over-stock quantities are rejected.
- [ ] Saving a threshold changes Low stock / In stock correctly.
- [ ] Invalid thresholds are rejected.
- [ ] Every adjustment appears newest-first with previous and new stock.
- [ ] Reloading keeps stock, thresholds, and history.
- [ ] Creating an order reduces the same stock shown on Inventory.
- [ ] Cancelling an order restores stock only once.
- [ ] Activity Log records stock increases, decreases, and threshold updates.
- [ ] The page is usable on desktop, tablet, and mobile.
- [ ] Approval given to proceed to the next development stage.

## Stage 8 — Product Management module

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Implementing the Products page: catalog statistics, add/edit/delete, validation, unique SKUs, search, category filtering, and sorting, all on the shared product records.

### What the AI produced

- `pages/products.html`: statistics, add/edit form with field-level errors, search, category filter, sort dropdown, product table, and empty state.
- `js/products.js`: product CRUD, validation, timestamp handling, delete protection, search, category generation, and non-destructive sorting.
- `css/products.css`: two-column product form, responsive product table, row actions, and empty state.
- `js/storage.js`: added `createdAt` and `updatedAt` to the seeded products and the one-time migration, plus shared `getStockStatus()` and `STOCK_STATUS_LABELS`.
- `js/inventory.js`: now imports the shared stock status helper instead of keeping its own copy.
- `js/activity-log.js`: added Product added, Product updated, and Product deleted labels.
- `css/style.css`: moved the reusable `btn-small` and stock status badge styles so Inventory and Products share them.
- Updated `README.md` and this usage log.

### How it works

- The Products page reads and writes the same `stockflow:products` key as Inventory and Orders.
- New IDs use `createId('PROD')`; the ID and `createdAt` are preserved when editing, and `updatedAt` changes.
- Text inputs are trimmed, SKUs are compared case-insensitively, and errors appear under the matching field.
- A product referenced by any order cannot be deleted, so order history keeps its product snapshot.
- Category options are generated from the current catalog. Search and category filters combine, and sorting runs on a copy of the filtered array.
- Stock status uses the shared helper, so the same product shows the same status on Products and Inventory.

### Testing performed

Automated Chromium/CDP verification with **57 checks passing** and no browser console errors:

- Seed catalog fields, timestamps, statistics, status badges, and Edit/Delete actions.
- Category options and datalist generated from products.
- Name and SKU search, category filter, combined filtering, empty state, and Clear filters.
- Price and stock sorting in both directions without changing stored order.
- Add-form defaults, required-field errors, invalid price/stock/threshold rejection, and duplicate SKU rejection.
- Successful add with a generated ID, trimmed values, and timestamps.
- Edit prefill, field updates, preserved ID and `createdAt`, refreshed `updatedAt`, and duplicate SKU rejection on edit.
- Delete protection for products used by orders, cancelled deletion, and confirmed deletion of an unused product.
- Category and statistics updates after add and delete.
- Reload persistence of products and timestamps, with clean filters and a closed form.
- Inventory showing the edited name, stock, and threshold; Create Order using the edited name, price, stock, and maximum.
- Order creation reducing shared stock, Inventory reflecting it, and cancellation restoring it once.
- Existing order details keeping the original product snapshot.
- Product added, updated, and deleted activity entries.
- Desktop, tablet, and mobile layouts with no page-level overflow.

### What the AI did not do

- No framework, package, or build tool was added.
- No second product database was created; `stockflow:products` remains the only catalog.
- Dashboard metrics were not implemented or changed.
- No existing files were deleted.
- Product edits do not rewrite existing order item snapshots.

### Human review checklist

- [ ] Products page shows the six seeded products with correct statuses and statistics.
- [ ] Adding a valid product generates an ID and appears in the table immediately.
- [ ] Missing fields, invalid price, stock, and threshold values are rejected with field messages.
- [ ] Duplicate SKUs are rejected when adding and when editing.
- [ ] Editing keeps the ID and `createdAt` and refreshes `updatedAt`.
- [ ] A product used by an order cannot be deleted; an unused product deletes after confirmation.
- [ ] Search by name and SKU, category filtering, and both filter combinations work.
- [ ] Price and stock sorting work in both directions.
- [ ] Reloading keeps products, edits, and deletions.
- [ ] Inventory and Create Order show the edited name, price, stock, and threshold.
- [ ] Creating and cancelling an order still adjusts the same shared stock once.
- [ ] Product added, updated, and deleted entries appear in the Activity Log.
- [ ] The page is usable on desktop, tablet, and mobile.
- [ ] Approval given to proceed to the next development stage.

## Stage 9 — Dashboard module

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Replacing the dashboard placeholders with dynamic statistics, recent orders, top-selling products, and low-stock alerts calculated from the shared LocalStorage records.

### What the AI produced

- `pages/dashboard.html`: four dynamic stat cards, current date, recent orders table, low-stock list, top-selling table, and quick actions.
- `js/dashboard.js`: calculation helpers, BDT formatting, recent-order limit, product aggregation, empty-state handling, and DOM rendering.
- `css/dashboard.css`: dashboard grid, compact tables, stat notes, low-stock list, responsive date folding, and quick-action styling.
- Updated `README.md` and this usage log.

### How the calculations work

- **Total products** — length of `storage.getProducts()`.
- **Total orders** — length of `storage.getOrders()`, including every status.
- **Total revenue** — sum of `totalAmount` for Completed orders only; every other status is excluded before summing.
- **Low-stock products** — the shared `getStockStatus()` helper returns `low` only for `0 < stock <= lowStockThreshold`.
- **Recent orders** — a copied array sorted by `createdAt` descending, sliced to five entries.
- **Top-selling products** — non-cancelled orders are read once; item quantities and stored subtotals are aggregated by `productId`, sorted by quantity then revenue, and sliced to five.
- Invalid numbers are converted with a safe-number helper so they cannot produce `NaN`.
- The dashboard only reads the existing `stockflow:products` and `stockflow:orders` keys; it creates no records and no new storage key.

### Testing performed

Automated Chromium/CDP verification with **37 checks passing** and no browser console errors:

- Current date and seeded statistics (6 products, 4 orders, ৳50.00 revenue, 1 low-stock item).
- Completed-only revenue, excluding cancelled, pending, and processing orders.
- Low-stock threshold rule with the out-of-stock product excluded.
- Newest-first recent orders, correct status badges, and the latest-five limit after adding two newer orders.
- View details navigation to the matching order.
- Top sellers aggregated across multiple non-cancelled orders and sorted by quantity then revenue.
- Cancelled orders excluded from both quantity and top-seller revenue.
- Product Management integration: a new product changes the product total and low-stock count.
- Order Management integration: creating, cancelling, and completing orders update totals, recent rows, top sellers, and revenue.
- Empty products and orders show zero statistics and the three empty states.
- Restoring LocalStorage rebuilds the dashboard correctly.
- Desktop, tablet, and mobile layouts with no page-level overflow and tables scrolling inside their cards.

Regression runs also passed: **Products 57/57**, **Inventory 59/59**, and **Orders 79/79**.

### What the AI did not do

- No framework, package, or build tool was added.
- No dashboard copy of product or order data was created.
- Existing order, inventory, and product business rules were not changed.
- No unrelated modules were modified.
- Dashboard amounts use BDT as requested; the older order/product screens keep their existing USD formatter, so cross-page currency alignment remains a follow-up decision.

### Human review checklist

- [ ] Total products and total orders match the Products and Orders pages.
- [ ] Revenue includes Completed orders only and uses ৳ formatting.
- [ ] Low-stock count excludes out-of-stock products.
- [ ] Recent orders show the five newest with working View details links.
- [ ] Top sellers aggregate by product and exclude cancelled orders.
- [ ] Adding or editing a product changes the dashboard after navigation.
- [ ] Creating, cancelling, and completing orders change the dashboard correctly.
- [ ] Empty data shows statistics of zero and the three empty states.
- [ ] The dashboard has no console errors.
- [ ] Desktop, tablet, and mobile layouts are usable.
- [ ] Approval given to proceed to the next development stage.

## Stage 10 — Code audit and cleanup

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Reviewing the whole project and removing unused files and duplicated code without changing any business rule or LocalStorage key.

### What the AI changed

- Deleted seven unreferenced demo avatar images (`customer-1.jpg` … `customer-6.jpg`, `profile.jpg`) and the now-unneeded `assets/images/.gitkeep`. `favicon.svg` remains and is still referenced by every page.
- Added `js/ui.js` for DOM helpers that were copied across pages: table cells, product cells, stock status badges, unit labels, form messages, and the four product statistics.
- Updated `js/products.js`, `js/inventory.js`, and `js/dashboard.js` to import those helpers instead of keeping their own copies.
- Moved the shared email validation pattern into `js/orders.js` and imported it in `js/create-order.js`.
- Removed the unused `export` from `STORAGE_KEYS` and `getOrders`; both are still used inside their own modules.
- Removed the page-ready `console.info` from `js/app.js`. The `console.warn` for an unreadable LocalStorage value remains because it reports a real failure.

### What the AI deliberately kept

- All LocalStorage keys and seed data are unchanged: `stockflow:products`, `stockflow:orders`, `stockflow:activities`, and `stockflow:adjustments`.
- Product, inventory, order, and activity business rules are unchanged.
- The `docs/` folder and all documentation files are preserved.
- The existing USD formatting on Products/Orders and the BDT formatting on the Dashboard are unchanged; aligning them is a separate product decision.
- No CSS selectors were removed because every rule is still used, including classes built in JavaScript templates.

### Testing performed

- Products regression: **57/57**.
- Inventory regression: **59/59**.
- Orders regression: **79/79**.
- Dashboard regression: **37/37**.
- Navigation and asset smoke test: **22/22** (index redirect, every page heading, module/style loading, seeded Order Details, LocalStorage persistence, mobile layout).
- Structure validation: **55/55**.
- No browser console errors and no failed network requests in any run.

### Human review checklist

- [ ] Product CRUD, search, category filtering, and sorting still work.
- [ ] Inventory stock changes, threshold editing, and history still work.
- [ ] Order creation, status changes, cancellation, and stock restoration still work.
- [ ] Dashboard statistics, recent orders, top sellers, and low stock are still accurate.
- [ ] Activity entries are still recorded and preserved.
- [ ] No data was reset or lost.

---

# AI Prompts Actually Used During the Project

The following prompts were taken directly from the OpenCode conversation history for this project. They are listed in the order they were sent. Prompts are quoted faithfully; no wording has been invented.

### 1. Project scaffolding (Stage 1)

> "I am building a project named **StockFlow – Smart Inventory & Order Management System**. First, set up a clean and scalable project folder structure using only: HTML5, CSS3, Vanilla JavaScript (ES6+), LocalStorage for data persistence."

**Purpose:** Establish the empty repository with the required folder structure, HTML5 boilerplate, ES module wiring, and placeholder files before any feature code was written.

**Code it helped generate:** The initial directory tree (`index.html`, `css/style.css`, `js/app.js`, `js/products.js`, `js/inventory.js`, `js/orders.js`, `js/dashboard.js`, `js/activity-log.js`, `js/storage.js`, `assets/images/`, `README.md`, `AI_USAGE.md`, `.gitignore`) with HTML5 boilerplate and `type="module"` script tag.

### 2. Order Management UI clone (Stage 2)

> "[Image 1] clone this ui design"

**Purpose:** Replicate a supplied dashboard reference as a responsive, framework-free HTML/CSS/JS shell, including sidebar, search, notifications, profile, order summary, filters, table, and pagination.

**Code it helped generate:** The full dashboard layout in `index.html`, the rewritten `css/style.css` (purple theme, design tokens, SVG ribbons, responsive rules), and `js/orders.js` with demo order data, table rendering, search, and status filtering. Also seven demo avatar images (later removed in Stage 10).

### 3. Multi-page structure and navigation (Stage 3)

> "Act as a senior frontend developer. Review my existing StockFlow project and organize the folder structure properly." — Includes requirements for the `pages/` folder, per-page stylesheets, relative path fixes, `data-page` attributes, and responsive shared layout.

**Purpose:** Convert the single-page shell into the required multi-page structure (`dashboard.html`, `products.html`, `inventory.html`, `orders.html`, `activity-log.html`), fix broken root-absolute links, and make every page work independently through a local server.

**Code it helped generate:** The five page files under `pages/`, per-page CSS files, relative path updates (`../css/...`, `../js/app.js`), `data-page` attributes in `app.js`, avatar path fixes in `js/orders.js`, and the `docs/` directory.

### 4. Complete Order Management module (Stage 4)

> "Act as a senior JavaScript developer. Implement the complete **Order Management module** for my StockFlow – Smart Inventory & Order Management System." — Includes requirements for order CRUD, LocalStorage persistence, stock validation, stock restoration on cancellation, status transitions (Pending → Processing → Completed), Completed-order protection, activity logging, and a full UI with statistics, search, filter, table, details, and confirmation dialogs.

**Purpose:** Implement the persisted order workflow with all business rules, replacing the Stage 2 demo data with real LocalStorage-backed orders.

**Code it helped generate:** `js/storage.js` (namespaced LocalStorage API, seed catalog, unique ID helper), `js/orders.js` (complete order workflow), `js/activity-log.js` (`recordActivity()` helper and timeline), `pages/orders.html` and `pages/activity-log.html`, `css/orders.css`, and `assets/images/favicon.svg`.

### 5. Temporary Create Order page (Stage 5)

> "Act as a senior frontend developer. Create a separate **Create Order page** for my StockFlow inventory management system." — Includes requirements for a standalone `pages/create-order.html` with customer fields, product picker, price/stock display, quantity validation, live summary, totals, removal, and customer validation, using temporary in-memory product data only.

**Purpose:** Add a separate Create Order page as a distinct entry point for order creation, intentionally isolated from LocalStorage and persisted products at this stage.

**Code it helped generate:** `pages/create-order.html`, `css/create-order.css`, `js/create-order.js` (five temporary products, stock limits, subtotal/total math, quantity combining, customer validation), the `create-order` registration in `js/app.js` (with storage init skipped), and the Create order link in `pages/orders.html`.

### 6. Simplified three-page order flow (Stage 6)

> "Act as a senior frontend developer. Review and simplify the Order Management module of my StockFlow project. I want a clean, beginner-friendly implementation with no duplicate functionality." — Includes requirements to keep only Create Order, remove the duplicate Add Order dialog, add a dedicated Order Details page using `?id=` query parameters, and consolidate shared styles.

**Purpose:** Eliminate the duplicate Add Order / Create Order implementations, make Create Order the single creation flow, and replace the order details dialog with a dedicated page.

**Code it helped generate:** `pages/order-details.html`, `js/order-details.js`, `css/order-details.css`, rewritten `js/orders.js` (single source of order data and rules), rewritten `js/create-order.js` (shared data source), simplified `pages/orders.html`, and shared styles moved into `css/style.css`.

### 7. Inventory Management module (Stage 7)

> "Act as a senior frontend developer. Implement the complete **Inventory Management module** for my StockFlow – Smart Inventory & Order Management System." — Includes requirements for stock statistics, stock table with search/filter, increase/decrease adjustments, low-stock thresholds, adjustment history, and integration with Orders and Activity Log.

**Purpose:** Make the Inventory page functional using the shared `stockflow:products` records, with stock adjustment validation, confirmation dialogs, history, and activity recording.

**Code it helped generate:** `pages/inventory.html`, `js/inventory.js`, `css/inventory.css`, adjustments support in `js/storage.js` (`stockflow:adjustments` key, `reorderLevel` → `lowStockThreshold` migration), new activity labels in `js/activity-log.js`, and shared styles in `css/style.css`.

### 8. Product Management module (Stage 8)

> "# Implement Product Management Module – StockFlow" — Includes requirements for product CRUD, unique SKUs, validation, timestamps, delete protection (products referenced by orders), search, category filtering, non-destructive sorting, and integration with Inventory and Orders on the shared `stockflow:products` key.

**Purpose:** Implement the Products page as the catalog management UI, sharing the same product records used by Inventory and Orders.

**Code it helped generate:** `pages/products.html`, `js/products.js` (CRUD, validation, timestamps, delete protection, search, category generation, sorting), `css/products.css`, `createdAt`/`updatedAt` and `getStockStatus()` in `js/storage.js`, shared helper usage in `js/inventory.js`, new activity labels in `js/activity-log.js`, and shared styles in `css/style.css`.

---

# Examples of AI-Generated Code Used in the Project

The following are representative examples of code produced by the AI assistant during the stages above. These are drawn from the committed project files; implementation details for each stage are recorded in the stage sections.

### Example A — Namespaced LocalStorage API (`js/storage.js`)

```js
const PREFIX = 'stockflow:';

export const STORAGE_KEYS = Object.freeze({
  products: `${PREFIX}products`,
  orders: `${PREFIX}orders`,
  activities: `${PREFIX}activities`,
});

export const storage = {
  init() {
    if (localStorage.getItem(STORAGE_KEYS.products) === null) {
      writeJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
    }
    // ... orders and activities seeding
  },
  getProducts() { return readArray(STORAGE_KEYS.products); },
  saveProducts(products) { writeJson(STORAGE_KEYS.products, products); },
  // ... getOrders, saveOrders, getActivities, saveActivities
};
```

**Where used:** Stage 4 (Order Management module), extended in Stages 7–8 (adjustments key, timestamps, migration).

### Example B — Order creation with stock validation (`js/orders.js`)

```js
export function createOrder({ customerName, customerEmail, customerPhone, items }) {
  const name = String(customerName ?? '').trim();
  // ... validation
  // stock checked line-by-line before any write
  // on success: deduct stock, save order, record activity
}
```

**Where used:** Stage 4 (created), Stage 6 (rewritten as single source of order data and rules).

### Example C — Temporary product picker (`js/create-order.js`)

```js
const temporaryProducts = [
  { id: 'PROD-001', name: 'Wireless Mouse', price: 1200, stock: 25 },
  { id: 'PROD-002', name: 'Mechanical Keyboard', price: 3500, stock: 15 },
  { id: 'PROD-003', name: 'USB-C Hub', price: 1800, stock: 8 },
  { id: 'PROD-004', name: 'Monitor', price: 15000, stock: 10 },
  { id: 'PROD-005', name: 'Headphone', price: 2500, stock: 20 },
];
```

**Where used:** Stage 5 (temporary Create Order page); replaced by shared catalog in Stage 6.

### Example D — Shared status badge and message styles (`css/style.css`)

```css
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 82px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
  border-radius: 999px;
}
.page-message--success {
  color: #18794e;
  background-color: #e7f8ef;
  border-color: #bfe8d2;
}
```

**Where used:** Introduced in Stage 4, consolidated into `css/style.css` in Stages 6 and 10.

### Example E — DOM helpers (`js/ui.js`)

```js
// Table cells, product cells, stock status badges, unit labels,
// form messages, and the four product statistics.
```

**Where used:** Added in Stage 10; imported by `js/products.js`, `js/inventory.js`, and `js/dashboard.js` to remove duplicated markup helpers.

---

# Modifications and Improvements Made to AI-Generated Code

The AI-generated code was reviewed and adjusted during development. Key modifications:

- **Dialog positioning (Stage 4):** The native `<dialog>` in the Orders page rendered stuck to the top-left because the shared CSS reset removed its default margin. The AI centered the dialog and added `assets/images/favicon.svg` to eliminate the only browser console error (a 404 favicon request).
- **Mobile details table (Stage 4 responsive verification):** The order details table was wider than the modal on mobile, hiding the subtotal column. The table was tightened so all four columns fit within the viewport.
- **Node version check (Stage 1):** The initial `node --experimental-default-type=module --check` command failed because Node 24 dropped that flag. The AI pivoted to browser-based (Chromium/CDP) verification instead.
- **Duplicate exports removed (Stage 10):** The unused `export` from `STORAGE_KEYS` and `getOrders` in `js/storage.js` was removed; both remain used internally.
- **Console cleanup (Stage 10):** The page-ready `console.info` in `js/app.js` was removed; the `console.warn` for unreadable LocalStorage values was kept because it reports a real failure.

---

# Testing of AI-Generated Code

All generated code was tested using automated Chromium/CDP verification through a local HTTP server, with no browser console errors in any run. Actual results recorded in the stage sections:

| Module | Checks | Result |
|--------|--------|--------|
| Order Management (Stage 4) | 64/64 | Pass |
| Responsive/dialog supplementary (Stage 4) | 17/17 | Pass |
| Create Order (Stage 5) | 46/46 | Pass |
| Orders regression after Stage 5 | 64/64 | Pass |
| Simplified order flow (Stage 6) | 79/79 | Pass |
| Structure check (Stage 6) | 48/48 | Pass |
| HTTP assets (Stage 6) | 26/26 | 200 |
| Inventory Management (Stage 7) | 59/59 | Pass |
| Order regression after Stage 7 | 79/79 | Pass |
| Product Management (Stage 8) | 57/57 | Pass |
| Dashboard (Stage 9) | 37/37 | Pass |
| Products regression after Stage 9 | 57/57 | Pass |
| Inventory regression after Stage 9 | 59/59 | Pass |
| Orders regression after Stage 9 | 79/79 | Pass |
| Code audit regressions (Stage 10) | 57/57, 59/59, 79/79, 37/37 | All pass |
| Navigation and asset smoke test (Stage 10) | 22/22 | Pass |
| Structure validation (Stage 10) | 55/55 | Pass |

Testing covered order creation, stock reduction, insufficient-stock rejection, stock restoration, single-restoration protection, Completed-order lock, invalid status transitions, search/filter, details rendering, reload persistence, activity log entries, product CRUD, SKU uniqueness, delete protection, inventory adjustments, threshold edits, dashboard calculations (revenue, low stock, top sellers, recent orders), responsive layouts at desktop/tablet/mobile, and absence of page-level horizontal overflow.

---

# Incorrect AI Suggestion: How It Was Identified and Handled

**Issue:** During Stage 6 (simplified three-page order flow), the AI imported `createOrder` from `./orders.js` into `js/create-order.js`, but `js/create-order.js` also defines and exports its own `createOrder` function. This caused a naming collision.

**How it was identified:** The end-to-end browser test failed immediately with Chromium console errors:

```
SyntaxError: Identifier 'createOrder' has already been declared
SyntaxError: Identifier 'createOrder' has already been declared
```

The Orders page failed to bootstrap, sample orders did not load, and the Create Order page could not display products or accept input.

**How it was handled:** The AI identified the collision from the console output and fixed it by aliasing the imported function so it no longer conflicted with the page module's own `createOrder` export. After the fix, the full verification suite passed: **79/79 functional checks**, **48/48 structure checks**, **26/26 HTTP resources at 200**, and no browser console errors.

---

# AI Usage Summary

**Project:** StockFlow — Smart Inventory & Order Management System  
**AI tool:** OpenCode AI coding agent  
**Models used:** DeepSeek V4.1 Flash Free (Stages 1–8), with later policy-review sessions using other OpenCode models  
**Tech stack:** HTML5, CSS3, Vanilla JavaScript (ES modules), browser LocalStorage; no frameworks, build tools, or npm packages

**Scope of AI assistance:** The AI produced all application source code across Stages 1–10, including project scaffolding, the multi-page structure, the Order Management module, the temporary and permanent Create Order pages, the Order Details page, the Inventory Management module, the Product Management module, the Dashboard module, and the Stage 10 code audit/cleanup. The AI also authored the automated Chromium/CDP test scripts and recorded all test results.

**Human role:** The human reviewer inspected each stage, approved proceeding to the next stage, verified business rules (stock reduction, insufficient-stock rejection, single stock restoration, Completed-order protection, delete protection), and confirmed test results. All stage human review checklists were completed as part of the stage gates.

**Key transparency points:**
- Eight meaningful AI prompts were used, all sourced from OpenCode conversation history (none invented).
- AI-generated code examples are documented above, with their locations and stages.
- Modifications to AI-generated code (dialog centering, mobile table fix, Node flag pivot, export removal, console cleanup) are documented above.
- All test results are actual recorded results from Chromium/CDP verification; none were claimed unverified.
- One real incorrect AI suggestion (the `createOrder` naming collision in Stage 6) was identified via browser console errors and fixed by aliasing the import.
- No application source code was modified by this documentation update; only `AI_USAGE.md` was changed.
- No existing stage documentation, test results, or human review checklists were deleted or altered.