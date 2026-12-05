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

import { storage, createId, getStockStatus } from './storage.js';
import { recordActivity } from './activity-log.js';
import {
  createProductCell,
  createStatusCell,
  createTextCell,
  hideMessage,
  renderProductStats,
  setMessage,
  unitLabel,
} from './ui.js';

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
let exportCsvButton;
let importCard;
let importForm;
let importFileInput;
let importMessage;
let importSummary;
let importTotalRows;
let importSuccessCount;
let importFailedCount;
let importErrorsContainer;
let importErrorList;

/* Small helpers ----------------------------------------------------------- */

function formatPrice(value) {
  const price = Number(value);
  return currencyFormatter.format(Number.isFinite(price) ? price : 0);
}

function findProduct(productId) {
  return productList.find((product) => product.id === productId);
}

function getCategories() {
  return [...new Set(productList.map((product) => product.category))].sort((first, second) =>
    first.localeCompare(second),
  );
}

function showPageMessage(text, variant) {
  setMessage(pageMessage, text, variant, 'page-message');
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
  renderProductStats(productList);
  renderCategoryOptions();
  renderTable();
}

/* CSV export -------------------------------------------------------------- */

function escapeCsvField(value) {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n') || text.includes('\r')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatCsvDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function exportProductsToCsv() {
  const allProducts = storage.getProducts();

  if (allProducts.length === 0) {
    showPageMessage('No products to export.', 'error');
    return;
  }

  const headers = [
    'Product ID',
    'Product Name',
    'SKU',
    'Category',
    'Price',
    'Stock Quantity',
    'Low Stock Threshold',
  ];

  const rows = allProducts.map((product) => [
    escapeCsvField(product.id),
    escapeCsvField(product.name),
    escapeCsvField(product.sku),
    escapeCsvField(product.category),
    String(product.price),
    String(product.stock),
    String(product.lowStockThreshold),
  ]);

  const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');

  // Prepend UTF-8 BOM so Excel correctly detects the encoding.
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const today = new Date().toISOString().slice(0, 10);
  const filename = `stockflow-products-${today}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  document.body.remove(link);
  URL.revokeObjectURL(url);

  showPageMessage(
    `Exported ${allProducts.length} product${allProducts.length === 1 ? '' : 's'} to "${filename}".`,
    'success',
  );
}

/* CSV import -------------------------------------------------------------- */

const REQUIRED_COLUMNS = ['name', 'sku', 'category', 'price', 'stock', 'lowstockthreshold'];

function parseCsv(text) {
  // Strip UTF-8 BOM if present (common in Excel-exported CSV files).
  // String.trim() does not remove BOM, so we handle it explicitly.
  const cleaned = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
  const lines = cleaned.split(/\r\n|\n/).filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.length === 0 || (values.length === 1 && values[0].trim() === '')) {
      continue;
    }
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? '';
    });
    rows.push(row);
  }

  return { headers, rows };
}

function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  fields.push(current);
  return fields;
}

function validateImportRow(row, rowNumber, existingSkus, importSkus) {
  const errors = [];
  const name = String(row.name ?? '').trim();
  const sku = String(row.sku ?? '').trim();
  const category = String(row.category ?? '').trim();
  const price = Number(row.price);
  const stock = Number(row.stock);
  const threshold = Number(row.lowstockthreshold);

  if (name === '') {
    errors.push(`Row ${rowNumber}: Product name is required.`);
  }

  if (sku === '') {
    errors.push(`Row ${rowNumber}: SKU is required.`);
  } else {
    const duplicateInExisting = existingSkus.has(sku.toLowerCase());
    const duplicateInImport = importSkus.has(sku.toLowerCase());
    if (duplicateInExisting || duplicateInImport) {
      errors.push(`Row ${rowNumber}: SKU "${sku}" is already used.`);
    } else {
      importSkus.add(sku.toLowerCase());
    }
  }

  if (category === '') {
    errors.push(`Row ${rowNumber}: Category is required.`);
  }

  if (!Number.isFinite(price) || price <= 0) {
    errors.push(`Row ${rowNumber}: Price must be a positive number.`);
  }

  if (!Number.isInteger(stock) || stock < 0) {
    errors.push(`Row ${rowNumber}: Stock must be a whole number of 0 or more.`);
  }

  if (!Number.isInteger(threshold) || threshold < 0) {
    errors.push(`Row ${rowNumber}: Low-stock threshold must be a whole number of 0 or more.`);
  }

  return errors;
}

async function importProductsFromCsv(file) {
  const text = await file.text();
  const { headers, rows } = parseCsv(text);

  // Validate headers.
  const missingColumns = REQUIRED_COLUMNS.filter(
    (col) => !headers.includes(col),
  );

  if (missingColumns.length > 0) {
    return {
      total: 0,
      success: 0,
      failed: 0,
      errors: [`Missing required columns: ${missingColumns.join(', ')}`],
    };
  }

  const existingProducts = storage.getProducts();
  const existingSkus = new Set(
    existingProducts.map((p) => String(p.sku ?? '').trim().toLowerCase()),
  );
  const importSkus = new Set();

  const imported = [];
  const errors = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2; // Account for header row
    const rowErrors = validateImportRow(row, rowNumber, existingSkus, importSkus);

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    imported.push({
      name: String(row.name).trim(),
      sku: String(row.sku).trim(),
      category: String(row.category).trim(),
      price: Number(row.price),
      stock: Number(row.stock),
      lowStockThreshold: Number(row.lowstockthreshold),
    });
  });

  const now = new Date().toISOString();
  const newProducts = imported.map((product) => ({
    id: createId('PROD'),
    ...product,
    createdAt: now,
    updatedAt: now,
  }));

  let savedProducts = [];
  if (newProducts.length > 0) {
    savedProducts = [...existingProducts, ...newProducts];
    storage.saveProducts(savedProducts);
    productList = savedProducts;

    newProducts.forEach((product) => {
      recordActivity(
        `Product ${product.name} (${product.sku}) imported via CSV.`,
        'product-created',
      );
    });
  }

  return {
    total: rows.length,
    success: newProducts.length,
    failed: errors.length,
    errors,
  };
}

function showImportSummary(result) {
  importTotalRows.textContent = String(result.total);
  importSuccessCount.textContent = String(result.success);
  importFailedCount.textContent = String(result.failed);

  importErrorList.replaceChildren();
  if (result.errors.length > 0) {
    importErrorsContainer.hidden = false;
    result.errors.forEach((error) => {
      const li = document.createElement('li');
      li.textContent = error;
      importErrorList.append(li);
    });
  } else {
    importErrorsContainer.hidden = true;
  }

  importSummary.hidden = false;
  importSummary.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (result.success > 0) {
    renderAll();
    showPageMessage(
      `Imported ${result.success} product${result.success === 1 ? '' : 's'} successfully.`,
      'success',
    );
  }

  if (result.failed > 0) {
    showPageMessage(
      `${result.failed} row${result.failed === 1 ? '' : 's'} failed validation. See the import summary above.`,
      'error',
    );
  }
}

function hideImportSummary() {
  importSummary.hidden = true;
  importForm.reset();
  hideMessage(importMessage);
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

  exportCsvButton.addEventListener('click', exportProductsToCsv);

  importForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideMessage(importMessage);

    const file = importFileInput.files?.[0];
    if (!file) {
      setMessage(importMessage, 'Please choose a CSV file.', 'error', 'form-message');
      importFileInput.focus();
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setMessage(importMessage, 'Please select a valid CSV file.', 'error', 'form-message');
      importFileInput.focus();
      return;
    }

    importFileInput.disabled = true;
    const submitButton = document.querySelector('#product-import-btn');
    submitButton.disabled = true;
    submitButton.setAttribute('aria-busy', 'true');

    try {
      const result = await importProductsFromCsv(file);
      showImportSummary(result);
    } catch (error) {
      console.error('[StockFlow] CSV import failed:', error);
      setMessage(
        importMessage,
        'Import failed. Please try again.',
        'error',
        'form-message',
      );
    } finally {
      importFileInput.disabled = false;
      submitButton.disabled = false;
      submitButton.removeAttribute('aria-busy');
    }
  });

  document.querySelector('#product-import-cancel').addEventListener('click', () => {
    hideImportSummary();
    importCard.hidden = true;
  });

  document.querySelector('#import-csv-btn')?.addEventListener('click', () => {
    const isHidden = importCard.hidden;
    importCard.hidden = !isHidden;
    if (!isHidden) {
      hideImportSummary();
      importFileInput.value = '';
    }
  });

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
    exportCsvButton = document.querySelector('#export-csv-btn');
    importCard = document.querySelector('#product-import-card');
    importForm = document.querySelector('#product-import-form');
    importFileInput = document.querySelector('#product-import-file');
    importMessage = document.querySelector('#product-import-message');
    importSummary = document.querySelector('#product-import-summary');
    importTotalRows = document.querySelector('#import-total-rows');
    importSuccessCount = document.querySelector('#import-success-count');
    importFailedCount = document.querySelector('#import-failed-count');
    importErrorsContainer = document.querySelector('#import-errors');
    importErrorList = document.querySelector('#import-error-list');

    if (!tableBody) {
      return;
    }

    bindEvents();
    renderAll();
  },
};
