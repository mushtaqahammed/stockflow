/**
 * orders.js
 * Responsibility: order data shared by the three order pages, plus the
 * Orders list page itself.
 *
 * Business rules:
 * - Creating an order checks stock first, then reduces it.
 * - Insufficient stock rejects the whole order, so stock never goes negative.
 * - Cancelling restores stock once and protects Completed orders.
 * - Pending -> Processing -> Completed is the only forward workflow.
 */

import { storage } from './storage.js';
import { recordActivity } from './activity-log.js';

export const ORDER_STATUS = Object.freeze({
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
});

/**
 * Only these status moves are allowed. Cancelling goes through
 * cancelOrder() so stock restoration always uses one code path.
 */
const ALLOWED_NEXT_STATUS = Object.freeze({
  [ORDER_STATUS.PENDING]: Object.freeze([ORDER_STATUS.PROCESSING]),
  [ORDER_STATUS.PROCESSING]: Object.freeze([ORDER_STATUS.COMPLETED]),
  [ORDER_STATUS.COMPLETED]: Object.freeze([]),
  [ORDER_STATUS.CANCELLED]: Object.freeze([]),
});

const STATUS_CLASS = Object.freeze({
  [ORDER_STATUS.PENDING]: 'pending',
  [ORDER_STATUS.PROCESSING]: 'processing',
  [ORDER_STATUS.COMPLETED]: 'completed',
  [ORDER_STATUS.CANCELLED]: 'cancelled',
});

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/* Shared helpers ---------------------------------------------------------- */

export function formatCurrency(value) {
  const amount = Number(value);
  return currencyFormatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const replacements = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return replacements[character];
  });
}

export function getStatusClass(status) {
  return STATUS_CLASS[status] ?? 'pending';
}

/* Order data -------------------------------------------------------------- */

function getOrders() {
  return storage.getOrders();
}

export function getOrderById(orderId) {
  return getOrders().find((order) => order.id === orderId) ?? null;
}

function getUnitCount(order) {
  return order.items.reduce((total, item) => total + item.quantity, 0);
}

function generateOrderId(orders) {
  const highestNumber = orders.reduce((highest, order) => {
    const match = /^ORD-(\d+)$/.exec(order.id);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);

  let nextNumber = highestNumber + 1;
  let orderId = `ORD-${String(nextNumber).padStart(3, '0')}`;

  // Keep increasing until the ID is unused.
  while (orders.some((order) => order.id === orderId)) {
    nextNumber += 1;
    orderId = `ORD-${String(nextNumber).padStart(3, '0')}`;
  }

  return orderId;
}

function fail(message) {
  return { ok: false, message };
}

/**
 * Creates an order and reduces product stock.
 * @param {{ customerName: string, customerEmail: string, customerPhone: string, items: Array<{ productId: string, quantity: number }> }} input
 * @returns {{ ok: true, order: object } | { ok: false, message: string }}
 */
export function createOrder({ customerName, customerEmail, customerPhone, items }) {
  const name = String(customerName ?? '').trim();
  const email = String(customerEmail ?? '').trim();
  const phone = String(customerPhone ?? '').trim();

  if (name.length < 2) {
    return fail('Enter a customer name with at least 2 characters.');
  }

  if (!EMAIL_PATTERN.test(email)) {
    return fail('Enter a valid customer email address.');
  }

  if (!Array.isArray(items) || items.length === 0) {
    return fail('Add at least one product to the order.');
  }

  const products = storage.getProducts();
  const requestedQuantities = new Map();

  // Combine repeated products so their total quantity is checked correctly.
  for (const line of items) {
    const productId = line?.productId;
    const quantity = Number(line?.quantity);
    const product = products.find((entry) => entry.id === productId);

    if (!product) {
      return fail('One of the selected products is no longer available.');
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return fail('Every product quantity must be a whole number greater than 0.');
    }

    requestedQuantities.set(productId, (requestedQuantities.get(productId) ?? 0) + quantity);
  }

  const orderItems = [];

  for (const [productId, quantity] of requestedQuantities) {
    const product = products.find((entry) => entry.id === productId);

    if (quantity > product.stock) {
      return fail(
        `Not enough stock for ${product.name}: requested ${quantity}, available ${product.stock}.`,
      );
    }

    orderItems.push({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      subtotal: product.price * quantity,
    });
  }

  const orders = getOrders();

  const order = {
    id: generateOrderId(orders),
    customerName: name,
    customerEmail: email,
    customerPhone: phone,
    items: orderItems,
    totalAmount: orderItems.reduce((total, item) => total + item.subtotal, 0),
    status: ORDER_STATUS.PENDING,
    createdAt: new Date().toISOString(),
    cancelledAt: null,
  };

  const updatedProducts = products.map((product) => {
    const quantity = requestedQuantities.get(product.id);
    return quantity ? { ...product, stock: product.stock - quantity } : product;
  });

  storage.saveProducts(updatedProducts);
  storage.saveOrders([order, ...orders]);

  recordActivity(
    `New order ${order.id} created for ${order.customerName} — ${formatCurrency(order.totalAmount)}.`,
    'order-created',
  );

  return { ok: true, order };
}

/**
 * Moves an order one step forward: Pending -> Processing -> Completed.
 * Completed and Cancelled orders are locked.
 */
export function updateOrderStatus(orderId, nextStatus) {
  if (nextStatus === ORDER_STATUS.CANCELLED) {
    return cancelOrder(orderId);
  }

  const orders = getOrders();
  const order = orders.find((entry) => entry.id === orderId);

  if (!order) {
    return fail('That order was not found.');
  }

  if (order.status === nextStatus) {
    return fail(`Order ${order.id} is already ${nextStatus}.`);
  }

  if (order.status === ORDER_STATUS.COMPLETED) {
    return fail(`Order ${order.id} is Completed and cannot be changed.`);
  }

  if (order.status === ORDER_STATUS.CANCELLED) {
    return fail(`Order ${order.id} is Cancelled and cannot be changed.`);
  }

  const allowedStatuses = ALLOWED_NEXT_STATUS[order.status] ?? [];

  if (!allowedStatuses.includes(nextStatus)) {
    return fail(`Order ${order.id} cannot move from ${order.status} to ${nextStatus}.`);
  }

  const updatedOrder = { ...order, status: nextStatus };

  storage.saveOrders(orders.map((entry) => (entry.id === orderId ? updatedOrder : entry)));

  recordActivity(
    `Order ${order.id} status updated from ${order.status} to ${nextStatus}.`,
    'order-status',
  );

  return {
    ok: true,
    order: updatedOrder,
    message: `Order ${order.id} moved to ${nextStatus}.`,
  };
}

/**
 * Cancels a Pending or Processing order and restores its stock.
 * Calling this twice does nothing the second time.
 */
export function cancelOrder(orderId) {
  const orders = getOrders();
  const order = orders.find((entry) => entry.id === orderId);

  if (!order) {
    return fail('That order was not found.');
  }

  if (order.status === ORDER_STATUS.CANCELLED) {
    return fail(`Order ${order.id} is already Cancelled. Stock is restored only once.`);
  }

  if (order.status === ORDER_STATUS.COMPLETED) {
    return fail(`Order ${order.id} is Completed and cannot be cancelled.`);
  }

  const products = storage.getProducts();
  let restoredUnits = 0;

  const updatedProducts = products.map((product) => {
    const orderedItem = order.items.find((item) => item.productId === product.id);

    if (!orderedItem) {
      return product;
    }

    restoredUnits += orderedItem.quantity;
    return { ...product, stock: product.stock + orderedItem.quantity };
  });

  const cancelledOrder = {
    ...order,
    status: ORDER_STATUS.CANCELLED,
    cancelledAt: new Date().toISOString(),
  };

  storage.saveProducts(updatedProducts);
  storage.saveOrders(orders.map((entry) => (entry.id === orderId ? cancelledOrder : entry)));

  recordActivity(`Order ${order.id} cancelled for ${order.customerName}.`, 'order-cancelled');

  if (restoredUnits > 0) {
    recordActivity(
      `Stock restored for order ${order.id} (${restoredUnits} unit${restoredUnits === 1 ? '' : 's'}).`,
      'stock-restored',
    );
  }

  return {
    ok: true,
    order: cancelledOrder,
    message: `Order ${order.id} cancelled and stock restored.`,
  };
}

/* Orders list page ------------------------------------------------------- */

const listState = {
  query: '',
  status: 'all',
};

let messageTimer = null;

function sortNewestFirst(orders) {
  return [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getVisibleOrders(orders) {
  const query = listState.query.trim().toLowerCase();

  return orders.filter((order) => {
    const searchableValues = [
      order.id,
      order.customerName,
      order.customerEmail,
      order.customerPhone,
      ...order.items.map((item) => item.productName),
    ];

    const matchesQuery =
      !query || searchableValues.some((value) => String(value ?? '').toLowerCase().includes(query));
    const matchesStatus = listState.status === 'all' || order.status === listState.status;

    return matchesQuery && matchesStatus;
  });
}

function renderStats() {
  const orders = getOrders();
  const counts = {
    total: orders.length,
    pending: 0,
    processing: 0,
    completed: 0,
  };

  orders.forEach((order) => {
    if (order.status === ORDER_STATUS.PENDING) {
      counts.pending += 1;
    } else if (order.status === ORDER_STATUS.PROCESSING) {
      counts.processing += 1;
    } else if (order.status === ORDER_STATUS.COMPLETED) {
      counts.completed += 1;
    }
  });

  Object.entries(counts).forEach(([key, value]) => {
    const element = document.querySelector(`[data-stat="${key}"]`);
    if (element) {
      element.textContent = String(value);
    }
  });
}

function createOrderRow(order) {
  const firstProduct = order.items[0]?.productName ?? 'No items';
  const extraProducts = order.items.length > 1 ? ` +${order.items.length - 1} more` : '';
  const unitCount = getUnitCount(order);
  const initial = (order.customerName.trim()[0] || '?').toUpperCase();

  return `
    <tr>
      <td>
        <span class="cell-primary">${escapeHtml(order.id)}</span>
        <span class="cell-secondary">${escapeHtml(formatOrderDate(order.createdAt))}</span>
      </td>
      <td>
        <div class="customer-cell">
          <span class="customer-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
          <div class="customer-info">
            <span class="cell-primary">${escapeHtml(order.customerName)}</span>
            <span class="cell-secondary">${escapeHtml(order.customerEmail)}</span>
          </div>
        </div>
      </td>
      <td>
        <span class="cell-primary">${escapeHtml(firstProduct)}${escapeHtml(extraProducts)}</span>
        <span class="cell-secondary">${unitCount} unit${unitCount === 1 ? '' : 's'}</span>
      </td>
      <td>
        <span class="cell-primary">${formatCurrency(order.totalAmount)}</span>
        <span class="cell-secondary">${order.items.length} line${order.items.length === 1 ? '' : 's'}</span>
      </td>
      <td>
        <span class="status-badge status-badge--${getStatusClass(order.status)}">${escapeHtml(order.status)}</span>
      </td>
      <td>
        <a class="btn-details" href="order-details.html?id=${encodeURIComponent(order.id)}">View details</a>
      </td>
    </tr>
  `;
}

function renderTable() {
  const tbody = document.querySelector('#orders-body');
  const statusRegion = document.querySelector('#orders-status');

  if (!tbody) {
    return;
  }

  const orders = sortNewestFirst(getOrders());
  const visibleOrders = getVisibleOrders(orders);

  if (orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <strong>No orders yet</strong>
            <p>Create your first order to see it listed here.</p>
            <a class="btn btn-primary" href="create-order.html">Create order</a>
          </div>
        </td>
      </tr>
    `;
  } else if (visibleOrders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <strong>No matching orders</strong>
            <p>Try a different search term or status filter.</p>
          </div>
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = visibleOrders.map(createOrderRow).join('');
  }

  if (statusRegion) {
    statusRegion.textContent = `${visibleOrders.length} order${visibleOrders.length === 1 ? '' : 's'} shown.`;
  }
}

function showMessage(text, type) {
  const element = document.querySelector('#orders-message');

  if (!element) {
    return;
  }

  element.textContent = text;
  element.className = `page-message page-message--${type}`;
  element.hidden = false;

  window.clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => {
    element.hidden = true;
  }, 8000);
}

/**
 * create-order.html redirects here with ?created=ORD-005. Show the success
 * message, then remove the parameter so refreshing does not repeat it.
 */
function showCreatedMessage() {
  const params = new URLSearchParams(window.location.search);
  const createdId = params.get('created');

  if (!createdId) {
    return;
  }

  const order = getOrderById(createdId);

  showMessage(
    order
      ? `Order ${order.id} created successfully. Stock has been updated.`
      : `Order ${createdId} was created successfully.`,
    'success',
  );

  params.delete('created');
  const query = params.toString();
  window.history.replaceState(null, '', `orders.html${query ? `?${query}` : ''}`);
}

export const orders = {
  name: 'orders',

  init() {
    const tbody = document.querySelector('#orders-body');

    if (!tbody) {
      return;
    }

    renderStats();
    renderTable();
    showCreatedMessage();

    document.querySelector('#order-search')?.addEventListener('input', (event) => {
      listState.query = event.target.value;
      renderTable();
    });

    document.querySelector('#status-filter')?.addEventListener('change', (event) => {
      listState.status = event.target.value;
      renderTable();
    });
  },
};
