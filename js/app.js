/**
 * app.js
 * Application entry point. Imports every feature module, verifies the module
 * graph, and runs each module's placeholder init() once the DOM is ready.
 *
 * Stage 1: scaffolding only — no application features are implemented yet.
 */

import { storage } from './storage.js';
import { products } from './products.js';
import { inventory } from './inventory.js';
import { orders } from './orders.js';
import { dashboard } from './dashboard.js';
import { activityLog } from './activity-log.js';

const modules = [storage, products, inventory, orders, dashboard, activityLog];

function bootstrap() {
  modules.forEach((module) => module.init());
  console.info(`[StockFlow] ${modules.length} modules ready.`);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
