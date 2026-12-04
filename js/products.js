/**
 * products.js
 * Responsibility: product catalog create, read, update, delete, search,
 * category filtering, and sorting.
 *
 * Products live in the shared stockflow:products key. Inventory and Orders
 * read the same records, so name, SKU, price, and stock changes stay in sync.
 * Existing orders keep their own product snapshots, and products used by an
 * order cannot be deleted.
 */

import { storage, createId, getStockStatus, STOCK_STATUS_LABELS } from './storage.js';
import { recordActivity } from './activity-log.js';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

let productList = [];

const listState = {
  query: '',
  category: 'all',
  sort: 'default',
  editingId: null,
};

let addButton;
let formCard;
let formTitle;
let form;
let submitButton;
let cancelButton;
let nameInput;
let skuInput;
let categoryInput;
let priceInput;
let stockInput;
let thresholdInput;
let nameError;
let skuError;
let categoryError;
let priceError;
let stockError;
let thresholdError;
let categorySuggestions;
let formMessage;
let pageMessage;
let searchInput;
let categoryFilter;
let sortSelect;
let tableBody;
let tableWrap;
let emptyState;
let emptyTitle;
let emptyHint;
let statusText;

/* Small helpers ----------------------------------------------------------- */

function formatPrice(value) {
  const price = Number(value);
  return currencyFormatter.format(Number.isFinite(price) ? price : 0);
}

function unitLabel(quantity) {
  return quantity === 1 ? 'unit' : 'units';
}

function findProduct(productId) {
  return productList.find((product) => product.id === productId);
}

function getCategories() {
  return [...new Set(productList.map((product) => product.category))].sort((first, second) =>
    first.localeCompare(second),
  );
}

function setMessage(element, text, variant, baseClass) {
  element.textContent = text;
  element.className = `${baseClass} ${baseClass}--${variant}`;
  element.hidden = false;
}

function hideMessage(element) {
  element.textContent = '';
  element.hidden = true;
}

function showPageMessage(text, variant) {
  setMessage(pageMessage, text, variant, 'page-message');
}

/* Statistics -------------------------------------------------------------- */

function renderStats() {
  const counts = { total: productList.length, in: 0, low: 0, out: 0 };

  productList.forEach((product) => {
    counts[getStockStatus(product)] += 1;
  });

  document.querySelector('[data-stat="total"]').textContent = String(counts.total);
  document.querySelector('[data-stat="in-stock"]').textContent = String(counts.in);
  document.querySelector('[data-stat="low-stock"]').textContent = String(counts.low);
  document.querySelector('[data-stat="out-stock"]').textContent = String(counts.out);
}

/* Category filter --------------------------------------------------------- */

function renderCategoryOptions() {
  const categories = getCategories();

  categoryFilter.replaceChildren();
  categorySuggestions.replaceChildren();

  const allOption = document.createElement('option');
  allOption.value = 'all';
  allOption.textContent = 'All categories';
  categoryFilter.append(allOption);

  categories.forEach((category) => {
    const filterOption = document.createElement('option');
    filterOption.value = category;
    filterOption.textContent = category;
    categoryFilter.append(filterOption);

    const suggestion = document.createElement('option');
    suggestion.value = category;
    categorySuggestions.append(suggestion);
  });

  // A deleted or renamed category should not leave a filter showing nothing.
  if (listState.category !== 'all' && !categories.includes(listState.category)) {
    listState.category = 'all';
  }

  categoryFilter.value = listState.category;
}

/* Product table ----------------------------------------------------------- */

function getVisibleProducts() {
  const query = listState.query.trim().toLowerCase();
  const category = listState.category;

  const filtered = productList.filter((product) => {
    const matchesQuery =
      query === '' ||
      product.name.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query);

    return matchesQuery && (category === 'all' || product.category === category);
  });

  // Filtering already returns a new array; copy again so sorting never touches
  // the saved product order.
  const sorted = [...filtered];

  switch (listState.sort) {
    case 'price-asc':
      sorted.sort((first, second) => first.price - second.price || first.name.localeCompare(second.name));
      break;
    case 'price-desc':
      sorted.sort((first, second) => second.price - first.price || first.name.localeCompare(second.name));
      break;
    case 'stock-asc':
      sorted.sort((first, second) => first.stock - second.stock || first.name.localeCompare(second.name));
      break;
    case 'stock-desc':
      sorted.sort((first, second) => second.stock - first.stock || first.name.localeCompare(second.name));
      break;
    default:
      break;
  }

  return sorted;
}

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
  badge.textContent = STOCK_STATUS_LABELS[status];

  cell.append(badge);
  return cell;
}

function createActionsCell(product) {
  const cell = document.createElement('td');
  const actions = document.createElement('div');

  actions.className = 'product-actions';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'btn btn-secondary btn-small';
  editButton.textContent = 'Edit';
  editButton.dataset.editProduct = product.id;
  editButton.setAttribute('aria-label', `Edit ${product.name}`);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'btn btn-secondary btn-small product-delete-btn';
  deleteButton.textContent = 'Delete';
  deleteButton.dataset.deleteProduct = product.id;
  deleteButton.setAttribute('aria-label', `Delete ${product.name}`);

  actions.append(editButton, deleteButton);
  cell.append(actions);
  return cell;
}

function createProductRow(product) {
  const row = document.createElement('tr');
  row.dataset.productId = product.id;

  row.append(
    createProductCell(product),
    createTextCell(product.sku, 'product-sku'),
    createTextCell(product.category),
    createTextCell(formatPrice(product.price), 'product-price'),
    createTextCell(`${product.stock} ${unitLabel(product.stock)}`, 'product-stock'),
    createTextCell(String(product.lowStockThreshold)),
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
  emptyTitle.textContent = productList.length === 0 ? 'No products yet' : 'No products match your search';
  emptyHint.textContent =
    productList.length === 0
      ? 'Use Add product to create your first product.'
      : 'Try a different product name, SKU, or category.';

  statusText.textContent = `Showing ${visibleProducts.length} of ${productList.length} products.`;
}

function renderAll() {
  renderStats();
  renderCategoryOptions();
  renderTable();
}

/* Product form ------------------------------------------------------------ */

function readFormValues() {
  return {
    name: nameInput.value.trim(),
    sku: skuInput.value.trim(),
    category: categoryInput.value.trim(),
    price: priceInput.value.trim(),
    stock: stockInput.value.trim(),
    threshold: thresholdInput.value.trim(),
  };
}

function validateValues(values) {
  const errors = {};
  const price = Number(values.price);
  const stock = Number(values.stock);
  const threshold = Number(values.threshold);

  if (values.name === '') {
    errors.name = 'Enter a product name.';
  }

  if (values.sku === '') {
    errors.sku = 'Enter a SKU.';
  } else {
    const duplicateSku = productList.find(
      (product) =>
        product.id !== listState.editingId &&
        product.sku.trim().toLowerCase() === values.sku.toLowerCase(),
    );

    if (duplicateSku) {
      errors.sku = `SKU "${values.sku}" is already used by another product.`;
    }
  }

  if (values.category === '') {
    errors.category = 'Enter a category.';
  }

  if (values.price === '') {
    errors.price = 'Enter a price.';
  } else if (!Number.isFinite(price) || price <= 0) {
    errors.price = 'Price must be a positive number.';
  }

  if (values.stock === '') {
    errors.stock = 'Enter the stock quantity.';
  } else if (!Number.isInteger(stock) || stock < 0) {
    errors.stock = 'Stock must be a whole number of 0 or more.';
  }

  if (values.threshold === '') {
    errors.threshold = 'Enter a low-stock threshold.';
  } else if (!Number.isInteger(threshold) || threshold < 0) {
    errors.threshold = 'Low-stock threshold must be a whole number of 0 or more.';
  }

  return {
    errors,
    parsed: { price, stock, threshold },
  };
}

function showFieldErrors(errors) {
  const fields = [
    { input: nameInput, error: nameError, message: errors.name },
    { input: skuInput, error: skuError, message: errors.sku },
    { input: categoryInput, error: categoryError, message: errors.category },
    { input: priceInput, error: priceError, message: errors.price },
    { input: stockInput, error: stockError, message: errors.stock },
    { input: thresholdInput, error: thresholdError, message: errors.threshold },
  ];

  fields.forEach(({ input, error, message }) => {
    const hasError = Boolean(message);

    input.classList.toggle('is-invalid', hasError);
    input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
    error.textContent = message ?? '';
    error.hidden = !hasError;
  });

  return fields.find((field) => field.message)?.input ?? null;
}

function clearForm() {
  form.reset();
  showFieldErrors({});
  hideMessage(formMessage);
  stockInput.value = '0';
  thresholdInput.value = '5';
}

function openAddForm() {
  clearForm();
  listState.editingId = null;
  formTitle.textContent = 'Add product';
  submitButton.textContent = 'Add product';
  hideMessage(pageMessage);
  formCard.hidden = false;
  formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  nameInput.focus({ preventScroll: true });
}

function openEditForm(productId) {
  const product = findProduct(productId);

  if (!product) {
    return;
  }

  clearForm();
  listState.editingId = product.id;
  formTitle.textContent = 'Edit product';
  submitButton.textContent = 'Save changes';

  nameInput.value = product.name;
  skuInput.value = product.sku;
  categoryInput.value = product.category;
  priceInput.value = String(product.price);
  stockInput.value = String(product.stock);
  thresholdInput.value = String(product.lowStockThreshold);

  hideMessage(pageMessage);
  formCard.hidden = false;
  formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  nameInput.focus({ preventScroll: true });
}

function closeForm() {
  formCard.hidden = true;
  listState.editingId = null;
  clearForm();
}

function handleSubmit(event) {
  event.preventDefault();
  hideMessage(formMessage);

  const values = readFormValues();
  const { errors, parsed } = validateValues(values);
  const firstInvalid = showFieldErrors(errors);

  if (Object.keys(errors).length > 0) {
    setMessage(formMessage, 'Please fix the highlighted fields.', 'error', 'form-message');
    firstInvalid?.focus();
    return;
  }

  const productValues = {
    name: values.name,
    sku: values.sku,
    category: values.category,
    price: parsed.price,
    stock: parsed.stock,
    lowStockThreshold: parsed.threshold,
  };

  const now = new Date().toISOString();
  const existing = listState.editingId ? findProduct(listState.editingId) : null;

  if (existing) {
    // Keep the original ID and createdAt; only updatedAt changes.
    const updatedProduct = { ...existing, ...productValues, updatedAt: now };

    productList = productList.map((product) => (product.id === existing.id ? updatedProduct : product));
    storage.saveProducts(productList);

    recordActivity(`Product ${updatedProduct.name} (${updatedProduct.sku}) updated.`, 'product-updated');
    closeForm();
    renderAll();
    showPageMessage(`"${updatedProduct.name}" updated successfully.`, 'success');
    return;
  }

  const newProduct = {
    id: createId('PROD'),
    ...productValues,
    createdAt: now,
    updatedAt: now,
  };

  productList = [...productList, newProduct];
  storage.saveProducts(productList);

  recordActivity(`Product ${newProduct.name} (${newProduct.sku}) added.`, 'product-created');
  closeForm();
  renderAll();
  showPageMessage(`"${newProduct.name}" added successfully.`, 'success');
}

/* Delete ------------------------------------------------------------------ */

function countOrdersUsingProduct(productId) {
  return storage.getOrders().filter((order) =>
    (order.items ?? []).some((item) => item.productId === productId),
  ).length;
}

function handleDelete(productId) {
  const product = findProduct(productId);

  if (!product) {
    return;
  }

  const orderCount = countOrdersUsingProduct(productId);

  // Keep order history intact: a product referenced by any order cannot go.
  if (orderCount > 0) {
    showPageMessage(
      `Cannot delete "${product.name}" because it is used by ${orderCount} ` +
        `${orderCount === 1 ? 'order' : 'orders'}. Existing order history must be preserved.`,
      'error',
    );
    return;
  }

  const confirmed = window.confirm(
    `Delete "${product.name}" (${product.sku})?\n\nThis action cannot be undone.`,
  );

  if (!confirmed) {
    return;
  }

  productList = productList.filter((entry) => entry.id !== productId);
  storage.saveProducts(productList);
  recordActivity(`Product ${product.name} (${product.sku}) deleted.`, 'product-deleted');

  if (listState.editingId === productId) {
    closeForm();
  }

  renderAll();
  showPageMessage(`"${product.name}" deleted.`, 'success');
}

/* Events ------------------------------------------------------------------ */

function clearFilters() {
  listState.query = '';
  listState.category = 'all';
  listState.sort = 'default';

  searchInput.value = '';
  sortSelect.value = 'default';

  renderCategoryOptions();
  renderTable();
  searchInput.focus();
}

function bindEvents() {
  addButton.addEventListener('click', openAddForm);
  cancelButton.addEventListener('click', () => {
    closeForm();
    hideMessage(pageMessage);
  });
  form.addEventListener('submit', handleSubmit);

  searchInput.addEventListener('input', () => {
    listState.query = searchInput.value;
    renderTable();
  });

  categoryFilter.addEventListener('change', () => {
    listState.category = categoryFilter.value;
    renderTable();
  });

  sortSelect.addEventListener('change', () => {
    listState.sort = sortSelect.value;
    renderTable();
  });

  document.querySelector('#clear-product-filters').addEventListener('click', clearFilters);

  // Rows are re-rendered often, so listen on the table body instead.
  tableBody.addEventListener('click', (event) => {
    const editButton = event.target.closest('[data-edit-product]');
    if (editButton) {
      openEditForm(editButton.dataset.editProduct);
      return;
    }

    const deleteButton = event.target.closest('[data-delete-product]');
    if (deleteButton) {
      handleDelete(deleteButton.dataset.deleteProduct);
    }
  });
}

export const products = {
  name: 'products',

  init() {
    productList = storage.getProducts();

    addButton = document.querySelector('#add-product-btn');
    formCard = document.querySelector('#product-form-card');
    formTitle = document.querySelector('#product-form-title');
    form = document.querySelector('#product-form');
    submitButton = document.querySelector('#product-submit');
    cancelButton = document.querySelector('#product-cancel');
    nameInput = document.querySelector('#product-name');
    skuInput = document.querySelector('#product-sku');
    categoryInput = document.querySelector('#product-category');
    priceInput = document.querySelector('#product-price');
    stockInput = document.querySelector('#product-stock');
    thresholdInput = document.querySelector('#product-threshold');
    nameError = document.querySelector('#product-name-error');
    skuError = document.querySelector('#product-sku-error');
    categoryError = document.querySelector('#product-category-error');
    priceError = document.querySelector('#product-price-error');
    stockError = document.querySelector('#product-stock-error');
    thresholdError = document.querySelector('#product-threshold-error');
    categorySuggestions = document.querySelector('#category-suggestions');
    formMessage = document.querySelector('#product-form-message');
    pageMessage = document.querySelector('#products-message');
    searchInput = document.querySelector('#product-search');
    categoryFilter = document.querySelector('#category-filter');
    sortSelect = document.querySelector('#product-sort');
    tableBody = document.querySelector('#products-body');
    tableWrap = document.querySelector('#products-table-wrap');
    emptyState = document.querySelector('#products-empty');
    emptyTitle = document.querySelector('#products-empty-title');
    emptyHint = document.querySelector('#products-empty-hint');
    statusText = document.querySelector('#products-status');

    if (!tableBody) {
      return;
    }

    bindEvents();
    renderAll();
  },
};
