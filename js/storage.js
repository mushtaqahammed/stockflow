/**
 * storage.js
 * Responsibility: persistence layer for StockFlow.
 *
 * All application data is stored in browser LocalStorage under a single
 * "stockflow:" namespace. Products, orders, and activity entries each have
 * their own key so modules never overwrite unrelated data.
 */

const PREFIX = 'stockflow:';

export const STORAGE_KEYS = Object.freeze({
  products: `${PREFIX}products`,
  orders: `${PREFIX}orders`,
  activities: `${PREFIX}activities`,
});

/**
 * Starter catalog used the first time the application runs.
 * Product IDs are stable, so orders can reference them safely.
 *
 * The stock values already include the sample orders below, so a fresh
 * install starts with correct stock.
 */
const DEFAULT_PRODUCTS = Object.freeze([
  {
    id: 'PROD-001',
    name: 'Wireless Mouse',
    sku: 'ELEC-001',
    category: 'Electronics',
    price: 25,
    stock: 24,
    reorderLevel: 5,
  },
  {
    id: 'PROD-002',
    name: 'Mechanical Keyboard',
    sku: 'ELEC-002',
    category: 'Electronics',
    price: 90,
    stock: 12,
    reorderLevel: 4,
  },
  {
    id: 'PROD-003',
    name: 'USB-C Hub',
    sku: 'ELEC-003',
    category: 'Accessories',
    price: 40,
    stock: 3,
    reorderLevel: 5,
  },
  {
    id: 'PROD-004',
    name: '27-inch Monitor',
    sku: 'ELEC-004',
    category: 'Electronics',
    price: 280,
    stock: 8,
    reorderLevel: 3,
  },
  {
    id: 'PROD-005',
    name: 'Noise-Cancelling Headphones',
    sku: 'ELEC-005',
    category: 'Audio',
    price: 150,
    stock: 0,
    reorderLevel: 4,
  },
  {
    id: 'PROD-006',
    name: 'Laptop Stand',
    sku: 'ACC-001',
    category: 'Accessories',
    price: 35,
    stock: 15,
    reorderLevel: 5,
  },
]);

/**
 * Sample orders used the first time the application runs. They give the
 * Orders table and Order Details page something to show without the user
 * having to create data first.
 */
function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function makeSampleOrder({ id, customerName, customerEmail, customerPhone, status, days, lines, cancelledDays }) {
  const items = lines.map(([productId, quantity]) => {
    const product = DEFAULT_PRODUCTS.find((entry) => entry.id === productId);

    return {
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      subtotal: product.price * quantity,
    };
  });

  return {
    id,
    customerName,
    customerEmail,
    customerPhone,
    items,
    totalAmount: items.reduce((sum, item) => sum + item.subtotal, 0),
    status,
    createdAt: daysAgo(days),
    cancelledAt: cancelledDays === undefined ? null : daysAgo(cancelledDays),
  };
}

function buildSampleOrders() {
  return [
    makeSampleOrder({
      id: 'ORD-001',
      customerName: 'Alice Johnson',
      customerEmail: 'alice@example.com',
      customerPhone: '+1 555 0101',
      status: 'Completed',
      days: 18,
      lines: [['PROD-001', 2]],
    }),
    makeSampleOrder({
      id: 'ORD-002',
      customerName: 'Brian Lee',
      customerEmail: 'brian@example.com',
      customerPhone: '+1 555 0102',
      status: 'Processing',
      days: 9,
      lines: [
        ['PROD-002', 1],
        ['PROD-004', 1],
      ],
    }),
    makeSampleOrder({
      id: 'ORD-003',
      customerName: 'Carla Gomez',
      customerEmail: 'carla@example.com',
      customerPhone: '+1 555 0103',
      status: 'Pending',
      days: 4,
      lines: [['PROD-006', 2]],
    }),
    makeSampleOrder({
      id: 'ORD-004',
      customerName: 'Daniel Kim',
      customerEmail: 'daniel@example.com',
      customerPhone: '+1 555 0104',
      status: 'Cancelled',
      days: 12,
      cancelledDays: 11,
      lines: [['PROD-003', 1]],
    }),
  ];
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[StockFlow] Could not read "${key}" from LocalStorage.`, error);
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readArray(key) {
  const value = readJson(key, []);
  return Array.isArray(value) ? value : [];
}

/**
 * Creates a unique, human-readable identifier.
 * Example: createId('ACT') -> "ACT-9F2C41AB"
 */
export function createId(prefix = 'ID') {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    const token = globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
    return `${prefix}-${token}`;
  }

  const token = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `${prefix}-${token}`;
}

export const storage = {
  name: 'storage',

  /**
   * Seeds LocalStorage the first time a key is missing. Existing data is
   * never replaced, so orders and stock survive page reloads.
   */
  init() {
    if (localStorage.getItem(STORAGE_KEYS.products) === null) {
      writeJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
    }

    if (localStorage.getItem(STORAGE_KEYS.orders) === null) {
      writeJson(STORAGE_KEYS.orders, buildSampleOrders());
    }

    if (localStorage.getItem(STORAGE_KEYS.activities) === null) {
      writeJson(STORAGE_KEYS.activities, []);
    }
  },

  getProducts() {
    return readArray(STORAGE_KEYS.products);
  },

  saveProducts(products) {
    writeJson(STORAGE_KEYS.products, products);
  },

  getOrders() {
    return readArray(STORAGE_KEYS.orders);
  },

  saveOrders(orders) {
    writeJson(STORAGE_KEYS.orders, orders);
  },

  getActivities() {
    return readArray(STORAGE_KEYS.activities);
  },

  saveActivities(activities) {
    writeJson(STORAGE_KEYS.activities, activities);
  },
};
