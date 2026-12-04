/**
 * order-details.js
 * Responsibility: the Order Details page.
 *
 * The order is selected with a URL query parameter, for example:
 * order-details.html?id=ORD-002
 *
 * The page shows full order information and only the actions that are valid
 * for the current status.
 */

import {
  ORDER_STATUS,
  cancelOrder,
  escapeHtml,
  formatCurrency,
  formatOrderDate,
  getOrderById,
  getStatusClass,
  updateOrderStatus,
} from './orders.js';

let currentOrderId = null;
let messageTimer = null;

/* Page helpers ------------------------------------------------------------ */

function getOrderIdFromUrl() {
  return new URLSearchParams(window.location.search).get('id');
}

function showMessage(text, type) {
  const element = document.querySelector('#details-message');

  if (!element) {
    return;
  }

  element.textContent = text;
  element.className = `page-message page-message--${type}`;
  element.hidden = false;

  window.clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => {
    element.hidden = true;
  }, 7000);
}

function getNextStatus(order) {
  if (order.status === ORDER_STATUS.PENDING) {
    return ORDER_STATUS.PROCESSING;
  }
  if (order.status === ORDER_STATUS.PROCESSING) {
    return ORDER_STATUS.COMPLETED;
  }
  return null;
}

function getActionLabel(nextStatus) {
  return nextStatus === ORDER_STATUS.PROCESSING ? 'Start processing' : 'Mark as completed';
}

/* Rendering --------------------------------------------------------------- */

function createItemRow(item) {
  return `
    <tr>
      <td>${escapeHtml(item.productName)}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${item.quantity}</td>
      <td>${formatCurrency(item.subtotal)}</td>
    </tr>
  `;
}

function renderActions(order) {
  const nextStatus = getNextStatus(order);

  if (nextStatus) {
    return `
      <button class="btn btn-primary" type="button" data-action="advance">
        ${getActionLabel(nextStatus)}
      </button>
      <button class="btn btn-danger" type="button" data-action="cancel">Cancel order</button>
    `;
  }

  if (order.status === ORDER_STATUS.COMPLETED) {
    return '<p class="details-locked">This order is completed. Its status can no longer be changed.</p>';
  }

  return '<p class="details-locked">This order was cancelled and its stock was restored.</p>';
}

function renderOrder(order) {
  const container = document.querySelector('#order-details');
  if (!container) {
    return;
  }

  currentOrderId = order.id;
  document.title = `Order ${order.id} | StockFlow`;

  const cancelledInfo = order.cancelledAt
    ? `
      <div class="detail-item">
        <span class="detail-label">Cancelled</span>
        <span class="detail-value">${escapeHtml(formatOrderDate(order.cancelledAt))}</span>
      </div>
    `
    : '';

  container.innerHTML = `
    <article class="card details-card">
      <div class="details-head">
        <div>
          <p class="details-kicker">Order ID</p>
          <h2>${escapeHtml(order.id)}</h2>
          <p class="details-date">Created ${escapeHtml(formatOrderDate(order.createdAt))}</p>
        </div>
        <span class="status-badge status-badge--${getStatusClass(order.status)}">${escapeHtml(order.status)}</span>
      </div>

      <div class="details-meta">
        <div class="detail-item detail-item--wide">
          <span class="detail-label">Customer</span>
          <span class="detail-value">${escapeHtml(order.customerName)}</span>
          <span class="detail-muted">${escapeHtml(order.customerEmail)}</span>
          <span class="detail-muted">${escapeHtml(order.customerPhone || 'No phone number')}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Total amount</span>
          <span class="detail-value">${formatCurrency(order.totalAmount)}</span>
        </div>
        ${cancelledInfo}
      </div>

      <h3 class="details-heading">Products</h3>
      <div class="table-container details-table-wrap">
        <table class="details-table">
          <caption class="sr-only">Products in order ${escapeHtml(order.id)}</caption>
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Unit price</th>
              <th scope="col">Quantity</th>
              <th scope="col">Subtotal</th>
            </tr>
          </thead>
          <tbody>${order.items.map(createItemRow).join('')}</tbody>
          <tfoot>
            <tr>
              <td colspan="3" class="details-total-label">Total</td>
              <td class="details-total-value">${formatCurrency(order.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div class="details-actions">${renderActions(order)}</div>
    </article>
  `;
}

function renderNotFound() {
  const container = document.querySelector('#order-details');
  if (!container) {
    return;
  }

  currentOrderId = null;
  document.title = 'Order not found | StockFlow';

  container.innerHTML = `
    <article class="card empty-state details-empty">
      <strong>Order not found</strong>
      <p>No order matches this link. It may have been removed.</p>
      <a class="btn btn-primary" href="orders.html">Back to orders</a>
    </article>
  `;
}

/* Actions ----------------------------------------------------------------- */

function handleActionResult(result) {
  if (!result.ok) {
    showMessage(result.message, 'error');
    return;
  }

  renderOrder(result.order);
  showMessage(result.message, 'success');
}

function handlePageClick(event) {
  const button = event.target.closest('[data-action]');
  const order = currentOrderId ? getOrderById(currentOrderId) : null;

  if (!button || !order) {
    return;
  }

  if (button.dataset.action === 'advance') {
    const nextStatus = getNextStatus(order);

    if (nextStatus) {
      handleActionResult(updateOrderStatus(order.id, nextStatus));
    }
    return;
  }

  if (button.dataset.action === 'cancel') {
    const confirmed = window.confirm(
      `Cancel order ${order.id}? The ordered quantities will be returned to stock.`,
    );

    if (confirmed) {
      handleActionResult(cancelOrder(order.id));
    }
  }
}

/* Page wiring ------------------------------------------------------------- */

export const orderDetails = {
  name: 'orderDetails',

  init() {
    const container = document.querySelector('#order-details');

    if (!container) {
      return;
    }

    const orderId = getOrderIdFromUrl();
    const order = orderId ? getOrderById(orderId) : null;

    if (order) {
      renderOrder(order);
    } else {
      renderNotFound();
    }

    container.addEventListener('click', handlePageClick);
  },
};
