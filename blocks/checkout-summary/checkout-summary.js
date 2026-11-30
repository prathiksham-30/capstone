import { getItems, getTotals, clearCart } from '../../scripts/cart.js';
import { fetchProductsByIds } from '../../scripts/api.js';

// Generate mock order ID
function generateOrderId() {
  return `SE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

// Save order to localStorage
function saveOrder(items, totals) {
  const orderId = generateOrderId();
  const orders = JSON.parse(localStorage.getItem('shopedge-orders') || '[]');
  orders.unshift({
    id: orderId,
    date: new Date().toISOString(),
    items,
    subtotal: totals.subtotal,
    shipping: totals.shipping,
    total: totals.total,
    status: 'Processing',
  });
  localStorage.setItem('shopedge-orders', JSON.stringify(orders));
  return orderId;
}

// Enrich cart items with API data
async function enrichItems(items) {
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

// Render order confirmed page
function renderConfirmed(block, orderId) {
  block.innerHTML = `
    <div class="checkout-confirmed">
      <div class="checkout-confirmed-icon">✅</div>
      <h1 class="checkout-confirmed-title">Thank You for Your Order!</h1>
      <p class="checkout-confirmed-subtitle">Your order has been placed successfully.</p>
      <div class="checkout-confirmed-order">
        <p class="checkout-confirmed-order-label">Order ID</p>
        <p class="checkout-confirmed-order-id">${orderId}</p>
      </div>
      <div class="checkout-confirmed-steps">
        <h3>What happens next?</h3>
        <div class="checkout-steps-list">
          <div class="checkout-step">
            <span class="checkout-step-num">1</span>
            <div>
              <strong>Order Confirmation</strong>
              <p>You'll receive a confirmation email shortly.</p>
            </div>
          </div>
          <div class="checkout-step">
            <span class="checkout-step-num">2</span>
            <div>
              <strong>Processing</strong>
              <p>We'll prepare your items within 1-2 business days.</p>
            </div>
          </div>
          <div class="checkout-step">
            <span class="checkout-step-num">3</span>
            <div>
              <strong>Shipping</strong>
              <p>Your order will be shipped and you'll get a tracking number.</p>
            </div>
          </div>
          <div class="checkout-step">
            <span class="checkout-step-num">4</span>
            <div>
              <strong>Delivery</strong>
              <p>Estimated delivery: 3-5 business days.</p>
            </div>
          </div>
        </div>
      </div>
      <div class="checkout-confirmed-actions">
        <a href="/category/all" class="checkout-btn-primary">Continue Shopping</a>
        <a href="/account" class="checkout-btn-secondary">View My Orders</a>
      </div>
    </div>
  `;
}

// Render checkout form
function renderCheckout(block, items, totals) {
  if (!items.length) {
    block.innerHTML = `
      <div class="checkout-empty">
        <h2>Your cart is empty</h2>
        <p>Add some items before checking out.</p>
        <a href="/category/all" class="checkout-btn-primary">Start Shopping</a>
      </div>
    `;
    return;
  }

  block.innerHTML = `
    <div class="checkout-inner">
      <div class="checkout-left">
        <h1 class="checkout-title">Checkout</h1>

        <!-- Contact Info -->
        <div class="checkout-section">
          <h2 class="checkout-section-title">Contact Information</h2>
          <div class="checkout-form">
            <div class="checkout-form-row">
              <div class="checkout-field">
                <label>First Name</label>
                <input type="text" id="co-fname" placeholder="John" required>
              </div>
              <div class="checkout-field">
                <label>Last Name</label>
                <input type="text" id="co-lname" placeholder="Doe" required>
              </div>
            </div>
            <div class="checkout-field">
              <label>Email</label>
              <input type="email" id="co-email" placeholder="john@example.com" required>
            </div>
            <div class="checkout-field">
              <label>Phone</label>
              <input type="tel" id="co-phone" placeholder="+91 98765 43210">
            </div>
          </div>
        </div>

        <!-- Shipping Address -->
        <div class="checkout-section">
          <h2 class="checkout-section-title">Shipping Address</h2>
          <div class="checkout-form">
            <div class="checkout-field">
              <label>Address Line 1</label>
              <input type="text" id="co-addr1" placeholder="123 Main Street" required>
            </div>
            <div class="checkout-field">
              <label>Address Line 2</label>
              <input type="text" id="co-addr2" placeholder="Apartment, suite, etc. (optional)">
            </div>
            <div class="checkout-form-row">
              <div class="checkout-field">
                <label>City</label>
                <input type="text" id="co-city" placeholder="Bangalore" required>
              </div>
              <div class="checkout-field">
                <label>PIN Code</label>
                <input type="text" id="co-pin" placeholder="560001" required>
              </div>
            </div>
            <div class="checkout-field">
              <label>State</label>
              <select id="co-state">
                <option value="">Select State</option>
                <option>Karnataka</option>
                <option>Maharashtra</option>
                <option>Tamil Nadu</option>
                <option>Delhi</option>
                <option>Gujarat</option>
                <option>Rajasthan</option>
                <option>Uttar Pradesh</option>
                <option>West Bengal</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Payment (mock) -->
        <div class="checkout-section">
          <h2 class="checkout-section-title">Payment Method</h2>
          <div class="checkout-payment-options">
            <label class="checkout-payment-option active">
              <input type="radio" name="payment" value="cod" checked>
              <span class="checkout-payment-icon">💵</span>
              <span>Cash on Delivery</span>
            </label>
            <label class="checkout-payment-option">
              <input type="radio" name="payment" value="upi">
              <span class="checkout-payment-icon">📱</span>
              <span>UPI</span>
            </label>
            <label class="checkout-payment-option">
              <input type="radio" name="payment" value="card">
              <span class="checkout-payment-icon">💳</span>
              <span>Credit / Debit Card</span>
            </label>
          </div>
          <p class="checkout-payment-note">🔒 This is a demo store. No real payment will be processed.</p>
        </div>

        <button class="checkout-btn-place-order" id="checkout-place-order">
          Place Order → $${totals.total}
        </button>
      </div>

      <!-- Order Summary -->
      <div class="checkout-right">
        <div class="checkout-order-summary">
          <h2>Order Summary</h2>
          <div class="checkout-items">
            ${items.map((item) => `
              <div class="checkout-item">
                <div class="checkout-item-img">
                  <img src="${item.image}" alt="${item.name}" loading="lazy">
                  <span class="checkout-item-qty">${item.qty}</span>
                </div>
                <div class="checkout-item-info">
                  <p class="checkout-item-name">${item.name}</p>
                  <p class="checkout-item-price">$${item.price}</p>
                </div>
                <p class="checkout-item-total">$${(item.price * item.qty).toFixed(2)}</p>
              </div>
            `).join('')}
          </div>
          <div class="checkout-totals">
            <div class="checkout-totals-row">
              <span>Subtotal</span>
              <span>$${totals.subtotal}</span>
            </div>
            <div class="checkout-totals-row">
              <span>Shipping</span>
              <span class="${totals.shipping === 'FREE' ? 'checkout-free' : ''}">
                ${totals.shipping === 'FREE' ? 'FREE' : `$${totals.shipping}`}
              </span>
            </div>
            <div class="checkout-totals-divider"></div>
            <div class="checkout-totals-row checkout-totals-total">
              <span>Total</span>
              <span>$${totals.total}</span>
            </div>
          </div>
          <div class="checkout-next-steps">
            <h3>Next Steps</h3>
            <ul>
              <li>✅ Order confirmation email</li>
              <li>📦 Packed within 1-2 days</li>
              <li>🚚 Delivered in 3-5 days</li>
              <li>↩️ 30-day easy returns</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;

  // Payment option toggle
  block.querySelectorAll('.checkout-payment-option').forEach((opt) => {
    opt.addEventListener('click', () => {
      block.querySelectorAll('.checkout-payment-option').forEach((o) => o.classList.remove('active'));
      opt.classList.add('active');
    });
  });

  // Place order
  block.querySelector('#checkout-place-order').addEventListener('click', () => {
    // Basic validation
    const fname = block.querySelector('#co-fname').value.trim();
    const email = block.querySelector('#co-email').value.trim();
    const addr1 = block.querySelector('#co-addr1').value.trim();
    const city = block.querySelector('#co-city').value.trim();
    const pin = block.querySelector('#co-pin').value.trim();

    if (!fname || !email || !addr1 || !city || !pin) {
      alert('Please fill in all required fields.');
      return;
    }

    // Save order
    const orderId = saveOrder(items, totals);

    // Clear cart
    clearCart();
    window.dispatchEvent(new Event('cart-updated'));

    // Redirect to confirmation
    window.location.href = `/checkout/complete?order=${orderId}`;
  });
}

export default async function decorate(block) {
  // Check if this is the confirmation page
  const configRows = [...block.querySelectorAll(':scope > div')];
  const config = {};
  configRows.forEach((row) => {
    const key = row.children[0]?.textContent.trim().toLowerCase();
    const value = row.children[1]?.textContent.trim();
    if (key && value) config[key] = value;
  });

  // Check URL for order confirmation
  const urlParams = new URLSearchParams(window.location.search);
  const orderId = urlParams.get('order');
  const isConfirmed = config.status === 'confirmed' || orderId;

  if (isConfirmed) {
    const confirmedOrderId = orderId || generateOrderId();
    renderConfirmed(block, confirmedOrderId);
    return;
  }

  // Show loading
  block.innerHTML = `
    <div class="checkout-loading">
      <div class="checkout-spinner"></div>
      <p>Loading checkout...</p>
    </div>
  `;

  const rawItems = getItems();
  const items = await enrichItems(rawItems);
  const totals = getTotals();

  renderCheckout(block, items, totals);
}