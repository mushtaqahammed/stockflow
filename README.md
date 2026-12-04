# StockFlow — Smart Inventory & Order Management System

A lightweight inventory and order management application built with plain HTML5, CSS3, and vanilla JavaScript (ES6+). Data will be persisted in the browser with LocalStorage.

> **Project stage:** 3 — Project structure and navigation. Pages are connected and responsive; only the Orders demo is interactive. Business logic will be added in later stages.

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript (ES modules)
- Browser LocalStorage (planned)
- No frameworks, no build tools, no npm dependencies

## Project structure

```text
stockflow/
├── index.html                  # Entry point; redirects to pages/dashboard.html
├── pages/
│   ├── dashboard.html          # Dashboard overview
│   ├── products.html           # Product catalog
│   ├── inventory.html          # Stock management
│   ├── orders.html             # Order management
│   └── activity-log.html       # Activity history
├── css/
│   ├── style.css               # Shared layout, sidebar, header, buttons, tables
│   ├── dashboard.css           # Dashboard-specific styles
│   ├── products.css            # Products-specific styles
│   ├── inventory.css           # Inventory-specific styles
│   ├── orders.css              # Orders-specific styles
│   └── activity-log.css        # Activity log-specific styles
├── js/
│   ├── app.js                  # Shared bootstrap and page module initialization
│   ├── dashboard.js            # Dashboard statistics and recent activity
│   ├── products.js             # Product CRUD operations
│   ├── inventory.js            # Stock management
│   ├── orders.js               # Order rendering, filtering, and period summary
│   ├── activity-log.js         # Activity history
│   └── storage.js              # LocalStorage save/load helpers
├── assets/
│   └── images/                 # Local images and demo avatars
├── docs/                       # Project documentation and notes
├── README.md
├── AI_USAGE.md
└── .gitignore
```

## Page map

| Page | File | Current state |
| --- | --- | --- |
| Dashboard | `pages/dashboard.html` | Summary cards, recent activity placeholder, quick links |
| Products | `pages/products.html` | Product table shell with search/category controls |
| Inventory | `pages/inventory.html` | Inventory summary and stock table shell |
| Orders | `pages/orders.html` | Working demo order table, search, status filter, period stats |
| Activity Log | `pages/activity-log.html` | Static timeline shell |

The active navigation item is marked with `class="active"` and `aria-current="page"` on each page. Navigation uses page-relative filenames such as `orders.html`, so it works from any local server path.

## CSS organization

| File | Responsibility |
| --- | --- |
| `css/style.css` | Reset, design tokens, app shell, sidebar, header, buttons, cards, toolbar, table base, responsive rules |
| `css/dashboard.css` | Dashboard grid and quick-action links |
| `css/products.css` | Product table column layout |
| `css/inventory.css` | Inventory table column layout |
| `css/orders.css` | Period tabs, order table cells, status badges, pagination |
| `css/activity-log.css` | Activity timeline |

Shared components stay in `style.css`; page-specific files only contain rules for their page.

## JavaScript organization

| File | Responsibility |
| --- | --- |
| `js/app.js` | Bootstraps the storage layer and the module for the current `data-page` |
| `js/dashboard.js` | Dashboard metrics and recent activity (placeholder) |
| `js/products.js` | Product CRUD (placeholder) |
| `js/inventory.js` | Stock management (placeholder) |
| `js/orders.js` | Demo order data, table rendering, search, status filter, period stats |
| `js/activity-log.js` | Activity history (placeholder) |
| `js/storage.js` | LocalStorage save/load helpers (placeholder) |

Each page declares its module through `<body data-page="...">`, so `app.js` initializes only the relevant page module. All JavaScript files use ES modules.

## Running locally

ES modules do not load from the `file://` protocol, so use a local development server.

Options:

- VS Code **Live Server** extension: open the project and use "Open with Live Server".
- Python, if installed: `python -m http.server 8000`, then visit <http://localhost:8000>.
- Any other static file server.

Opening `index.html` redirects to `pages/dashboard.html`. Each page can also be opened directly through the server, for example <http://localhost:8000/pages/orders.html>.

## Planned stages

1. Project scaffolding — complete
2. Order Management UI — complete
3. Structure and navigation — complete
4. LocalStorage persistence and product CRUD
5. Inventory management
6. Order creation, dashboard data, and activity logging
7. Validation, testing, and final polish
