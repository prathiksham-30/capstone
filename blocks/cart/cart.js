import {
  getItems, removeItem, updateQty, getTotals, clearCart,
} from '../../scripts/cart.js';
import { fetchProductsByIds } from '../../scripts/api.js';

async function enrichCartItems(items) {
  if (!items.length) return [];
  const ids = items.map((i) => i.id).filter(Boolean);
  const products = await fetchProductsByIds(ids);
  return items.map((item) => {
    const product = products.find((p) => p.id === item.id);
    return {
      ...item,
      image: product?.thumbnail || item.image,
      name: product?.title || item.name,
      price: product?.price || item.price,
    };
  });
}

function renderCart(block, items) {
  const totals = getTotals();

  if (!items.length) {
    block.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <h2>Your cart is empty</h2>
        <p>Looks like you haven't added anything yet.</p>
        <a href="/category/all" class="cart-btn-primary">Start Shopping</a>
      </div>
    `;
    return;
  }

  block.innerHTML = `
    <div class="cart-inner">
      <div class="cart-items">
        <div class="cart-header">
          <h1>Shopping Cart</h1>
          <span class="cart-count-label">${totals.itemCount} item${totals.itemCount !== 1 ? 's' : ''}</span>
        </div>
        <div class="cart-list">
          ${items.map((item) => `
            <div class="cart-item" data-sku="${item.sku}">
              <a href="/product/index?id=${item.id}" class="cart-item-image">
                <img src="${item.image}" alt="${item.name}" loading="lazy">
              </a>
              <div class="cart-item-details">
                <a href="/product/index?id=${item.id}" class="cart-item-name">${item.name}</a>
                <p class="cart-item-sku">SKU: ${item.sku}</p>
                <p class="cart-item-price">$${item.price}</p>
                <div class="cart-item-qty">
                  <button class="cart-qty-btn cart-qty-minus" data-sku="${item.sku}">−</button>
                  <span class="cart-qty-value">${item.qty}</span>
                  <button class="cart-qty-btn cart-qty-plus" data-sku="${item.sku}">+</button>
                </div>
              </div>
              <div class="cart-item-right">
                <p class="cart-item-total">$${(item.price * item.qty).toFixed(2)}</p>
                <button class="cart-item-remove" data-sku="${item.sku}" aria-label="Remove ${item.name}">✕</button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="cart-actions-bottom">
          <a href="/category/all" class="cart-btn-secondary">← Continue Shopping</a>
          <button class="cart-btn-clear" id="cart-clear">Clear Cart</button>
        </div>
      </div>
      <div class="cart-summary">
        <h2>Order Summary</h2>
        <div class="cart-summary-rows">
          <div class="cart-summary-row">
            <span>Subtotal (${totals.itemCount} items)</span>
            <span>$${totals.subtotal}</span>
          </div>
          <div class="cart-summary-row">
            <span>Shipping</span>
            <span class="${totals.shipping === 'FREE' ? 'cart-free-shipping' : ''}">
              ${totals.shipping === 'FREE' ? 'FREE' : `$${totals.shipping}`}
            </span>
          </div>
          ${totals.shipping !== 'FREE' ? `
            <div class="cart-free-shipping-msg">
              Add $${(50 - parseFloat(totals.subtotal)).toFixed(2)} more for free shipping!
            </div>
          ` : `
            <div class="cart-free-shipping-msg success">🎉 You qualify for free shipping!</div>
          `}
          <div class="cart-summary-divider"></div>
          <div class="cart-summary-row cart-summary-total">
            <span>Estimated Total</span>
            <span>$${totals.total}</span>
          </div>
        </div>
        <a href="/checkout" class="cart-btn-primary">Proceed to Checkout →</a>
        <div class="cart-secure">
          🔒 Secure checkout — your data is protected
        </div>
      </div>
    </div>
  `;

  // Quantity buttons
  block.querySelectorAll('.cart-qty-minus').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { sku } = btn.dataset;
      const item = getItems().find((i) => i.sku === sku);
      if (item) updateQty(sku, item.qty - 1);
      window.dispatchEvent(new Event('cart-updated'));
    });
  });

  block.querySelectorAll('.cart-qty-plus').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { sku } = btn.dataset;
      const item = getItems().find((i) => i.sku === sku);
      if (item) updateQty(sku, item.qty + 1);
      window.dispatchEvent(new Event('cart-updated'));
    });
  });

  // Remove buttons
  block.querySelectorAll('.cart-item-remove').forEach((btn) => {
    btn.addEventListener('click', () => {
      removeItem(btn.dataset.sku);
      window.dispatchEvent(new Event('cart-updated'));
    });
  });

  // Clear cart
  block.querySelector('#cart-clear')?.addEventListener('click', () => {
    if (window.confirm('Clear all items from cart?')) {
      clearCart();
      window.dispatchEvent(new Event('cart-updated'));
    }
  });
}

export default async function decorate(block) {
  block.innerHTML = `
    <div class="cart-loading">
      <div class="cart-spinner"></div>
      <p>Loading your cart...</p>
    </div>
  `;

  const rawItems = getItems();
  const items = await enrichCartItems(rawItems);

  renderCart(block, items);

  // Re-render on cart updates
  window.addEventListener('cart-updated', async () => {
    const updated = getItems();
    const enriched = await enrichCartItems(updated);
    renderCart(block, enriched);
  });
}