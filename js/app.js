/**
 * app.js
 * Shared application bootstrap. Initializes the storage layer and only the
 * feature module that belongs to the current page.
 *
 * The active page is declared with <body data-page="...">.
 */

import { storage } from './storage.js';
import { products } from './products.js';
import { inventory } from './inventory.js';
import { orders } from './orders.js';
import { createOrder } from './create-order.js';
import { orderDetails } from './order-details.js';
import { dashboard } from './dashboard.js';
import { activityLog } from './activity-log.js';

const PAGE_MODULES = {
  dashboard,
  products,
  inventory,
  orders,
  'create-order': createOrder,
  'order-details': orderDetails,
  'activity-log': activityLog,
};

function bootstrap() {
  storage.init();

  const page = document.body.dataset.page;
  const pageModule = PAGE_MODULES[page];

  if (pageModule) {
    pageModule.init();
  }

  console.info(`[StockFlow] ${page ?? 'application'} page ready.`);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
