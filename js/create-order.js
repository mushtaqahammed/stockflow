/**
 * create-order.js
 * Responsibility: the Create Order page.
 *
 * Products come from the shared storage layer. When the form is submitted,
 * orders.js validates stock, creates the order, and reduces product stock.
 * On success the browser returns to orders.html with a success message.
 */

import { storage } from './storage.js';
import { createOrder as saveOrder, formatCurrency, escapeHtml } from './orders.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const state = {
  selectedProducts: [],
};

/* Helpers ----------------------------------------------------------------- */

function getElement(selector) {
  return document.querySelector(selector);
}

function getProducts() {
  return storage.getProducts();
}

function getProduct(productId) {
  return getProducts().find((product) => product.id === productId) ?? null;
}

function clearProductError() {
  const error = getElement('#product-error');
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
}

function showProductError(message) {
  const error = getElement('#product-error');
  if (!error) {
    return;
  }

  error.textContent = message;
  error.hidden = false;
}

function clearCustomerError() {
  const error = getElement('#customer-error');
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
}

function showCustomerError(message) {
  const error = getElement('#customer-error');
  if (!error) {
    return;
  }

  error.textContent = message;
  error.hidden = false;
}

function clearOrderMessage() {
  const message = getElement('#order-message');
  if (message) {
    message.hidden = true;
    message.textContent = '';
    message.className = 'form-message';
  }
}

function showOrderMessage(message, type) {
  const element = getElement('#order-message');
  if (!element) {
    return;
  }

  element.textContent = message;
  element.className = `form-message form-message--${type}`;
  element.hidden = false;
  element.scrollIntoView({ block: 'nearest' });
}

function markInvalid(input, isInvalid) {
  if (!input) {
    return;
  }

  input.classList.toggle('is-invalid', isInvalid);

  if (isInvalid) {
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
}

/* Product picker ---------------------------------------------------------- */

function populateProductSelect() {
  const select = getElement('#product-select');
  if (!select) {
    return;
  }

  const products = getProducts();

  if (products.length === 0) {
    select.innerHTML = '<option value="">No products available</option>';
    showProductError('No products are available. Add products before creating an order.');
    return;
  }

  const options = products
    .map((product) => {
      const outOfStock = product.stock === 0;
      const label = outOfStock ? 'out of stock' : `${product.stock} in stock`;

      return `<option value="${escapeHtml(product.id)}"${outOfStock ? ' disabled' : ''}>${escapeHtml(
        product.name,
      )} — ${formatCurrency(product.price)} (${label})</option>`;
    })
    .join('');

  select.innerHTML = `<option value="">Select a product</option>${options}`;
  updateProductDetails();
}

function updateProductDetails() {
  const select = getElement('#product-select');
  const priceElement = getElement('#selected-price');
  const stockElement = getElement('#selected-stock');
  const quantityInput = getElement('#product-quantity');
  const product = getProduct(select?.value);

  if (!product) {
    if (priceElement) {
      priceElement.textContent = '—';
    }
    if (stockElement) {
      stockElement.textContent = '—';
    }
    quantityInput?.removeAttribute('max');
    return;
  }

  if (priceElement) {
    priceElement.textContent = formatCurrency(product.price);
  }
  if (stockElement) {
    stockElement.textContent =
      product.stock === 0 ? 'Out of stock' : `${product.stock} unit${product.stock === 1 ? '' : 's'}`;
  }

  if (quantityInput) {
    quantityInput.max = String(product.stock);
    quantityInput.value = '1';
  }

  clearProductError();
}

function addProductToSummary() {
  clearProductError();
  clearOrderMessage();

  const select = getElement('#product-select');
  const quantityInput = getElement('#product-quantity');
  const product = getProduct(select?.value);
  const quantity = Number(quantityInput?.value);

  if (!product) {
    showProductError('Choose a product before adding it to the order.');
    select?.focus();
    return;
  }

  if (product.stock === 0) {
    showProductError(`${product.name} is out of stock.`);
    select?.focus();
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    showProductError('Quantity must be a whole number greater than 0.');
    quantityInput?.focus();
    return;
  }

  if (quantity > product.stock) {
    showProductError(
      `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} of ${product.name} ${
        product.stock === 1 ? 'is' : 'are'
      } available.`,
    );
    quantityInput?.focus();
    return;
  }

  const existingLine = state.selectedProducts.find((line) => line.productId === product.id);

  if (existingLine) {
    // Combine quantities for the same product, still respecting stock.
    const combinedQuantity = existingLine.quantity + quantity;

    if (combinedQuantity > product.stock) {
      showProductError(
        `You already added ${existingLine.quantity}. Only ${product.stock} unit${
          product.stock === 1 ? '' : 's'
        } are available in total.`,
      );
      quantityInput?.focus();
      return;
    }

    existingLine.quantity = combinedQuantity;
    existingLine.subtotal = existingLine.price * combinedQuantity;
  } else {
    state.selectedProducts.push({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      subtotal: product.price * quantity,
    });
  }

  renderSummary();

  if (select) {
    select.value = '';
  }
  if (quantityInput) {
    quantityInput.value = '1';
    quantityInput.removeAttribute('max');
  }

  updateProductDetails();
  select?.focus();
}

/* Order summary ----------------------------------------------------------- */

function createSummaryItem(line) {
  const item = document.createElement('li');
  item.className = 'summary-item';
  item.dataset.productId = line.productId;

  const info = document.createElement('div');
  info.className = 'summary-item-info';

  const name = document.createElement('span');
  name.className = 'summary-item-name';
  name.textContent = line.productName;

  const unitPrice = document.createElement('span');
  unitPrice.className = 'summary-item-price';
  unitPrice.textContent = `${formatCurrency(line.price)} each`;

  info.append(name, unitPrice);

  const quantity = document.createElement('div');
  quantity.className = 'summary-item-quantity';

  const quantityLabel = document.createElement('span');
  quantityLabel.textContent = 'Qty';

  const quantityValue = document.createElement('strong');
  quantityValue.textContent = String(line.quantity);

  quantity.append(quantityLabel, quantityValue);

  const subtotal = document.createElement('strong');
  subtotal.className = 'summary-item-subtotal';
  subtotal.textContent = formatCurrency(line.subtotal);

  const removeButton = document.createElement('button');
  removeButton.className = 'summary-remove';
  removeButton.type = 'button';
  removeButton.dataset.removeProduct = line.productId;
  removeButton.setAttribute('aria-label', `Remove ${line.productName} from the order`);
  removeButton.textContent = '×';

  item.append(info, quantity, subtotal, removeButton);
  return item;
}

function renderSummary() {
  const list = getElement('#order-items');
  const emptyState = getElement('#summary-empty');
  const count = getElement('#summary-count');
  const totalElement = getElement('#order-total');

  if (!list || !emptyState || !count || !totalElement) {
    return;
  }

  const total = state.selectedProducts.reduce((sum, line) => sum + line.subtotal, 0);
  const productCount = state.selectedProducts.length;

  if (productCount === 0) {
    list.replaceChildren();
    list.hidden = true;
    emptyState.hidden = false;
  } else {
    list.replaceChildren(...state.selectedProducts.map(createSummaryItem));
    list.hidden = false;
    emptyState.hidden = true;
  }

  count.textContent = `${productCount} product${productCount === 1 ? '' : 's'}`;
  totalElement.textContent = formatCurrency(total);
}

function removeProduct(productId) {
  state.selectedProducts = state.selectedProducts.filter((line) => line.productId !== productId);
  clearOrderMessage();
  renderSummary();
}

/* Customer validation and submit ----------------------------------------- */

function isValidPhone(value) {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function validateCustomerInformation() {
  const nameInput = getElement('#customer-name');
  const emailInput = getElement('#customer-email');
  const phoneInput = getElement('#customer-phone');
  const name = nameInput?.value.trim() ?? '';
  const email = emailInput?.value.trim() ?? '';
  const phone = phoneInput?.value.trim() ?? '';
  const errors = [];

  const nameIsValid = name.length >= 2;
  const emailIsValid = EMAIL_PATTERN.test(email);
  const phoneIsValid = isValidPhone(phone);

  markInvalid(nameInput, !nameIsValid);
  markInvalid(emailInput, !emailIsValid);
  markInvalid(phoneInput, !phoneIsValid);

  if (!nameIsValid) {
    errors.push('Enter the customer name (at least 2 characters).');
  }
  if (!emailIsValid) {
    errors.push('Enter a valid customer email address.');
  }
  if (!phoneIsValid) {
    errors.push('Enter a valid customer phone number (7 to 15 digits).');
  }

  if (errors.length > 0) {
    showCustomerError(errors.join(' '));
    const firstInvalid = [nameInput, emailInput, phoneInput].find(
      (input) => input?.classList.contains('is-invalid'),
    );
    firstInvalid?.focus();
    return false;
  }

  clearCustomerError();
  return true;
}

function handleCreateOrder(event) {
  event.preventDefault();
  clearOrderMessage();

  if (!validateCustomerInformation()) {
    return;
  }

  if (state.selectedProducts.length === 0) {
    showOrderMessage('Add at least one product before creating the order.', 'error');
    return;
  }

  const customerName = getElement('#customer-name')?.value.trim() ?? '';
  const customerEmail = getElement('#customer-email')?.value.trim() ?? '';
  const customerPhone = getElement('#customer-phone')?.value.trim() ?? '';

  const result = saveOrder({
    customerName,
    customerEmail,
    customerPhone,
    items: state.selectedProducts.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
    })),
  });

  if (!result.ok) {
    // Stock may have changed in another tab since the product was added.
    showOrderMessage(result.message, 'error');
    return;
  }

  // Show the success message on the Orders page.
  window.location.href = `orders.html?created=${encodeURIComponent(result.order.id)}`;
}

/* Page wiring ------------------------------------------------------------- */

export const createOrder = {
  name: 'createOrder',

  init() {
    if (!getElement('#create-order-form')) {
      return;
    }

    populateProductSelect();
    renderSummary();

    getElement('#product-select')?.addEventListener('change', updateProductDetails);
    getElement('#add-product-btn')?.addEventListener('click', addProductToSummary);
    getElement('#create-order-form')?.addEventListener('submit', handleCreateOrder);

    getElement('#order-items')?.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-remove-product]');
      if (removeButton) {
        removeProduct(removeButton.dataset.removeProduct);
      }
    });

    ['#customer-name', '#customer-email', '#customer-phone'].forEach((selector) => {
      getElement(selector)?.addEventListener('input', (event) => {
        markInvalid(event.target, false);
        clearCustomerError();
      });
    });
  },
};
