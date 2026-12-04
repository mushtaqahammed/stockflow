/**
 * ui.js
 * Small DOM helpers shared by the application pages.
 *
 * This file keeps duplicated table, message, notification, and confirmation
 * code in one place so every page gives the user the same feedback.
 */

import { getStockStatus, STOCK_STATUS_LABELS } from './storage.js';

export function createTextCell(text, className = '') {
  const cell = document.createElement('td');
  cell.textContent = text;

  if (className) {
    cell.className = className;
  }

  return cell;
}

export function createProductCell(product) {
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

export function createStatusCell(product) {
  const status = getStockStatus(product);
  const cell = document.createElement('td');
  const badge = document.createElement('span');

  badge.className = `status-badge stock-status--${status}`;
  badge.textContent = STOCK_STATUS_LABELS[status];

  cell.append(badge);
  return cell;
}

export function unitLabel(quantity) {
  return quantity === 1 ? 'unit' : 'units';
}

export function setMessage(element, text, variant, baseClass) {
  element.textContent = text;
  element.className = `${baseClass} ${baseClass}--${variant}`;
  element.hidden = false;
}

export function hideMessage(element) {
  element.textContent = '';
  element.hidden = true;
}

/** Renders the four stock statistics shared by Products and Inventory. */
export function renderProductStats(products) {
  const counts = { total: products.length, in: 0, low: 0, out: 0 };

  products.forEach((product) => {
    counts[getStockStatus(product)] += 1;
  });

  document.querySelector('[data-stat="total"]').textContent = String(counts.total);
  document.querySelector('[data-stat="in-stock"]').textContent = String(counts.in);
  document.querySelector('[data-stat="low-stock"]').textContent = String(counts.low);
  document.querySelector('[data-stat="out-stock"]').textContent = String(counts.out);
}
