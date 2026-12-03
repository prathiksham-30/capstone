import {
  getItems, removeItem, updateQty, getTotals, clearCart,
} from '../../scripts/cart.js';
import { fetchProductsByIds } from '../../scripts/api.js';
import { formatPriceInINR, USD_TO_INR_RATE } from '../../scripts/currency.js';

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

async function enrichCartItems(items) {
  if (!items.length) return [];
  const ids = items.map((i) => i.id).filter(Boolean);
  const products = await fetchProductsByIds(ids);
  return items.map((item) => {
    const product = products.find((p) => p.id === item.id);
    return {
      ...item,
      sku: item.sku || `SE-${item.id}`,
      displaySku: item.sku || product?.sku || `SE-${item.id}`,
      image: product?.thumbnail || item.image || '',
      name: product?.title || item.name || `Product ${item.id}`,
      price: product?.price ?? item.price ?? 0,
      category: product?.category || item.category || '',
      stock: product?.stock ?? item.stock,
    };
  });
}

function renderCart(block, items) {
  const totals = getTotals(items);

  if (!items.length) {
    block.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon" aria-hidden="true">🛒</div>
        <p class="cart-eyebrow">YOUR SHOPPING BAG</p>
        <h1>Your cart is empty</h1>
        <p class="cart-empty-copy">Find something you love and it will appear here.</p>
        <a href="/category/all" class="cart-btn-primary">Continue shopping</a>
      </div>
    `;
    return;
  }

  const subtotal = Number(totals.subtotal);
  const shippingProgress = Math.min((subtotal / 50) * 100, 100);
  const amountToFreeShipping = Math.max(50 - subtotal, 0).toFixed(2);

  block.innerHTML = `
    <div class="cart-inner">
      <section class="cart-items" aria-labelledby="cart-title">
        <div class="cart-header">
          <div>
            <p class="cart-eyebrow">YOUR SHOPPING BAG</p>
            <h1 id="cart-title">Shopping cart</h1>
          </div>
          <span class="cart-count-label">${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'}</span>
        </div>
        <div class="cart-list">
          ${items.map((item) => {
    const sku = escapeHTML(item.sku);
    const displaySku = escapeHTML(item.displaySku);
    const name = escapeHTML(item.name);
    const category = escapeHTML(item.category);
    const image = escapeHTML(item.image);
    const price = Number(item.price) || 0;
    const quantity = Number(item.qty) || 0;
    const stockReached = Number.isFinite(Number(item.stock))
      && quantity >= Number(item.stock);
    return `
            <article class="cart-item" data-sku="${sku}">
              <a href="/product/?id=${encodeURIComponent(item.id)}" class="cart-item-image">
                ${image
    ? `<img src="${image}" alt="${name}" loading="lazy">`
    : '<span class="cart-image-placeholder" aria-hidden="true">🛍</span>'}
              </a>
              <div class="cart-item-details">
                ${category ? `<p class="cart-item-category">${category.replace(/-/g, ' ')}</p>` : ''}
                <a href="/product/?id=${encodeURIComponent(item.id)}" class="cart-item-name">${name}</a>
                <p class="cart-item-sku">SKU: ${displaySku}</p>
                <p class="cart-item-price">${formatPriceInINR(price)} <span>each</span></p>
                <div class="cart-item-qty">
                  <button class="cart-qty-btn" data-cart-action="decrease" data-sku="${sku}" aria-label="Decrease quantity of ${name}" ${quantity <= 1 ? 'disabled' : ''}>−</button>
                  <span class="cart-qty-value" aria-live="polite">${quantity}</span>
                  <button class="cart-qty-btn" data-cart-action="increase" data-sku="${sku}" aria-label="Increase quantity of ${name}" ${stockReached ? 'disabled' : ''}>+</button>
                </div>
              </div>
              <div class="cart-item-right">
                <p class="cart-item-total">${formatPriceInINR(price * quantity)}</p>
                <button class="cart-item-remove" data-cart-action="remove" data-sku="${sku}" aria-label="Remove ${name} from cart">
                  <span aria-hidden="true">×</span><span>Remove</span>
                </button>
              </div>
            </article>
          `;
  }).join('')}
        </div>
        <div class="cart-actions-bottom">
          <a href="/category/all" class="cart-btn-secondary">← Continue shopping</a>
          <button class="cart-btn-clear" data-cart-action="clear">Clear cart</button>
        </div>
      </section>
      <aside class="cart-summary" aria-labelledby="cart-summary-title">
        <h2 id="cart-summary-title">Order summary</h2>
        <div class="cart-summary-rows">
          <div class="cart-summary-row">
            <span class="cart-summary-label">Subtotal</span>
            <span class="cart-summary-value">${formatPriceInINR(totals.subtotal)}</span>
          </div>
          <div class="cart-summary-row">
            <span class="cart-summary-label">Shipping</span>
            <span class="cart-summary-value ${totals.shipping === 'FREE' ? 'cart-free-shipping' : ''}">
              ${totals.shipping === 'FREE' ? 'Free' : formatPriceInINR(totals.shipping)}
            </span>
          </div>
          <div class="cart-shipping-progress">
            <div class="cart-progress-track" role="progressbar" aria-label="Progress toward free shipping" aria-valuemin="0" aria-valuemax="${50 * USD_TO_INR_RATE}" aria-valuenow="${Math.min(subtotal, 50) * USD_TO_INR_RATE}">
              <span class="cart-progress-fill" style="width: ${shippingProgress}%"></span>
            </div>
            <p class="cart-free-shipping-msg ${totals.shipping === 'FREE' ? 'success' : ''}">
              ${totals.shipping === 'FREE'
    ? 'You unlocked free shipping'
    : `Add ${formatPriceInINR(amountToFreeShipping)} more for free shipping`}
            </p>
          </div>
          <div class="cart-summary-divider"></div>
          <div class="cart-summary-row cart-summary-total">
            <span class="cart-summary-label">Total</span>
            <span class="cart-summary-value">${formatPriceInINR(totals.total)}</span>
          </div>
        </div>
        <a href="/checkout" class="cart-btn-primary">Continue to checkout <span aria-hidden="true">→</span></a>
        <p class="cart-secure"><span aria-hidden="true">🔒</span> Secure checkout</p>
        <p class="cart-payment-note">Taxes calculated at checkout</p>
      </aside>
    </div>
  `;
}

export default async function decorate(block) {
  block.innerHTML = `
    <div class="cart-loading">
      <div class="cart-spinner"></div>
      <p>Loading your cart...</p>
    </div>
  `;

  let latestRender = 0;
  const refreshCart = async () => {
    latestRender += 1;
    const renderId = latestRender;
    const items = await enrichCartItems(getItems());
    if (renderId === latestRender) renderCart(block, items);
  };

  block.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cart-action]');
    if (!button || !block.contains(button)) return;

    const { cartAction, sku } = button.dataset;
    if (cartAction === 'clear') {
      if (window.confirm('Clear all items from your cart?')) clearCart();
      return;
    }

    if (cartAction === 'remove') {
      removeItem(sku);
      return;
    }

    const item = getItems().find((entry) => (entry.sku || `SE-${entry.id}`) === sku);
    if (!item) return;
    const quantity = Number(item.qty) || 1;
    if (cartAction === 'decrease' && quantity > 1) updateQty(sku, quantity - 1);
    if (cartAction === 'increase') updateQty(sku, quantity + 1);
  });

  // Re-render on cart updates
  window.addEventListener('cart-updated', refreshCart);
  await refreshCart();
}
