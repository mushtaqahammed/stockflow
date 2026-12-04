/**
 * inventory.js
 * Responsibility: inventory dashboard, stock table, adjustments, and history.
 *
 * Products and orders share the same records in storage.js, so stock changed
 * here is immediately visible to the Orders module (and the other way around).
 */

import { storage, createId } from './storage.js';
import { recordActivity } from './activity-log.js';

const STATUS_LABELS = {
  in: 'In stock',
  low: 'Low stock',
  out: 'Out of stock',
};

const TYPE_LABELS = {
  increase: 'Increase',
  decrease: 'Decrease',
};

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

let products = [];
let adjustments = [];

let searchInput;
let filterSelect;
let tableBody;
let tableWrap;
let emptyState;
let emptyTitle;
let statusText;
let productSelect;
let typeSelect;
let quantityInput;
let reasonInput;
let adjustForm;
let preview;
let adjustMessage;
let pageMessage;
let historyBody;
let historyWrap;
let historyEmpty;
let historyCount;

/* Data helpers ------------------------------------------------------------ */

/**
 * One product can only have one status:
 * out (0 left), low (at or below its threshold), or in (above the threshold).
 */
function getStockStatus(product) {
  if (product.stock === 0) {
    return 'out';
  }
  if (product.stock <= product.lowStockThreshold) {
    return 'low';
  }
  return 'in';
}

function findProduct(productId) {
  return products.find((product) => product.id === productId);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown time' : dateFormatter.format(date);
}

function unitLabel(quantity) {
  return quantity === 1 ? 'unit' : 'units';
}

function getVisibleProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const filter = filterSelect.value;

  return products.filter((product) => {
    const matchesQuery =
      query === '' ||
      product.name.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query);

    return matchesQuery && (filter === 'all' || getStockStatus(product) === filter);
  });
}

/* Messages ---------------------------------------------------------------- */

function setMessage(element, text, variant, baseClass) {
  element.textContent = text;
  element.className = `${baseClass} ${baseClass}--${variant}`;
  element.hidden = false;
}

function hideMessage(element) {
  element.textContent = '';
  element.hidden = true;
}

/* Statistics -------------------------------------------------------------- */

function renderStats() {
  const counts = { total: products.length, in: 0, low: 0, out: 0 };

  products.forEach((product) => {
    counts[getStockStatus(product)] += 1;
  });

  document.querySelector('[data-stat="total"]').textContent = String(counts.total);
  document.querySelector('[data-stat="in-stock"]').textContent = String(counts.in);
  document.querySelector('[data-stat="low-stock"]').textContent = String(counts.low);
  document.querySelector('[data-stat="out-stock"]').textContent = String(counts.out);
}

/* Product table ----------------------------------------------------------- */

function createTextCell(text, className = '') {
  const cell = document.createElement('td');
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}

function createProductCell(product) {
  const cell = document.createElement('td');

  const name = document.createElement('span');
  name.className = 'cell-primary';
  name.textContent = product.name;

  const id = document.createElement('span');
  id.className = 'cell-secondary';
  id.textContent = product.id;

  cell.append(name, id);
  return cell;
}

function createStatusCell(product) {
  const status = getStockStatus(product);
  const cell = document.createElement('td');
  const badge = document.createElement('span');

  badge.className = `status-badge stock-status--${status}`;
  badge.textContent = STATUS_LABELS[status];

  cell.append(badge);
  return cell;
}

function createThresholdCell(product) {
  const cell = document.createElement('td');
  const editor = document.createElement('div');

  editor.className = 'threshold-editor';

  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.value = String(product.lowStockThreshold);
  input.className = 'threshold-input';
  input.dataset.thresholdInput = product.id;
  input.setAttribute('aria-label', `Low stock threshold for ${product.name}`);

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'btn btn-secondary btn-small';
  saveButton.textContent = 'Save';
  saveButton.dataset.saveThreshold = product.id;
  saveButton.setAttribute('aria-label', `Save low stock threshold for ${product.name}`);

  editor.append(input, saveButton);
  cell.append(editor);
  return cell;
}

function createAdjustButton(product, type) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-secondary btn-small';
  button.textContent = type === 'increase' ? 'Add' : 'Remove';
  button.dataset.adjustProduct = product.id;
  button.dataset.adjustType = type;
  button.setAttribute(
    'aria-label',
    `${type === 'increase' ? 'Add stock to' : 'Remove stock from'} ${product.name}`,
  );
  return button;
}

function createActionsCell(product) {
  const cell = document.createElement('td');
  const actions = document.createElement('div');

  actions.className = 'row-actions';
  actions.append(createAdjustButton(product, 'increase'), createAdjustButton(product, 'decrease'));

  cell.append(actions);
  return cell;
}

function createProductRow(product) {
  const row = document.createElement('tr');
  row.dataset.productId = product.id;

  row.append(
    createProductCell(product),
    createTextCell(product.sku, 'sku-cell'),
    createTextCell(product.category),
    createTextCell(`${product.stock} ${unitLabel(product.stock)}`, 'stock-count'),
    createThresholdCell(product),
    createStatusCell(product),
    createActionsCell(product),
  );

  return row;
}

function renderTable() {
  const visibleProducts = getVisibleProducts();

  tableBody.replaceChildren(...visibleProducts.map(createProductRow));

  const hasMatches = visibleProducts.length > 0;
  tableWrap.hidden = !hasMatches;
  emptyState.hidden = hasMatches;
  emptyTitle.textContent =
    products.length === 0 ? 'No products yet' : 'No products match your search';

  statusText.textContent = `Showing ${visibleProducts.length} of ${products.length} products.`;
}

/* Adjustment form --------------------------------------------------------- */

function renderProductOptions() {
  const selectedId = productSelect.value;

  productSelect.replaceChildren();

  products.forEach((product) => {
    const option = document.createElement('option');
    option.value = product.id;
    option.textContent = `${product.name} (${product.sku}) — ${product.stock} in stock`;
    productSelect.append(option);
  });

  // Keep the current choice if that product still exists.
  if (products.some((product) => product.id === selectedId)) {
    productSelect.value = selectedId;
  }
}

function updatePreview() {
  const product = findProduct(productSelect.value);
  const type = typeSelect.value;
  const quantity = Number(quantityInput.value);

  preview.classList.remove('stock-preview--invalid');

  if (!product) {
    preview.textContent = 'Select a product to preview the new stock.';
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    preview.textContent = `Current stock: ${product.stock}. Enter a whole number greater than 0.`;
    return;
  }

  const newStock = type === 'increase' ? product.stock + quantity : product.stock - quantity;

  if (newStock < 0) {
    preview.textContent = `Current stock: ${product.stock} — not enough stock to remove ${quantity}.`;
    preview.classList.add('stock-preview--invalid');
    return;
  }

  preview.textContent = `Current stock: ${product.stock} → New stock: ${newStock}`;
}

function showAdjustError(message) {
  setMessage(adjustMessage, message, 'error', 'form-message');
}

function handleAdjustSubmit(event) {
  event.preventDefault();
  hideMessage(adjustMessage);

  const product = findProduct(productSelect.value);
  const type = typeSelect.value === 'decrease' ? 'decrease' : 'increase';
  const quantity = Number(quantityInput.value);
  const reason = reasonInput.value.trim();

  // Validate everything before touching stock.
  if (!product) {
    showAdjustError('Choose a product to adjust.');
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    showAdjustError('Quantity must be a whole number greater than 0.');
    quantityInput.focus();
    return;
  }

  if (reason === '') {
    showAdjustError('Enter a reason, such as New Purchase or Damaged.');
    reasonInput.focus();
    return;
  }

  if (type === 'decrease' && quantity > product.stock) {
    showAdjustError(
      `Cannot remove ${quantity} ${unitLabel(quantity)}. ${product.name} only has ${product.stock} in stock.`,
    );
    quantityInput.focus();
    return;
  }

  const previousStock = product.stock;
  const newStock = type === 'increase' ? previousStock + quantity : previousStock - quantity;
  const verb = type === 'increase' ? 'Add' : 'Remove';
  const preposition = type === 'increase' ? 'to' : 'from';

  // Stock changes are important, so ask before saving.
  const confirmed = window.confirm(
    `${verb} ${quantity} ${unitLabel(quantity)} ${preposition} ${product.name}?\n\n` +
      `Stock: ${previousStock} → ${newStock}`,
  );

  if (!confirmed) {
    return;
  }

  product.stock = newStock;
  storage.saveProducts(products);

  const adjustment = {
    id: createId('ADJ'),
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    type,
    quantity,
    previousStock,
    newStock,
    reason,
    createdAt: new Date().toISOString(),
  };

  // Newest adjustment stays at the top of the history list.
  adjustments = [adjustment, ...adjustments];
  storage.saveAdjustments(adjustments);

  recordActivity(
    `${type === 'increase' ? 'Increased' : 'Decreased'} ${product.name} (${product.sku}) by ` +
      `${quantity} ${unitLabel(quantity)}. Stock: ${previousStock} → ${newStock}. Reason: ${reason}.`,
    type === 'increase' ? 'stock-increased' : 'stock-decreased',
  );

  quantityInput.value = '1';
  reasonInput.value = '';

  renderStats();
  renderProductOptions();
  renderTable();
  renderHistory();
  updatePreview();

  setMessage(
    adjustMessage,
    `${type === 'increase' ? 'Added' : 'Removed'} ${quantity} ${unitLabel(quantity)}. ` +
      `${product.name} stock is now ${newStock}.`,
    'success',
    'form-message',
  );
}

/* Low-stock threshold ----------------------------------------------------- */

function saveThreshold(productId) {
  const product = findProduct(productId);
  const input = tableBody.querySelector(`[data-threshold-input="${productId}"]`);

  if (!product || !input) {
    return;
  }

  const nextThreshold = Number(input.value);

  if (input.value.trim() === '' || !Number.isInteger(nextThreshold) || nextThreshold < 0) {
    setMessage(
      pageMessage,
      'Low-stock threshold must be a whole number of 0 or more.',
      'error',
      'page-message',
    );
    input.focus();
    return;
  }

  const previousThreshold = product.lowStockThreshold;

  if (nextThreshold === previousThreshold) {
    setMessage(
      pageMessage,
      `${product.name} already uses a threshold of ${previousThreshold}.`,
      'info',
      'page-message',
    );
    return;
  }

  product.lowStockThreshold = nextThreshold;
  storage.saveProducts(products);

  recordActivity(
    `Low-stock threshold for ${product.name} (${product.sku}) changed from ` +
      `${previousThreshold} to ${nextThreshold}.`,
    'threshold-updated',
  );

  setMessage(
    pageMessage,
    `${product.name} threshold updated from ${previousThreshold} to ${nextThreshold}.`,
    'success',
    'page-message',
  );

  renderStats();
  renderTable();
  updatePreview();
}

/* Stock history ----------------------------------------------------------- */

function createHistoryRow(adjustment) {
  const row = document.createElement('tr');

  const typeCell = document.createElement('td');
  const typeBadge = document.createElement('span');
  typeBadge.className = `adjustment-type adjustment-type--${adjustment.type}`;
  typeBadge.textContent = TYPE_LABELS[adjustment.type] ?? adjustment.type;
  typeCell.append(typeBadge);

  const sign = adjustment.type === 'increase' ? '+' : '-';

  row.append(
    createTextCell(formatDate(adjustment.createdAt), 'history-date'),
    createTextCell(adjustment.productName),
    createTextCell(adjustment.sku, 'sku-cell'),
    typeCell,
    createTextCell(`${sign}${adjustment.quantity}`, `history-quantity history-quantity--${adjustment.type}`),
    createTextCell(String(adjustment.previousStock)),
    createTextCell(String(adjustment.newStock), 'history-new-stock'),
    createTextCell(adjustment.reason),
  );

  return row;
}

function renderHistory() {
  const sorted = [...adjustments].sort(
    (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
  );

  historyBody.replaceChildren(...sorted.map(createHistoryRow));
  historyCount.textContent = `${sorted.length} adjustment${sorted.length === 1 ? '' : 's'}`;
  historyWrap.hidden = sorted.length === 0;
  historyEmpty.hidden = sorted.length > 0;
}

/* Events ------------------------------------------------------------------ */

function preselectAdjustment(productId, type) {
  productSelect.value = productId;
  typeSelect.value = type === 'decrease' ? 'decrease' : 'increase';
  updatePreview();

  document.querySelector('#adjust-stock').scrollIntoView({ behavior: 'smooth', block: 'start' });
  quantityInput.focus({ preventScroll: true });
}

function bindEvents() {
  searchInput.addEventListener('input', renderTable);
  filterSelect.addEventListener('change', renderTable);

  document.querySelector('#clear-inventory-filters').addEventListener('click', () => {
    searchInput.value = '';
    filterSelect.value = 'all';
    renderTable();
    searchInput.focus();
  });

  productSelect.addEventListener('change', updatePreview);
  typeSelect.addEventListener('change', updatePreview);
  quantityInput.addEventListener('input', updatePreview);
  adjustForm.addEventListener('submit', handleAdjustSubmit);

  // Rows are re-rendered often, so listen on the table body instead.
  tableBody.addEventListener('click', (event) => {
    const saveButton = event.target.closest('[data-save-threshold]');
    if (saveButton) {
      saveThreshold(saveButton.dataset.saveThreshold);
      return;
    }

    const adjustButton = event.target.closest('[data-adjust-product]');
    if (adjustButton) {
      preselectAdjustment(adjustButton.dataset.adjustProduct, adjustButton.dataset.adjustType);
    }
  });

  tableBody.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') {
      return;
    }

    const thresholdInput = event.target.closest('[data-threshold-input]');
    if (!thresholdInput) {
      return;
    }

    event.preventDefault();
    saveThreshold(thresholdInput.dataset.thresholdInput);
  });
}

export const inventory = {
  name: 'inventory',

  init() {
    products = storage.getProducts();
    adjustments = storage.getAdjustments();

    searchInput = document.querySelector('#inventory-search');
    filterSelect = document.querySelector('#inventory-filter');
    tableBody = document.querySelector('#inventory-body');
    tableWrap = document.querySelector('#inventory-table-wrap');
    emptyState = document.querySelector('#inventory-empty');
    emptyTitle = document.querySelector('#inventory-empty-title');
    statusText = document.querySelector('#inventory-status');
    productSelect = document.querySelector('#adjust-product');
    typeSelect = document.querySelector('#adjust-type');
    quantityInput = document.querySelector('#adjust-quantity');
    reasonInput = document.querySelector('#adjust-reason');
    adjustForm = document.querySelector('#adjust-form');
    preview = document.querySelector('#adjust-preview');
    adjustMessage = document.querySelector('#adjust-message');
    pageMessage = document.querySelector('#inventory-message');
    historyBody = document.querySelector('#history-body');
    historyWrap = document.querySelector('#history-table-wrap');
    historyEmpty = document.querySelector('#history-empty');
    historyCount = document.querySelector('#history-count');

    if (!tableBody) {
      return;
    }

    bindEvents();
    renderStats();
    renderProductOptions();
    renderTable();
    renderHistory();
    updatePreview();
  },
};
