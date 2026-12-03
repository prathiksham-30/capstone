import { convertUsdToInr, formatAmountInINR } from './currency.js';

const PROFILE_KEY = 'shopedge-profile';
const ORDERS_KEY = 'shopedge-orders';

// Default demo profile
const DEFAULT_PROFILE = {
  name: 'Alex Johnson',
  email: 'alex.johnson@example.com',
  phone: '+91 98765 43210',
  avatar: 'AJ',
  memberSince: '2024-01-15',
  address: {
    line1: '123 MG Road',
    city: 'Bangalore',
    state: 'Karnataka',
    pin: '560001',
  },
};

// Demo orders for first-time users
const DEMO_ORDERS = [
  {
    id: 'SE-DEMO01-ABCD',
    date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'Delivered',
    total: '89.97',
    itemsCount: 3,
    items: [
      { id: 1, name: 'Essence Mascara', price: 9.99, qty: 2, image: 'https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp' },
      { id: 46, name: 'Puma Men\'s Running Shoes', price: 64.99, qty: 1, image: 'https://cdn.dummyjson.com/product-images/mens-shoes/puma-men-s-sneakers/thumbnail.webp' },
    ],
  },
  {
    id: 'SE-DEMO02-EFGH',
    date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'Shipped',
    total: '149.98',
    itemsCount: 2,
    items: [
      { id: 71, name: 'Brown Leather Belt Watch', price: 89.99, qty: 1, image: 'https://cdn.dummyjson.com/product-images/mens-watches/brown-leather-belt-watch/thumbnail.webp' },
      { id: 80, name: 'Diamond Ring', price: 59.99, qty: 1, image: 'https://cdn.dummyjson.com/product-images/womens-jewellery/diamond-ring/thumbnail.webp' },
    ],
  },
  {
    id: 'SE-DEMO03-IJKL',
    date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'Processing',
    total: '34.99',
    itemsCount: 1,
    items: [
      { id: 56, name: 'Classic Men\'s Formal Shirt', price: 34.99, qty: 1, image: 'https://cdn.dummyjson.com/product-images/mens-shirts/classic-men-s-formal-shirt/thumbnail.webp' },
    ],
  },
];

/**
 * Get profile
 */
export function getProfile() {
  try {
    const stored = localStorage.getItem(PROFILE_KEY);
    return stored ? JSON.parse(stored) : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

/**
 * Save profile
 */
export function saveProfile(profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

/**
 * Get orders (real + demo)
 */
export function getOrders() {
  try {
    const realOrders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    // Merge real orders with demo orders
    const allOrders = [...realOrders, ...DEMO_ORDERS];
    // Sort by date newest first
    return allOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
  } catch {
    return DEMO_ORDERS;
  }
}

/**
 * Get order count
 */
export function getOrderCount() {
  return getOrders().length;
}

export function getOrderAmountInINR(order, amount = order.total) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return NaN;
  return order.currency === 'INR' ? value : convertUsdToInr(value);
}

export function formatOrderAmount(order, amount = order.total) {
  return formatAmountInINR(getOrderAmountInINR(order, amount));
}

export function getOrderItemsCount(order) {
  if (order.itemsCount !== undefined && order.itemsCount !== null && order.itemsCount !== '') {
    const count = Number(order.itemsCount);
    if (Number.isFinite(count)) return count;
  }
  return (order.items || []).reduce((count, item) => {
    const quantity = Number(item.qty);
    return count + (Number.isFinite(quantity) && quantity > 0 ? quantity : 1);
  }, 0);
}

/**
 * Format date nicely
 */
export function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Get status color
 */
export function getStatusColor(status) {
  const colors = {
    Delivered: 'var(--color-success)',
    Shipped: 'var(--color-info)',
    Processing: 'var(--color-amber)',
    Cancelled: 'var(--color-accent)',
    Pending: 'var(--color-neutral)',
  };
  return colors[status] || 'var(--color-neutral)';
}