# StockFlow — Smart Inventory & Order Management System

A lightweight inventory and order management application built with plain HTML5, CSS3, and vanilla JavaScript (ES6+), with all data persisted in the browser via LocalStorage.

> **Project stage:** 1 — Initial scaffolding only. No application features are implemented yet.

## Tech stack

- HTML5
- CSS3
- Vanilla JavaScript (ES modules)
- Browser LocalStorage
- No frameworks, no build tools, no runtime dependencies

## Project structure

```text
stockflow/
├── index.html            # Single HTML entry point; loads styles and js/app.js
├── css/
│   └── style.css         # Global styles and design tokens
├── js/
│   ├── app.js            # Entry module: imports and starts feature modules
│   ├── products.js       # Product catalog module
│   ├── inventory.js      # Stock-level and inventory module
│   ├── orders.js         # Order management module
│   ├── dashboard.js      # Dashboard metrics and widgets module
│   ├── activity-log.js   # User activity history module
│   └── storage.js        # LocalStorage persistence layer
├── assets/
│   └── images/           # Static images (kept in Git with .gitkeep)
├── README.md             # Project documentation
├── AI_USAGE.md           # Record of AI assistance
└── .gitignore            # Files excluded from version control
```

## Getting started

ES modules are blocked by browsers when a page is opened with the `file://` protocol, so serve the folder over HTTP.

Using Python (usually pre-installed):

```bash
python -m http.server 8000
```

Then open <http://localhost:8000> in a browser.

You can also use any static file server or the VS Code "Live Server" extension. No build step or package installation is required.

## Module responsibilities

| File | Responsibility |
| --- | --- |
| `js/app.js` | Application entry point and module bootstrap |
| `js/storage.js` | Read/write helpers for LocalStorage |
| `js/products.js` | Product CRUD |
| `js/inventory.js` | Stock levels and adjustments |
| `js/orders.js` | Order lifecycle and history |
| `js/dashboard.js` | Summary metrics and widgets |
| `js/activity-log.js` | Chronological action history |

Every feature module currently exports a placeholder object with a no-op `init()` method. Their internals will be implemented in later stages.

## Planned stages

1. Project scaffolding (current)
2. Product catalog
3. Inventory management
4. Order management
5. Dashboard and activity log
6. Styling polish, validation, and testing
