/**
 * orders.js
 * Responsibility: order list rendering, period summary, and table filters.
 * Data is still local to this module; persistence arrives in a later stage.
 * Assets are resolved from this module so the page works from /pages/.
 */

const ORDERS = [
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Mst. Ratna',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 99',
    payment: 'cash on delivery',
    status: 'Confirm',
    avatar: 'customer-1.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Flories, Juanita',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 77',
    payment: 'cash on delivery',
    status: 'Confirm',
    avatar: 'customer-2.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Henry, Arthur',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 49',
    payment: 'cash on delivery',
    status: 'Cancel',
    avatar: 'customer-3.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Miles, Esther',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 90',
    payment: 'cash on delivery',
    status: 'Cancel',
    avatar: 'customer-4.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Black, Marvin',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 99',
    payment: 'cash on delivery',
    status: 'Warning',
    avatar: 'customer-5.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Nguyen, Shane',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 88',
    payment: 'cash on delivery',
    status: 'Confirm',
    avatar: 'customer-6.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Miles, Esther',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 90',
    payment: 'cash on delivery',
    status: 'Cancel',
    avatar: 'customer-4.jpg',
  },
  {
    product: 'i phone',
    category: 'Electronic product',
    customer: 'Black, Marvin',
    orderId: '# 01703044243',
    date: 'jan 01, 2025',
    amount: '$ 99',
    payment: 'cash on delivery',
    status: 'Warning',
    avatar: 'customer-5.jpg',
  },
];

const PERIOD_STATS = {
  weekly: { total: '892', new: '214', completed: '612', cancelled: '66' },
  monthly: { total: '3,922', new: '998', completed: '2,899', cancelled: '500' },
  yearly: { total: '38,922', new: '9,998', completed: '28,999', cancelled: '5,000' },
};

const STATUS_CLASS = {
  Confirm: 'confirm',
  Cancel: 'cancel',
  Warning: 'warning',
};

const state = {
  query: '',
  status: 'all',
};

function getVisibleOrders() {
  const query = state.query.trim().toLowerCase();

  return ORDERS.filter((order) => {
    const matchesQuery =
      !query ||
      [order.product, order.customer, order.orderId, order.status].some((value) =>
        value.toLowerCase().includes(query),
      );
    const matchesStatus = state.status === 'all' || order.status === state.status;

    return matchesQuery && matchesStatus;
  });
}

function createRow(order) {
  const row = document.createElement('tr');
  const statusClass = STATUS_CLASS[order.status] ?? 'confirm';
  const avatarUrl = new URL(`../assets/images/${order.avatar}`, import.meta.url).href;

  row.innerHTML = `
    <td>
      <span class="cell-primary">${order.product}</span>
      <span class="cell-secondary">${order.category}</span>
    </td>
    <td>
      <div class="customer-cell">
        <img class="customer-avatar" src="${avatarUrl}" alt="" width="30" height="30" loading="lazy">
        <div class="customer-info">
          <span class="cell-primary">${order.customer}</span>
          <span class="cell-secondary">${order.category}</span>
        </div>
      </div>
    </td>
    <td>
      <span class="cell-primary">${order.orderId}</span>
      <span class="cell-secondary">${order.date}</span>
    </td>
    <td>
      <span class="cell-primary">${order.amount}</span>
      <span class="cell-secondary">${order.payment}</span>
    </td>
    <td>
      <span class="status-badge status-badge--${statusClass}">${order.status}</span>
    </td>
    <td>
      <div class="action-cell">
        <button class="btn-details" type="button" aria-label="View details for order ${order.orderId}">Details</button>
        <button class="kebab" type="button" aria-label="More actions for order ${order.orderId}">
          <svg class="icon" aria-hidden="true"><use href="#i-dots"></use></svg>
        </button>
      </div>
    </td>
  `;

  return row;
}

function renderRows() {
  const tbody = document.querySelector('#orders-body');
  const statusMessage = document.querySelector('#orders-status');
  if (!tbody) {
    return;
  }

  const visibleOrders = getVisibleOrders();

  if (visibleOrders.length === 0) {
    const emptyRow = document.createElement('tr');
    emptyRow.innerHTML = '<td class="empty-state" colspan="6">No orders match your filters.</td>';
    tbody.replaceChildren(emptyRow);
  } else {
    tbody.replaceChildren(...visibleOrders.map(createRow));
  }

  if (statusMessage) {
    statusMessage.textContent = `${visibleOrders.length} order${visibleOrders.length === 1 ? '' : 's'} shown.`;
  }
}

function updateStats(period) {
  const stats = PERIOD_STATS[period] ?? PERIOD_STATS.monthly;

  Object.entries(stats).forEach(([key, value]) => {
    const element = document.querySelector(`[data-stat="${key}"]`);
    if (element) {
      element.textContent = value;
    }
  });
}

export const orders = {
  name: 'orders',
  init() {
    const searchInput = document.querySelector('#order-search');
    const statusFilter = document.querySelector('#status-filter');
    const tabs = document.querySelectorAll('.period-tab');

    if (!document.querySelector('#orders-body')) {
      return;
    }

    renderRows();

    searchInput?.addEventListener('input', (event) => {
      state.query = event.target.value;
      renderRows();
    });

    statusFilter?.addEventListener('change', (event) => {
      state.status = event.target.value;
      renderRows();
    });

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((item) => {
          const isActive = item === tab;
          item.classList.toggle('is-active', isActive);
          item.setAttribute('aria-selected', String(isActive));
        });

        updateStats(tab.dataset.period);
      });
    });
  },
};
