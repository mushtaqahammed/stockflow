/**
 * app.js
 * Shared application bootstrap. Initializes the storage layer, theme, and only the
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

const THEME_STORAGE_KEY = 'stockflow:theme';

const PAGE_MODULES = {
  dashboard,
  products,
  inventory,
  orders,
  'create-order': createOrder,
  'order-details': orderDetails,
  'activity-log': activityLog,
};

/* Theme ------------------------------------------------------------------- */

/**
 * Applies a theme to the document and persists it in LocalStorage.
 * @param {'light'|'dark'} theme
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.warn('[StockFlow] Could not persist theme preference.', error);
  }
  updateThemeToggleIcon(theme);
}

/**
 * Reads the stored theme preference, falling back to light.
 * @returns {'light'|'dark'}
 */
function getStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch (error) {
    console.warn('[StockFlow] Could not read theme preference.', error);
  }
  return 'light';
}

/**
 * Updates the theme toggle button text and icon based on the current theme.
 * @param {'light'|'dark'} theme
 */
function updateThemeToggleIcon(theme) {
  const toggle = document.querySelector('#theme-toggle');
  const icon = document.querySelector('#theme-toggle-icon');
  if (!toggle) return;

  if (theme === 'dark') {
    toggle.textContent = 'Light mode';
    toggle.setAttribute('aria-pressed', 'true');
  } else {
    toggle.textContent = 'Dark mode';
    toggle.setAttribute('aria-pressed', 'false');
  }

  if (icon) {
    icon.innerHTML = theme === 'dark'
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  }
}

/**
 * Toggles between light and dark themes.
 */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'light' ? 'dark' : 'light');
}

function initTheme() {
  const theme = getStoredTheme();
  document.documentElement.setAttribute('data-theme', theme);

  const toggle = document.querySelector('#theme-toggle');
  if (toggle) {
    toggle.textContent = theme === 'light' ? 'Dark mode' : 'Light mode';
    toggle.setAttribute('aria-pressed', theme === 'dark');
    toggle.addEventListener('click', toggleTheme, { once: false });
  }
}

/* Mobile sidebar ---------------------------------------------------------- */

function initMobileSidebar() {
  const sidebar = document.querySelector('#sidebar');
  const overlay = document.querySelector('#sidebar-overlay');
  const toggle = document.querySelector('#nav-toggle');

  if (!sidebar || !overlay || !toggle) return;

  function openSidebar() {
    sidebar.classList.add('open');
    overlay.classList.add('open');
    toggle.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
    toggle.classList.remove('open');
    document.body.style.overflow = '';
  }

  toggle.addEventListener('click', () => {
    if (sidebar.classList.contains('open')) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  overlay.addEventListener('click', closeSidebar);

  // Close sidebar when clicking a nav link on mobile
  const navLinks = sidebar.querySelectorAll('nav a');
  navLinks.forEach((link) => {
    link.addEventListener('click', closeSidebar);
  });
}

/* Bootstrap --------------------------------------------------------------- */

function bootstrap() {
  storage.init();
  initTheme();
  initMobileSidebar();

  const page = document.body.dataset.page;
  const pageModule = PAGE_MODULES[page];

  if (pageModule) {
    pageModule.init();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
