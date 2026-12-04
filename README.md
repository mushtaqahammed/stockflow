# StockFlow — Smart Inventory & Order Management System

A lightweight inventory and order management application built with plain HTML5, CSS3, and vanilla JavaScript (ES6+). Orders, products, stock adjustments, and activity entries are persisted in the browser with LocalStorage.

> **Project stage:** 9 — Dashboard. The dashboard calculates live statistics from the shared products and orders, shows the latest orders, ranks top-selling products, and highlights low-stock items. All figures are derived from LocalStorage; there is no separate dashboard database.

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript (ES modules)
- Browser LocalStorage
- No frameworks, no build tools, no npm dependencies

## Project structure

```text
stockflow/
├── index.html                  # Entry point; redirects to pages/dashboard.html
├── pages/
│   ├── dashboard.html          # Dashboard overview
│   ├── products.html           # Product catalog
│   ├── inventory.html          # Stock management
│   ├── orders.html             # Order list, search, filter, statistics
│   ├── create-order.html       # Create a new customer order
│   ├── order-details.html      # Full details and actions for one order
│   └── activity-log.html       # Activity history
├── css/
│   ├── style.css               # Shared design system and components
│   ├── dashboard.css           # Dashboard-specific styles
│   ├── products.css            # Products-specific styles
│   ├── inventory.css           # Inventory-specific styles
│   ├── orders.css              # Order table styling
│   ├── create-order.css        # Create Order form and summary
│   ├── order-details.css       # Order Details layout
│   └── activity-log.css        # Activity timeline
├── js/
│   ├── app.js                  # Shared bootstrap and page module initialization
│   ├── dashboard.js            # Dynamic dashboard statistics, recent orders, top sellers, low stock
│   ├── products.js             # Product CRUD, search, category filter, and sorting
│   ├── inventory.js            # Inventory dashboard, stock adjustments, and history
│   ├── orders.js               # Shared order data, rules, and Orders page
│   ├── create-order.js         # Create Order page behavior
│   ├── order-details.js        # Order Details page behavior
│   ├── activity-log.js         # Activity recording and timeline rendering
│   ├── storage.js              # LocalStorage keys, helpers, seed products, orders, and adjustments
│   └── ui.js                   # Shared table cells, stock badges, messages, and product statistics
├── assets/
│   └── images/                 # Favicon
├── docs/                       # Project documentation and notes
├── README.md
├── AI_USAGE.md
└── .gitignore
```

## Page map

| Page | File | Responsibility |
| --- | --- | --- |
| Dashboard | `pages/dashboard.html` | Live statistics, recent orders, top-selling products, low-stock alerts, and quick actions |
| Products | `pages/products.html` | Product statistics, add/edit form, search, category filter, sorting, and the product table with Edit/Delete actions |
| Inventory | `pages/inventory.html` | Stock statistics, searchable/filterable product table, threshold editing, stock adjustments, and adjustment history |
| Orders | `pages/orders.html` | Table of all orders, statistics, search, status filter, one Create order button, View details links |
| Create Order | `pages/create-order.html` | Customer information, product selection, live totals, validation, order creation |
| Order Details | `pages/order-details.html` | Full details for the order selected by `?id=ORD-xxx`, with status-based actions |
| Activity Log | `pages/activity-log.html` | Live timeline of order and stock events |

The active navigation item is marked with `class="active"` and `aria-current="page"` on each page. Navigation uses page-relative filenames, so it works from any local server path.

## How the three order pages work together

1. **Orders** (`orders.html`) loads persisted orders and displays statistics, a searchable table, and a status filter. Its single **Create order** button opens the create page. Every row has a **View details** link.
2. **Create Order** (`create-order.html`) collects customer name, email, and phone, then lets the user pick products and quantities. Price and available stock are shown for the selected product. Adding products builds a summary with subtotals and a total. On submit, the shared order logic re-checks stock, creates the order, reduces product stock, and redirects to `orders.html?created=ORD-xxx`.
3. **Orders** reads the `created` query parameter, shows a success message, and removes the parameter from the URL so a refresh does not repeat it.
4. **Order Details** (`order-details.html?id=ORD-xxx`) reads the ID from the URL and shows the customer, contact details, creation date, status, every product line with unit price, quantity and subtotal, and the total. The available actions depend on the status:
   - Pending: **Start processing**, **Cancel order**
   - Processing: **Mark as completed**, **Cancel order**
   - Completed: no actions, locked message
   - Cancelled: no actions, stock-restored message
5. **Back to orders** and **Cancel** return to `orders.html`. Navigating directly to details with a missing or unknown ID shows an "Order not found" state.

## How the Dashboard works

1. **Total products** is the length of the shared product catalog, so deleted products are not counted.
2. **Total orders** is the length of the shared order list and includes every status.
3. **Total revenue** sums `totalAmount` only for orders whose status is `Completed`. Pending, Processing, and Cancelled orders contribute nothing. Dashboard amounts use BDT (`৳`) formatting.
4. **Low-stock products** uses the shared stock status rule: stock above 0 and at or below `lowStockThreshold`. Out-of-stock products are excluded. The dashboard lists each low-stock product with its SKU, threshold, and remaining units.
5. **Recent orders** sorts a copy of the order array by `createdAt`, newest first, and shows the first five. Each row links to the existing `order-details.html?id=ORD-xxx` page.
6. **Top-selling products** aggregates order items by `productId` across all non-cancelled orders. Quantity sold is the sum of item quantities; revenue uses the order item's stored `subtotal`/price, so later price edits do not rewrite history. Ties are ordered by revenue and then name. Products with no sales are not shown, and an empty state appears when there are no sales.
7. **Refresh behaviour** reads LocalStorage on every page load. Changes made in Products, Inventory, or Orders appear after navigating back to the dashboard or reloading.
8. **No duplicate data:** the dashboard never saves products, orders, or statistics; it only reads the existing `stockflow:products` and `stockflow:orders` records.

## How Product Management works

1. **Statistics** are calculated from the shared catalog: total products plus In stock, Low stock, and Out of stock counts using the same status rule as Inventory.
2. **Add product** opens a form with name, SKU, category, price, stock, and low-stock threshold. The ID is generated automatically with `createId('PROD')`, never from an array index.
3. **Edit product** loads the selected record into the same form. The product ID and `createdAt` stay unchanged; `updatedAt` is refreshed on save.
4. **Validation** trims text fields and shows messages next to the relevant input. Name, SKU, and category are required; price must be positive; stock and threshold must be whole numbers of 0 or more; SKUs are unique case-insensitively.
5. **Delete protection** counts orders that reference the product. A referenced product cannot be deleted, so order history keeps its product snapshot. Unused products are deleted only after a confirmation dialog.
6. **Search and filtering** match product name or SKU, filter by category, and work together. Category options are generated from the current catalog and update after add, edit, or delete.
7. **Sorting** by price or stock copies the filtered array before sorting, so the stored product order is never changed. The default order is the stored order.
8. **Shared records** mean a rename, price change, or stock change here is immediately visible in Inventory and in the Create Order product picker.

## How Inventory Management works

1. **Dashboard statistics** are recalculated from the product records every time stock or a threshold changes: Total products, In stock, Low stock, and Out of stock.
2. **Stock status** uses one rule: `stock === 0` is Out of stock; `stock > 0 && stock <= lowStockThreshold` is Low stock; anything above the threshold is In stock.
3. **Search and filter** narrow the table by product name or SKU and by stock status. When nothing matches, the table is replaced by an empty state with a **Clear filters** button.
4. **Threshold editing** is inline. Each row has a number input and a **Save** button. Saving validates the value, updates the product, recalculates statistics, and records an activity entry.
5. **Row actions** preselect the product and adjustment type in the form below the table, so the user does not have to find the product again.
6. **The adjustment form** asks for a product, Increase or Decrease, a whole-number quantity, and a reason. A preview shows the previous and new stock before saving.
7. **Confirmation** appears before every stock adjustment. Cancelling the confirmation leaves the product untouched and writes no history.
8. **History** records the date and time, product, SKU, type, quantity, previous stock, new stock, and reason. The newest adjustment is always first.
9. **Orders integration** uses the same `stockflow:products` records. Creating an order reduces stock and cancelling restores it, so Inventory and Orders can never show different stock values.

## Duplicate functionality removed

Stage 5 had two ways to create an order: the persisted **Add order** dialog inside `orders.html` and the temporary **Create order** page. Stage 6 keeps only the Create Order page:

- Removed the Add order button, modal, item template, and all dialog code.
- Removed the duplicate form, item-row, and details-dialog styles.
- Removed the period-tab statistics from the Orders page.
- `orders.js` now contains the shared order data functions plus the Orders list page, so creating, updating, and cancelling logic exists in one place.

## Business rules

| Rule | Implementation |
| --- | --- |
| Stock reduction | `createOrder()` validates the whole order, then subtracts each quantity once. |
| Insufficient stock | The whole order is rejected with `requested X, available Y`; no stock or order is written. |
| Stock restoration | `cancelOrder()` returns every ordered quantity to the matching product. |
| Single restoration | A Cancelled order returns early, so calling cancel twice does not restore stock or add activity again. |
| Completed protection | Completed orders have no allowed next status and cannot be cancelled or returned to Pending. |
| Workflow | Only `Pending → Processing → Completed` and `Pending/Processing → Cancelled` are allowed. |
| Positive quantity | Stock adjustments require a whole number greater than 0. Zero, negative, and decimal values are rejected. |
| No negative stock | A decrease greater than the current stock is rejected before any product is written. |
| Reason required | Every adjustment needs a reason so the history explains why stock changed. |
| Shared stock | Inventory and Orders both read and write `stockflow:products`; no second stock value exists. |
| Single restore | Order cancellation is the only restore path, and it refuses a second cancellation. |
| Unique SKU | A SKU cannot match another product, ignoring case and surrounding spaces, when adding or editing. |
| Product delete guard | A product referenced by any order cannot be deleted; order items keep their own name and price snapshot. |
| Product timestamps | Adding sets `createdAt` and `updatedAt`; editing keeps `createdAt` and refreshes `updatedAt`. |
| Catalog sorting | Sorting works on a copy of the filtered array and never rewrites the stored product order. |
| Revenue recognition | Dashboard revenue includes Completed orders only; Pending, Processing, and Cancelled orders are excluded. |
| Top-seller scope | Top-selling quantities and revenue include every order except Cancelled ones and group by `productId`. |
| Recent-order limit | The dashboard shows at most five orders, sorted by `createdAt` descending on a copy of the array. |
| Dashboard low stock | A product is low stock only when `stock > 0` and `stock <= lowStockThreshold`; out-of-stock items are excluded. |

## Product data shape

```js
{
  id: "PROD-001",
  name: "Wireless Mouse",
  sku: "ELEC-001",
  category: "Electronics",
  price: 25,
  stock: 24,
  lowStockThreshold: 5,
  createdAt: "2026-10-05T06:11:40.428Z",
  updatedAt: "2026-10-05T06:11:40.428Z"
}
```

The same record is read by Products, Inventory, and the Create Order picker. Orders also keep a snapshot of the product name and price at the time of sale, so editing or deleting a product does not rewrite existing order history.

## Order data shape

```js
{
  id: "ORD-005",
  customerName: "Jane Doe",
  customerEmail: "jane@example.com",
  customerPhone: "+1 555 0199",
  items: [
    {
      productId: "PROD-001",
      productName: "Wireless Mouse",
      quantity: 2,
      price: 25,
      subtotal: 50
    }
  ],
  totalAmount: 50,
  status: "Pending",
  createdAt: "2026-12-04T10:50:00.000Z",
  cancelledAt: null
}
```

## Adjustment data shape

```js
{
  id: "ADJ-9F2C41AB",
  productId: "PROD-001",
  productName: "Wireless Mouse",
  sku: "ELEC-001",
  type: "increase",        // "increase" or "decrease"
  quantity: 10,
  previousStock: 25,
  newStock: 35,
  reason: "New Purchase",
  createdAt: "2026-12-04T10:55:00.000Z"
}
```

## LocalStorage

`js/storage.js` owns all persistence and namespaces the keys:

| Key | Contents |
| --- | --- |
| `stockflow:products` | Shared product catalog with SKUs, categories, prices, stock levels, `lowStockThreshold`, and timestamps |
| `stockflow:orders` | Created orders, newest first |
| `stockflow:activities` | Latest 200 activity entries, newest first |
| `stockflow:adjustments` | Manual stock adjustments, newest first |

On first run the module seeds six demo products, four sample orders (one Pending, one Processing, one Completed, one Cancelled), and two sample stock adjustments so all pages have data immediately. Existing data is never overwritten. If you already have products stored from an earlier stage, their old `reorderLevel` value is migrated once to `lowStockThreshold` and their current stock is kept.

Activity entries contain a unique ID, a description, a type, and an ISO timestamp. The order and inventory modules record:

- New order created
- Order status updated
- Order cancelled
- Stock restored after cancellation
- Stock increased
- Stock decreased
- Low-stock threshold updated
- Product added
- Product updated
- Product deleted

## CSS organization

| File | Responsibility |
| --- | --- |
| `css/style.css` | Reset, design tokens, app shell, sidebar, header, buttons, status badges, page messages, form fields, cards, tables, toolbar, responsive rules |
| `css/dashboard.css` | Dashboard grid, compact tables, stat notes, low-stock list, and quick-action links |
| `css/products.css` | Product form, product table column layout, actions, and empty state |
| `css/inventory.css` | Inventory table columns, threshold editor, stock badges, adjustment form, and history table |
| `css/orders.css` | Order table columns, customer cell, and View details link |
| `css/create-order.css` | Customer fields, product picker, and order summary layout |
| `css/order-details.css` | Order summary header, metadata grid, items table, and actions |
| `css/activity-log.css` | Activity timeline |

Shared components live in `style.css`; page-specific files only contain rules for their page.

## JavaScript organization

| File | Responsibility |
| --- | --- |
| `js/app.js` | Seeds storage and initializes the module for the current `data-page` |
| `js/dashboard.js` | Dynamic statistics, recent orders, top-selling calculation, low-stock list, BDT formatting |
| `js/products.js` | Product statistics, add/edit form, validation, delete guard, search, category filtering, and sorting |
| `js/inventory.js` | Inventory statistics, search/filter, threshold editing, stock adjustment validation, and history rendering |
| `js/orders.js` | Shared order data functions (`createOrder`, `updateOrderStatus`, `cancelOrder`, lookups, formatting) and the Orders list page |
| `js/create-order.js` | Product picker, stock limits, customer validation, summary totals, redirect on success |
| `js/order-details.js` | Reads `?id=`, renders one order, and runs the status-based actions |
| `js/activity-log.js` | `recordActivity()` shared helper and Activity Log page timeline |
| `js/storage.js` | LocalStorage read/write API, keys, unique ID helper, seed products, sample orders, and sample adjustments |
| `js/ui.js` | Shared table cells, stock badges, message helpers, unit labels, and product statistics used by more than one page |

Each page declares its module through `<body data-page="...">`, so `app.js` initializes only the relevant page module. All JavaScript files use ES modules.

## Running locally

ES modules do not load from the `file://` protocol, so use a local development server.

Options:

- VS Code **Live Server** extension: open the project and use "Open with Live Server".
- Python, if installed: `python -m http.server 8000`, then visit <http://localhost:8000>.
- Any other static file server.

Opening `index.html` redirects to `pages/dashboard.html`. Each page can also be opened directly through the server, for example:

- <http://localhost:8000/pages/orders.html>
- <http://localhost:8000/pages/create-order.html>
- <http://localhost:8000/pages/order-details.html?id=ORD-002>

## Tested scenarios

The order flow was verified in a real Chromium session with **79 automated checks**, the inventory flow with **59**, the product catalog with **57**, and the dashboard with **37**; every run had no browser console errors.

### Dashboard

1. The page loads without JavaScript errors and displays the current date.
2. Total products matches Product Management, and total orders includes every status.
3. Revenue counts Completed orders only (`৳50.00` from the seeded data); Cancelled, Pending, and Processing orders are excluded.
4. Low stock counts only `0 < stock <= threshold`; the out-of-stock product is excluded.
5. Recent orders show the five newest records, newest first, with customer, date, total, correct status badge, and a working View details link.
6. Top sellers aggregate quantities by product ID across non-cancelled orders and are sorted by quantity, then revenue.
7. Cancelled orders contribute neither revenue nor product sales.
8. Adding a product updates the total-product and low-stock counts after navigation.
9. Creating an order updates total orders, recent orders, top sellers, and stock-derived low-stock counts.
10. Cancelling that order keeps it in the order count but removes its sales and restores low stock.
11. Completing an order adds its total to revenue.
12. Empty products and orders show zero statistics and meaningful Recent orders, Top sellers, and Low-stock empty states.
13. Desktop, tablet, and mobile layouts have no page-level overflow; tables scroll inside their cards and the date column folds into the order cell at tablet widths.

### Products

1. The seeded catalog shows all six products with ID, SKU, category, price, stock, threshold, status, and Edit/Delete actions.
2. Statistics match the status rule: 6 total, 4 in stock, 1 low stock, 1 out of stock.
3. Category options are generated from stored products and the category datalist is populated.
4. Search finds a product by name and by SKU, case-insensitively.
5. The category filter works alone and combined with search; no matches show the empty state.
6. **Clear filters** restores the full table and resets the search, category, and sort.
7. Price and stock sort in both directions and never reorder the stored catalog.
8. Adding a product generates a unique `PROD-` ID and sets `createdAt` and `updatedAt`.
9. Missing fields, invalid price, negative or decimal stock, and decimal thresholds are rejected with field messages.
10. Duplicate SKUs are rejected case-insensitively when adding and when editing.
11. Editing updates the record, preserves the ID and `createdAt`, and refreshes `updatedAt`.
12. A product referenced by an order cannot be deleted; an unused product is deleted after confirmation, and cancelling the dialog keeps it.
13. Added and deleted categories update the filter and statistics immediately.
14. Products and timestamps persist across a reload.
15. Inventory shows the edited name, stock, and threshold; Create Order uses the edited name, price, stock, and quantity maximum.
16. Creating an order reduces the same stock, Inventory reflects it, and cancelling restores it once.
17. Existing order details keep their original product name and price snapshot.
18. Product added, updated, and deleted activities appear beside the existing order activities.
19. Desktop, tablet, and mobile layouts have no page-level overflow; the product table scrolls inside its container.

### Orders

1. The seeded orders appear newest-first with correct statistics.
2. Search by customer and by product works; the status filter and no-match state work.
3. The Orders page has exactly one Create order button and no Add order button.
4. Create Order validates customer name, email, and phone.
5. Product price, available stock, and the quantity maximum are shown.
6. Quantities above stock are rejected without adding a summary line.
7. Subtotals, totals, duplicate-product combining, and removal recalculate correctly.
8. Creating an order redirects to `orders.html`, shows a success message, and cleans the URL.
9. Product stock decreases by the ordered quantities and the new order is Pending.
10. Insufficient and zero stock are rejected at the data layer with no stock change.
11. A Processing order can be completed; a Completed order cannot return to Pending or be cancelled.
12. A Pending order can move to Processing and then be cancelled.
13. Cancelling restores stock; a second cancellation does not restore it again or add activity.
14. Unknown or missing order IDs show the not-found state.
15. Orders, stock, statistics, and activities persist across reloads.
16. Desktop, tablet, and mobile layouts have no page-level overflow; the Orders table and Details table stay inside their containers.

### Inventory

1. Six seeded products appear with name, SKU, category, current stock, threshold, status, and actions.
2. Statistics match the data: 6 total, 4 in stock, 1 low stock, 1 out of stock.
3. Low stock (`0 < stock <= threshold`) and out of stock (`stock === 0`) are identified correctly.
4. Search works by product name and by SKU; the status filters show only matching products.
5. An unknown search shows the empty state, and **Clear filters** restores the table.
6. Row **Add** / **Remove** buttons preselect the product and adjustment type.
7. Increasing stock updates the product, the statistics, the dropdown label, and the history.
8. Zero, negative, and decimal quantities are rejected without changing stock.
9. A decrease greater than available stock is rejected and stock stays unchanged.
10. An empty reason is rejected; cancelling the confirmation changes nothing.
11. Decreasing stock records the correct previous and new stock and keeps the newest entry first.
12. Saving a threshold changes the product status and recalculates the statistics; a negative threshold is rejected.
13. Stock, thresholds, statistics, and history survive a page reload.
14. Creating an order reduces the shared product stock shown by Inventory.
15. Cancelling that order restores stock; cancelling twice does not restore it again.
16. Inventory writes Stock increased, Stock decreased, and Low-stock threshold updated activities.
17. Desktop, tablet, and mobile layouts have no page-level overflow; the inventory and history tables scroll inside their containers.
