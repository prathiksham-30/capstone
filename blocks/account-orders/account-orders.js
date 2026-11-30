import { getOrders, formatDate, getStatusColor } from '../../scripts/account.js';

export default function decorate(block) {
  const orders = getOrders();

  block.innerHTML = `
    <div class="account-orders-inner">
      <div class="account-orders-header">
        <h1>My Orders</h1>
        <a href="/account" class="account-orders-back">← Back to Account</a>
      </div>
      ${!orders.length ? `
        <div class="account-orders-empty">
          <p>📦 You haven't placed any orders yet.</p>
          <a href="/category/all" class="account-orders-btn">Start Shopping</a>
        </div>
      ` : `
        <div class="account-orders-list">
          ${orders.map((order) => `
            <div class="account-order-card" data-order-id="${order.id}">
              <div class="account-order-summary">
                <div class="account-order-info">
                  <p class="account-order-id">${order.id}</p>
                  <p class="account-order-date">${formatDate(order.date)}</p>
                </div>
                <div class="account-order-meta">
                  <span class="account-order-status" style="background:${getStatusColor(order.status)}">
                    ${order.status}
                  </span>
                  <p class="account-order-items">${order.itemsCount} item${order.itemsCount !== 1 ? 's' : ''}</p>
                  <p class="account-order-total">$${order.total}</p>
                </div>
                <button class="account-order-toggle" data-order-id="${order.id}" aria-expanded="false">
                  View Details ▼
                </button>
              </div>
              <div class="account-order-items-detail" id="order-items-${order.id}" style="display:none">
                ${order.items?.length ? `
                  <div class="account-order-items-list">
                    ${order.items.map((item) => `
                      <div class="account-order-item">
                        <a href="/product/index?id=${item.id}" class="account-order-item-img">
                          <img src="${item.image}" alt="${item.name}" loading="lazy"
                            onerror="this.src='https://placehold.co/60x60/f8f8f8/999?text=IMG'">
                        </a>
                        <div class="account-order-item-info">
                          <a href="/product/index?id=${item.id}" class="account-order-item-name">${item.name}</a>
                          <p class="account-order-item-price">$${item.price} × ${item.qty}</p>
                        </div>
                        <p class="account-order-item-total">$${(item.price * item.qty).toFixed(2)}</p>
                      </div>
                    `).join('')}
                  </div>
                  <div class="account-order-actions">
                    <a href="/category/all" class="account-order-btn-reorder">Shop Again</a>
                  </div>
                ` : '<p class="account-order-no-items">No item details available.</p>'}
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  // Toggle order details
  block.querySelectorAll('.account-order-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const orderId = btn.dataset.orderId;
      const detail = block.querySelector(`#order-items-${orderId}`);
      const isOpen = detail.style.display !== 'none';
      detail.style.display = isOpen ? 'none' : 'block';
      btn.textContent = isOpen ? 'View Details ▼' : 'Hide Details ▲';
      btn.setAttribute('aria-expanded', !isOpen);
    });
  });
}