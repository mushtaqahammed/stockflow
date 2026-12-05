/**
 * dashboard.js
 * Responsibility: dynamic overview of products, orders, revenue, low stock,
 * recent orders, and top-selling products.
 *
 * Every value is calculated from the shared LocalStorage records, so the
 * dashboard never keeps its own copy of product or order data.
 */

import { storage, getStockStatus } from './storage.js';
import { ORDER_STATUS, getStatusClass } from './orders.js';
import { createTextCell, unitLabel } from './ui.js';

const RECENT_ORDER_LIMIT = 5;
const TOP_PRODUCT_LIMIT = 5;

const bdtFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const longDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

let recentBody;
let recentWrap;
let recentEmpty;
let topBody;
let topWrap;
let topEmpty;
let lowStockList;
let lowStockEmpty;
let lowStockSummary;
let outOfStockList;
let outOfStockEmpty;
let outOfStockSummary;

/* Small helpers ----------------------------------------------------------- */

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatBdt(value) {
  return `৳${bdtFormatter.format(safeNumber(value))}`;
}

function toTimestamp(value) {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : shortDateFormatter.format(date);
}

function pluralize(count, singular, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

/* Calculations ------------------------------------------------------------ */

function calculateTotalProducts(products) {
  return products.length;
}

function calculateTotalOrders(orders) {
  return orders.length;
}

/** Revenue is recognised only when an order is Completed. */
function calculateTotalRevenue(orders) {
  return orders
    .filter((order) => order?.status === ORDER_STATUS.COMPLETED)
    .reduce((total, order) => total + safeNumber(order.totalAmount), 0);
}

/** Low stock means stock is above 0 but at or below the product threshold. */
function calculateLowStockProducts(products) {
  return products
    .filter((product) => getStockStatus(product) === 'low')
    .sort(
      (first, second) =>
        safeNumber(first.stock) - safeNumber(second.stock) ||
        String(first.name ?? '').localeCompare(String(second.name ?? '')),
    );
}

/** Out of stock means stock is exactly 0. */
function calculateOutOfStockProducts(products) {
  return products
    .filter((product) => getStockStatus(product) === 'out')
    .sort(
      (first, second) =>
        safeNumber(first.stock) - safeNumber(second.stock) ||
        String(first.name ?? '').localeCompare(String(second.name ?? '')),
    );
}

/** Newest first, without changing the stored order array. */
function getLatestOrders(orders) {
  return [...orders]
    .sort((first, second) => toTimestamp(second?.createdAt) - toTimestamp(first?.createdAt))
    .slice(0, RECENT_ORDER_LIMIT);
}

/**
 * Aggregates sold quantities and revenue by product ID.
 * Only Completed orders are included; Pending, Processing, and Cancelled
 * orders are excluded before any item is read.
 * The order item snapshot is used when a product was later removed.
 */
function calculateTopProducts(orders, products) {
  const productById = new Map(products.map((product) => [product.id, product]));
  const totals = new Map();

  orders
    .filter((order) => order?.status === ORDER_STATUS.COMPLETED)
    .forEach((order) => {
      (order.items ?? []).forEach((item) => {
        const productId = item?.productId;
        const quantity = Number(item?.quantity);

        if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
          return;
        }

        const product = productById.get(productId);
        const entry = totals.get(productId) ?? {
          productId,
          name: product?.name ?? item.productName ?? 'Removed product',
          sku: product?.sku ?? '—',
          quantity: 0,
          revenue: 0,
        };

        // The order item keeps the price paid at the time of sale.
        const subtotal = Number(item.subtotal);
        const price = Number(item.price);
        const revenue = Number.isFinite(subtotal)
          ? subtotal
          : Number.isFinite(price)
            ? price * quantity
            : 0;

        entry.quantity += quantity;
        entry.revenue += Number.isFinite(revenue) ? revenue : 0;
        totals.set(productId, entry);
      });
    });

  return [...totals.values()]
    .sort(
      (first, second) =>
        second.quantity - first.quantity ||
        second.revenue - first.revenue ||
        first.name.localeCompare(second.name),
    )
    .slice(0, TOP_PRODUCT_LIMIT);
}

/* Rendering --------------------------------------------------------------- */

function renderDate() {
  const element = document.querySelector('#dashboard-date');

  if (element) {
    element.textContent = longDateFormatter.format(new Date());
  }
}

function renderStats(products, orders, lowStockProducts, outOfStockProducts) {
  const values = {
    'total-products': calculateTotalProducts(products),
    'total-orders': calculateTotalOrders(orders),
    'total-revenue': formatBdt(calculateTotalRevenue(orders)),
    'low-stock': lowStockProducts.length,
  };

  Object.entries(values).forEach(([key, value]) => {
    const element = document.querySelector(`[data-stat="${key}"]`);

    if (element) {
      element.textContent = String(value);
    }
  });
}

function createRecentOrderRow(order) {
  const row = document.createElement('tr');

  const orderId = document.createElement('span');
  orderId.className = 'cell-primary';
  orderId.textContent = order.id ?? '—';

  const orderDate = document.createElement('span');
  orderDate.className = 'cell-secondary dashboard-order-date';
  orderDate.textContent = formatOrderDate(order.createdAt);

  const orderCell = document.createElement('td');
  orderCell.append(orderId, orderDate);

  const customerName = document.createElement('span');
  customerName.className = 'cell-primary';
  customerName.textContent = order.customerName ?? 'Unknown customer';

  const customerCell = document.createElement('td');

  if (order.customerEmail) {
    const customerEmail = document.createElement('span');
    customerEmail.className = 'cell-secondary';
    customerEmail.textContent = order.customerEmail;
    customerCell.append(customerName, customerEmail);
  } else {
    customerCell.append(customerName);
  }

  const dateCell = createTextCell(formatOrderDate(order.createdAt), 'dashboard-date-cell');
  const totalCell = createTextCell(formatBdt(order.totalAmount), 'dashboard-value');

  const status = document.createElement('span');
  status.className = `status-badge status-badge--${getStatusClass(order.status)}`;
  status.textContent = order.status ?? 'Unknown';

  const statusCell = document.createElement('td');
  statusCell.append(status);

  const action = document.createElement('a');
  action.className = 'dashboard-link';
  action.href = `order-details.html?id=${encodeURIComponent(order.id ?? '')}`;
  action.textContent = 'View details';
  action.setAttribute('aria-label', `View details for order ${order.id ?? ''}`);

  const actionCell = document.createElement('td');
  actionCell.className = 'dashboard-action';
  actionCell.append(action);

  row.append(orderCell, customerCell, dateCell, totalCell, statusCell, actionCell);
  return row;
}

function renderRecentOrders(orders) {
  const latestOrders = getLatestOrders(orders);

  recentBody.replaceChildren(...latestOrders.map(createRecentOrderRow));

  const hasOrders = latestOrders.length > 0;
  recentWrap.hidden = !hasOrders;
  recentEmpty.hidden = hasOrders;
}

function createTopProductRow(product) {
  const row = document.createElement('tr');

  const name = document.createElement('span');
  name.className = 'cell-primary';
  name.textContent = product.name;

  const nameCell = document.createElement('td');
  nameCell.append(name);

  const skuCell = createTextCell(product.sku, 'dashboard-sku');
  const quantityCell = createTextCell(
    `${product.quantity} ${unitLabel(product.quantity)}`,
    'dashboard-value',
  );
  const revenueCell = createTextCell(formatBdt(product.revenue), 'dashboard-value');

  row.append(nameCell, skuCell, quantityCell, revenueCell);
  return row;
}

function renderTopProducts(topProducts) {
  topBody.replaceChildren(...topProducts.map(createTopProductRow));

  const hasSales = topProducts.length > 0;
  topWrap.hidden = !hasSales;
  topEmpty.hidden = hasSales;
}

function createLowStockItem(product) {
  const item = document.createElement('li');
  item.className = 'low-stock-item';

  const info = document.createElement('div');
  info.className = 'low-stock-info';

  const name = document.createElement('span');
  name.className = 'low-stock-name';
  name.textContent = product.name ?? 'Unknown product';

  const meta = document.createElement('span');
  meta.className = 'low-stock-meta';
  meta.textContent = `${product.sku ?? '—'} · Threshold ${safeNumber(product.lowStockThreshold)}`;

  info.append(name, meta);

  const stock = safeNumber(product.stock);
  const count = document.createElement('span');
  count.className = 'low-stock-pill';
  count.textContent = `${stock} left`;

  item.append(info, count);
  return item;
}

function renderLowStock(lowStockProducts) {
  lowStockList.replaceChildren(...lowStockProducts.map(createLowStockItem));

  const hasLowStock = lowStockProducts.length > 0;
  lowStockList.hidden = !hasLowStock;
  lowStockEmpty.hidden = hasLowStock;
  lowStockSummary.textContent = hasLowStock
    ? `${lowStockProducts.length} ${pluralize(lowStockProducts.length, 'product')} ` +
      `${lowStockProducts.length === 1 ? 'is' : 'are'} at or below its low-stock threshold.`
    : 'No products are at or below their low-stock threshold.';
}

function createOutOfStockItem(product) {
  const item = document.createElement('li');
  item.className = 'low-stock-item out-of-stock-item';

  const info = document.createElement('div');
  info.className = 'low-stock-info';

  const name = document.createElement('span');
  name.className = 'low-stock-name';
  name.textContent = product.name ?? 'Unknown product';

  const meta = document.createElement('span');
  meta.className = 'low-stock-meta';
  meta.textContent = `${product.sku ?? '—'} · Threshold ${safeNumber(product.lowStockThreshold)}`;

  info.append(name, meta);

  const count = document.createElement('span');
  count.className = 'low-stock-pill out-of-stock-pill';
  count.textContent = 'Out of stock';

  item.append(info, count);
  return item;
}

function renderOutOfStock(outOfStockProducts) {
  outOfStockList.replaceChildren(...outOfStockProducts.map(createOutOfStockItem));

  const hasOutOfStock = outOfStockProducts.length > 0;
  outOfStockList.hidden = !hasOutOfStock;
  outOfStockEmpty.hidden = hasOutOfStock;
  outOfStockSummary.textContent = hasOutOfStock
    ? `${outOfStockProducts.length} ${pluralize(outOfStockProducts.length, 'product')} ` +
      `${outOfStockProducts.length === 1 ? 'is' : 'are'} out of stock.`
    : 'No products are out of stock.';
}

export const dashboard = {
  name: 'dashboard',

  init() {
    recentBody = document.querySelector('#recent-orders-body');

    if (!recentBody) {
      return;
    }

    recentWrap = document.querySelector('#recent-orders-wrap');
    recentEmpty = document.querySelector('#recent-orders-empty');
    topBody = document.querySelector('#top-products-body');
    topWrap = document.querySelector('#top-products-wrap');
    topEmpty = document.querySelector('#top-products-empty');
    lowStockList = document.querySelector('#low-stock-list');
    lowStockEmpty = document.querySelector('#low-stock-empty');
    lowStockSummary = document.querySelector('#low-stock-summary');
    outOfStockList = document.querySelector('#out-of-stock-list');
    outOfStockEmpty = document.querySelector('#out-of-stock-empty');
    outOfStockSummary = document.querySelector('#out-of-stock-summary');

    renderDate();

    const products = storage.getProducts();
    const orders = storage.getOrders();
    const lowStockProducts = calculateLowStockProducts(products);
    const outOfStockProducts = calculateOutOfStockProducts(products);

    renderStats(products, orders, lowStockProducts, outOfStockProducts);
    renderRecentOrders(orders);
    renderTopProducts(calculateTopProducts(orders, products));
    renderLowStock(lowStockProducts);
    renderOutOfStock(outOfStockProducts);
  },
};
