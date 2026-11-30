const CART_KEY = 'shopedge-cart';

function getItemSku(item) {
  return item.sku || `SE-${item.id}`;
}

/**
 * Get all cart items with full details
 */
export function getItems() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch {
    return [];
  }
}

/**
 * Save cart to localStorage and fire event
 */
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent('cart-updated', { detail: { cart } }));
}

/**
 * Add item to cart
 * @param {Object} product — { id, sku, name, price, image, category }
 * @param {number} qty
 */
export function addItem(product, qty = 1) {
  const cart = getItems();
  const sku = product.sku || `SE-${product.id}`;
  const existing = cart.find(
    (item) => String(item.id) === String(product.id) || getItemSku(item) === sku,
  );
  if (existing) {
    existing.qty = (Number(existing.qty) || 0) + qty;
  } else {
    cart.push({
      id: product.id,
      sku,
      name: product.title || product.name,
      price: product.price,
      image: product.thumbnail || product.image,
      category: product.category,
      qty,
    });
  }
  saveCart(cart);
}

/**
 * Remove item from cart by SKU
 */
export function removeItem(sku) {
  const cart = getItems().filter((item) => getItemSku(item) !== sku);
  saveCart(cart);
}

/**
 * Update quantity for item by SKU
 */
export function updateQty(sku, qty) {
  const cart = getItems();
  const item = cart.find((entry) => getItemSku(entry) === sku);
  if (item) {
    if (qty <= 0) {
      removeItem(sku);
      return;
    }
    item.qty = qty;
    saveCart(cart);
  }
}

/**
 * Clear entire cart
 */
export function clearCart() {
  saveCart([]);
}

/**
 * Get cart totals
 */
export function getTotals(items = getItems()) {
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0),
    0,
  );
  const itemCount = items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  const shipping = subtotal >= 50 ? 0 : 9.99;
  const total = subtotal + shipping;
  return {
    subtotal: subtotal.toFixed(2),
    shipping: shipping === 0 ? 'FREE' : shipping.toFixed(2),
    total: total.toFixed(2),
    itemCount,
  };
}

/**
 * Get item count for badge
 */
export function getCount() {
  return getItems().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
}
