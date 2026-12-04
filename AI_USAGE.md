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

## Stage 2 — Order Management UI

- **Date:** 2026-12-04
- **Tool:** OpenCode AI coding agent
- **Model:** DeepSeek V4.1 Flash Free
- **Scope:** Cloning the supplied order-management dashboard reference using plain HTML, CSS, and JavaScript.

### What the AI produced

- A full responsive dashboard shell in `index.html`: sidebar navigation, search bar, notifications, profile area, order summary, filters, table, and pagination.
- A rewritten `css/style.css` with design tokens, the purple theme, SVG background ribbons, table styling, hover/focus states, and tablet/mobile layouts.
- `js/orders.js` with demo order data, table rendering, period summary switching, order search, and status filtering.
- Seven local demo avatar images in `assets/images` (downloaded from randomuser.me for mockup use).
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

> Update this file at the end of each stage with the prompts used, changes made, and review notes.
