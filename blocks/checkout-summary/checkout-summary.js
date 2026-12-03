import { readBlockConfig } from '../../scripts/aem.js';
import { getItems, getTotals, clearCart } from '../../scripts/cart.js';
import { fetchProductsByIds } from '../../scripts/api.js';
import { convertUsdToInr, formatPriceInINR } from '../../scripts/currency.js';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function generateOrderId() {
  return `SE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function saveOrder(items, totals, paymentMethod) {
  const orderId = generateOrderId();
  const orders = JSON.parse(localStorage.getItem('shopedge-orders') || '[]');
  orders.unshift({
    id: orderId,
    date: new Date().toISOString(),
    currency: 'INR',
    items: items.map((item) => ({
      ...item,
      price: convertUsdToInr(item.price),
      currency: 'INR',
    })),
    subtotal: convertUsdToInr(totals.subtotal),
    shipping: totals.shipping === 'FREE' ? 0 : convertUsdToInr(totals.shipping),
    total: convertUsdToInr(totals.total),
    shippingFree: totals.shipping === 'FREE',
    paymentMethod,
    status: 'Processing',
  });
  localStorage.setItem('shopedge-orders', JSON.stringify(orders));
  return orderId;
}

async function enrichItems(items) {
  if (!items.length) return [];
  const ids = items.map((item) => item.id).filter(Boolean);
  const products = await fetchProductsByIds(ids);
  return items.map((item) => {
    const product = products.find((entry) => String(entry.id) === String(item.id));
    return {
      ...item,
      image: product?.thumbnail || item.image || '',
      name: product?.title || item.name || `Product ${item.id}`,
      price: product?.price ?? item.price ?? 0,
    };
  });
}

function renderConfirmed(block, orderId) {
  block.innerHTML = `
    <div class="checkout-confirmed">
      <section class="checkout-confirmed-hero" aria-labelledby="checkout-confirmed-title">
        <div class="checkout-confirmed-copy">
          <p class="checkout-confirmed-status"><span aria-hidden="true">✓</span> Order placed successfully</p>
          <h1 id="checkout-confirmed-title" class="checkout-confirmed-title">Thank you for your order!</h1>
          <p class="checkout-confirmed-subtitle">We’ve received your order and will get it ready soon.</p>
        </div>
        <div class="checkout-confirmed-order">
          <p class="checkout-confirmed-order-label">Your order number</p>
          <p class="checkout-confirmed-order-id">${escapeHTML(orderId)}</p>
          <p class="checkout-confirmed-order-hint">Keep this number for your reference</p>
        </div>
      </section>
      <section class="checkout-confirmed-steps" aria-labelledby="confirmed-next-title">
        <div class="checkout-confirmed-steps-heading">
          <div>
            <p class="checkout-eyebrow">YOUR ORDER JOURNEY</p>
            <h2 id="confirmed-next-title">What happens next?</h2>
          </div>
          <p class="checkout-confirmed-delivery"><span>Estimated delivery</span><strong>3–5 business days</strong></p>
        </div>
        <ol class="checkout-steps-list">
          <li class="checkout-step checkout-step-complete">
            <span class="checkout-step-num">1</span>
            <div class="checkout-step-copy">
              <strong>Order confirmed</strong>
              <p>Your order details are saved on this device.</p>
            </div>
          </li>
          <li class="checkout-step checkout-step-current" aria-current="step">
            <span class="checkout-step-num">2</span>
            <div class="checkout-step-copy">
              <strong>We prepare your items</strong>
              <p>Your items are being prepared for dispatch.</p>
            </div>
          </li>
          <li class="checkout-step">
            <span class="checkout-step-num">3</span>
            <div class="checkout-step-copy">
              <strong>On its way to you</strong>
              <p>We’ll share updates as your order moves.</p>
            </div>
          </li>
        </ol>
      </section>
      <div class="checkout-confirmed-actions">
        <a href="/category/all" class="checkout-btn-primary">Continue shopping</a>
        <a href="/account" class="checkout-btn-secondary">View my account</a>
      </div>
      <p class="checkout-demo-note"><span aria-hidden="true">ⓘ</span> Demo order only — no payment was processed.</p>
    </div>
  `;
}

function renderCheckout(block, items, totals) {
  if (!items.length) {
    block.innerHTML = `
      <div class="checkout-empty">
        <div class="checkout-empty-icon" aria-hidden="true">🛒</div>
        <p class="checkout-eyebrow">CHECKOUT</p>
        <h1>Your cart is empty</h1>
        <p class="checkout-empty-description">Add a few things to your cart before checking out.</p>
        <a href="/category/all" class="checkout-btn-primary">Continue shopping</a>
      </div>
    `;
    return;
  }

  const stateOptions = INDIAN_STATES
    .map((state) => `<option value="${escapeHTML(state)}">${escapeHTML(state)}</option>`)
    .join('');

  block.innerHTML = `
    <div class="checkout-page">
      <div class="checkout-page-heading">
        <div>
          <p class="checkout-eyebrow">SECURE CHECKOUT</p>
          <h1 class="checkout-title">Complete your order</h1>
        </div>
        <a class="checkout-back-link" href="/cart">← Back to cart</a>
      </div>

      <ol class="checkout-progress" aria-label="Checkout progress">
        <li class="checkout-progress-done">Cart</li>
        <li class="checkout-progress-current" aria-current="step">Delivery & payment</li>
        <li>Confirmation</li>
      </ol>

      <form class="checkout-inner" id="checkout-form">
        <section class="checkout-left" aria-label="Your details">
          <section class="checkout-section">
            <div class="checkout-section-heading">
              <span class="checkout-section-number">1</span>
              <div class="checkout-section-copy">
                <h2 class="checkout-section-title">Contact information</h2>
                <p>We’ll use these details for order updates.</p>
              </div>
            </div>
            <div class="checkout-form">
              <div class="checkout-form-row">
                <div class="checkout-field">
                  <label for="co-fname">First name</label>
                  <input id="co-fname" name="firstName" type="text" autocomplete="given-name" required>
                </div>
                <div class="checkout-field">
                  <label for="co-lname">Last name</label>
                  <input id="co-lname" name="lastName" type="text" autocomplete="family-name" required>
                </div>
              </div>
              <div class="checkout-field">
                <label for="co-email">Email address</label>
                <input id="co-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required>
              </div>
              <div class="checkout-field">
                <label for="co-phone">Mobile number</label>
                <input id="co-phone" name="phone" type="tel" autocomplete="tel" placeholder="+91 98765 43210" required>
              </div>
            </div>
          </section>

          <section class="checkout-section">
            <div class="checkout-section-heading">
              <span class="checkout-section-number">2</span>
              <div class="checkout-section-copy">
                <h2 class="checkout-section-title">Delivery address</h2>
                <p>Where should we deliver your order?</p>
              </div>
            </div>
            <div class="checkout-form">
              <div class="checkout-field">
                <label for="co-addr1">Address</label>
                <input id="co-addr1" name="address" type="text" autocomplete="address-line1" placeholder="House number and street" required>
              </div>
              <div class="checkout-field">
                <label for="co-addr2">Apartment, suite, landmark <span>(optional)</span></label>
                <input id="co-addr2" name="addressLine2" type="text" autocomplete="address-line2">
              </div>
              <div class="checkout-form-row">
                <div class="checkout-field">
                  <label for="co-city">City</label>
                  <input id="co-city" name="city" type="text" autocomplete="address-level2" required>
                </div>
                <div class="checkout-field">
                  <label for="co-pin">PIN code</label>
                  <input id="co-pin" name="postalCode" type="text" inputmode="numeric" autocomplete="postal-code" pattern="[1-9][0-9]{5}" maxlength="6" placeholder="560001" required>
                </div>
              </div>
              <div class="checkout-form-row">
                <div class="checkout-field">
                  <label for="co-state">State / Union Territory</label>
                  <select id="co-state" name="state" autocomplete="address-level1" required>
                    <option value="">Select your state</option>
                    ${stateOptions}
                  </select>
                </div>
                <div class="checkout-field">
                  <label for="co-country">Country</label>
                  <input id="co-country" name="country" value="India" readonly>
                </div>
              </div>
            </div>
          </section>

          <section class="checkout-section">
            <div class="checkout-section-heading">
              <span class="checkout-section-number">3</span>
              <div class="checkout-section-copy">
                <h2 class="checkout-section-title">Payment method</h2>
                <p>Choose how you’d like to pay.</p>
              </div>
            </div>
            <div class="checkout-payment-options">
              <label class="checkout-payment-option active">
                <input type="radio" name="payment" value="cod" checked>
                <span class="checkout-payment-icon" aria-hidden="true">💵</span>
                <span class="checkout-payment-copy">
                  <strong>Cash on delivery</strong>
                  <small>Pay when your order arrives</small>
                </span>
              </label>
              <label class="checkout-payment-option">
                <input type="radio" name="payment" value="upi">
                <span class="checkout-payment-icon" aria-hidden="true">📱</span>
                <span class="checkout-payment-copy">
                  <strong>UPI</strong>
                  <small>Demo option — no payment will be collected</small>
                </span>
              </label>
              <label class="checkout-payment-option">
                <input type="radio" name="payment" value="card">
                <span class="checkout-payment-icon" aria-hidden="true">💳</span>
                <span class="checkout-payment-copy">
                  <strong>Credit or debit card</strong>
                  <small>Demo option — no card details required</small>
                </span>
              </label>
            </div>
            <p class="checkout-payment-note">🔒 This is a demo checkout. No real payment will be processed.</p>
          </section>
        </section>

        <aside class="checkout-right" aria-labelledby="checkout-summary-title">
          <div class="checkout-order-summary">
            <h2 id="checkout-summary-title">Order summary <span>${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'}</span></h2>
            <div class="checkout-items" aria-label="Items in your order">
              ${items.map((item) => {
    const name = escapeHTML(item.name);
    const image = escapeHTML(item.image);
    const price = Number(item.price) || 0;
    const quantity = Number(item.qty) || 0;
    return `
                <article class="checkout-item">
                  <div class="checkout-item-img">
                    ${image
    ? `<img src="${image}" alt="${name}" loading="lazy">`
    : '<span class="checkout-image-placeholder" aria-hidden="true">🛍</span>'}
                    <span class="checkout-item-qty">${quantity}</span>
                  </div>
                  <div class="checkout-item-info">
                    <p class="checkout-item-name">${name}</p>
                    <p class="checkout-item-price">${formatPriceInINR(price)} each</p>
                  </div>
                  <p class="checkout-item-total">${formatPriceInINR(price * quantity)}</p>
                </article>
              `;
  }).join('')}
            </div>
            <div class="checkout-totals">
              <div class="checkout-totals-row">
                <span class="checkout-totals-label">Subtotal</span>
                <span class="checkout-totals-value">${formatPriceInINR(totals.subtotal)}</span>
              </div>
              <div class="checkout-totals-row">
                <span class="checkout-totals-label">Shipping</span>
                <span class="checkout-totals-value ${totals.shipping === 'FREE' ? 'checkout-free' : ''}">
                  ${totals.shipping === 'FREE' ? 'Free' : formatPriceInINR(totals.shipping)}
                </span>
              </div>
              <p class="checkout-shipping-note">Shipping is estimated from your order total.</p>
              <div class="checkout-totals-divider"></div>
              <div class="checkout-totals-row checkout-totals-total">
                <span class="checkout-totals-label">Total</span>
                <span class="checkout-totals-value">${formatPriceInINR(totals.total)}</span>
              </div>
            </div>
            <button class="checkout-btn-place-order" type="submit">
              Place order <span>${formatPriceInINR(totals.total)}</span>
            </button>
            <p class="checkout-secure-note">🔒 Secure checkout · Demo order only</p>
            <div class="checkout-next-steps">
              <h3>Next steps</h3>
              <ul>
                <li><span class="checkout-next-step-icon" aria-hidden="true">✓</span> Order confirmation</li>
                <li><span class="checkout-next-step-icon" aria-hidden="true">📦</span> Packed within 1–2 days</li>
                <li><span class="checkout-next-step-icon" aria-hidden="true">🚚</span> Delivered in 3–5 days</li>
                <li><span class="checkout-next-step-icon" aria-hidden="true">↩</span> 30-day easy returns</li>
              </ul>
            </div>
          </div>
        </aside>
      </form>
    </div>
  `;

  block.querySelectorAll('.checkout-payment-option input').forEach((input) => {
    input.addEventListener('change', () => {
      block.querySelectorAll('.checkout-payment-option').forEach((option) => {
        option.classList.toggle('active', option.querySelector('input').checked);
      });
    });
  });

  block.querySelector('#checkout-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const currentItems = getItems();
    if (!currentItems.length) {
      renderCheckout(block, [], getTotals([]));
      return;
    }

    const paymentMethod = form.querySelector('input[name="payment"]:checked')?.value || 'cod';
    const orderId = saveOrder(items, totals, paymentMethod);
    form.querySelector('.checkout-btn-place-order').disabled = true;
    clearCart();
    window.location.href = `/checkout/complete?order=${encodeURIComponent(orderId)}`;
  });
}

export default async function decorate(block) {
  const config = readBlockConfig(block);

  const urlParams = new URLSearchParams(window.location.search);
  const orderId = urlParams.get('order');
  const isConfirmed = String(config.status || '').trim().toLowerCase() === 'confirmed'
    || urlParams.get('status') === 'confirmed'
    || Boolean(orderId);

  if (isConfirmed) {
    renderConfirmed(block, orderId || generateOrderId());
    return;
  }

  block.innerHTML = `
    <div class="checkout-loading">
      <div class="checkout-spinner"></div>
      <p>Preparing your checkout...</p>
    </div>
  `;

  const items = await enrichItems(getItems());
  renderCheckout(block, items, getTotals(items));
}
