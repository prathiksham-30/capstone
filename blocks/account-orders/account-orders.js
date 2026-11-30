import {
  formatDate,
  formatOrderAmount,
  getOrderItemsCount,
  getOrders,
  getStatusColor,
} from '../../scripts/account.js';

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function renderOrderItem(order, item) {
  const name = escapeHTML(item.name || `Product ${item.id}`);
  const image = escapeHTML(item.image || '');
  const quantity = Number(item.qty) || 1;
  const productURL = `/product/?id=${encodeURIComponent(item.id)}`;

  return `
    <article class="account-order-item">
      <a href="${productURL}" class="account-order-item-img" aria-label="View ${name}">
        ${image
    ? `<img src="${image}" alt="" loading="lazy">`
    : '<span aria-hidden="true">▧</span>'}
      </a>
      <div class="account-order-item-info">
        <a href="${productURL}" class="account-order-item-name">${name}</a>
        <p class="account-order-item-price">${formatOrderAmount(order, item.price)} × ${quantity}</p>
      </div>
      <p class="account-order-item-total">${formatOrderAmount(order, (Number(item.price) || 0) * quantity)}</p>
    </article>
  `;
}

export default function decorate(block) {
  const orders = getOrders();

  block.innerHTML = `
    <div class="account-orders-inner">
      <div class="account-orders-header">
        <div>
          <p class="account-orders-eyebrow">YOUR ACCOUNT</p>
          <h1>My orders</h1>
          <p class="account-orders-subtitle">View your purchases and follow each order’s progress.</p>
        </div>
        <a href="/account" class="account-orders-back"><span aria-hidden="true">←</span> Back to account</a>
      </div>
      ${!orders.length ? `
        <div class="account-orders-empty">
          <span class="account-orders-empty-icon" aria-hidden="true">▣</span>
          <h2>No orders yet</h2>
          <p>Your orders will appear here after you complete checkout.</p>
          <a href="/category/all" class="account-orders-btn">Start shopping <span aria-hidden="true">→</span></a>
        </div>
      ` : `
        <div class="account-orders-list" aria-label="Order history">
          ${orders.map((order, index) => {
    const orderId = escapeHTML(order.id);
    const detailId = `account-order-details-${index + 1}`;
    const status = order.status || 'Processing';
    const itemCount = getOrderItemsCount(order);
    const itemList = Array.isArray(order.items) ? order.items : [];
    return `
            <article class="account-order-card">
              <div class="account-order-summary">
                <div class="account-order-info">
                  <p class="account-order-label">Order number</p>
                  <p class="account-order-id">${orderId}</p>
                  <p class="account-order-date">Placed ${escapeHTML(formatDate(order.date))}</p>
                </div>
                <div class="account-order-meta">
                  <span class="account-order-status" style="--status-color: ${getStatusColor(status)}">${escapeHTML(status)}</span>
                  <span class="account-order-items">${itemCount} ${itemCount === 1 ? 'item' : 'items'}</span>
                  <span class="account-order-total">${formatOrderAmount(order)}</span>
                </div>
                <button
                  class="account-order-toggle"
                  type="button"
                  aria-expanded="false"
                  aria-controls="${detailId}"
                >
                  View details <span aria-hidden="true">⌄</span>
                </button>
              </div>
              <div class="account-order-items-detail" id="${detailId}" hidden>
                <div class="account-order-detail-heading">
                  <h2>Items in this order</h2>
                  <span>${itemCount} ${itemCount === 1 ? 'item' : 'items'}</span>
                </div>
                ${itemList.length
    ? `<div class="account-order-items-list">${itemList.map((item) => renderOrderItem(order, item)).join('')}</div>`
    : '<p class="account-order-no-items">Item details are not available for this order.</p>'}
                <div class="account-order-actions">
                  <a href="/category/all" class="account-order-btn-reorder">Shop again <span aria-hidden="true">→</span></a>
                </div>
              </div>
            </article>
          `;
  }).join('')}
        </div>
      `}
    </div>
  `;

  block.querySelectorAll('.account-order-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const card = button.closest('.account-order-card');
      const details = card.querySelector('.account-order-items-detail');
      const isExpanded = button.getAttribute('aria-expanded') === 'true';
      details.hidden = isExpanded;
      button.setAttribute('aria-expanded', String(!isExpanded));
      button.innerHTML = isExpanded
        ? 'View details <span aria-hidden="true">⌄</span>'
        : 'Hide details <span aria-hidden="true">⌃</span>';
    });
  });
}
