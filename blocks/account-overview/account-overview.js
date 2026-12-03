import {
  formatDate,
  formatOrderAmount,
  getOrderAmountInINR,
  getOrderItemsCount,
  getOrders,
  getProfile,
  getStatusColor,
  saveProfile,
} from '../../scripts/account.js';
import { formatAmountInINR } from '../../scripts/currency.js';

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

export default function decorate(block) {
  const profile = getProfile();
  const orders = getOrders();
  const recentOrder = orders[0];
  const recentItemCount = recentOrder ? getOrderItemsCount(recentOrder) : 0;
  const name = profile.name || 'ShopEdge customer';
  const avatar = profile.avatar || name.slice(0, 2).toUpperCase();
  const totalSpent = orders.reduce((sum, order) => {
    const amount = getOrderAmountInINR(order);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  const address = profile.address || {};

  block.innerHTML = `
    <div class="account-overview-inner">
      <aside class="account-sidebar">
        <div class="account-customer">
          <div class="account-avatar" aria-hidden="true">${escapeHTML(avatar)}</div>
          <h2 class="account-name">${escapeHTML(name)}</h2>
          <p class="account-email">${escapeHTML(profile.email || '')}</p>
          <p class="account-member">Member since ${escapeHTML(formatDate(profile.memberSince))}</p>
        </div>
        <nav class="account-nav" aria-label="Account navigation">
          <a href="/account" class="account-nav-link active" aria-current="page">
            <span aria-hidden="true">◉</span> Overview
          </a>
          <a href="/account/orders" class="account-nav-link">
            <span aria-hidden="true">▣</span> My Orders
          </a>
          <a href="/account#profile" class="account-nav-link">
            <span aria-hidden="true">✎</span> Edit Profile
          </a>
          <a href="/account#address" class="account-nav-link">
            <span aria-hidden="true">⌖</span> Addresses
          </a>
        </nav>
      </aside>

      <div class="account-main">
        <div class="account-page-heading">
          <div>
            <p class="account-eyebrow">YOUR SHOPEDGE ACCOUNT</p>
            <h1>Welcome back, ${escapeHTML(name.split(' ')[0])}</h1>
          </div>
          <a href="/category/all" class="account-shop-link">Continue shopping <span aria-hidden="true">→</span></a>
        </div>

        <section class="account-stats" aria-label="Order summary">
          <div class="account-stat">
            <span class="account-stat-icon" aria-hidden="true">▤</span>
            <span class="account-stat-num">${orders.length}</span>
            <span class="account-stat-label">Total orders</span>
          </div>
          <div class="account-stat">
            <span class="account-stat-icon account-stat-icon-green" aria-hidden="true">✓</span>
            <span class="account-stat-num">${orders.filter((order) => order.status === 'Delivered').length}</span>
            <span class="account-stat-label">Delivered</span>
          </div>
          <div class="account-stat">
            <span class="account-stat-icon account-stat-icon-blue" aria-hidden="true">↗</span>
            <span class="account-stat-num">${orders.filter((order) => ['Processing', 'Shipped'].includes(order.status)).length}</span>
            <span class="account-stat-label">In progress</span>
          </div>
          <div class="account-stat account-stat-spent">
            <span class="account-stat-icon account-stat-icon-pink" aria-hidden="true">₹</span>
            <span class="account-stat-num">${formatAmountInINR(totalSpent)}</span>
            <span class="account-stat-label">Total spent</span>
          </div>
        </section>

        ${recentOrder ? `
          <section class="account-section account-recent-section" aria-labelledby="account-recent-title">
            <div class="account-section-header">
              <div>
                <p class="account-eyebrow">LATEST ACTIVITY</p>
                <h2 id="account-recent-title">Recent order</h2>
              </div>
              <a href="/account/orders" class="account-section-link">View all orders <span aria-hidden="true">→</span></a>
            </div>
            <a class="account-recent-order" href="/account/orders">
              <span class="account-recent-order-mark" aria-hidden="true">▣</span>
              <span class="account-recent-order-info">
                <strong class="account-recent-order-id">${escapeHTML(recentOrder.id)}</strong>
                <span class="account-recent-order-date">${escapeHTML(formatDate(recentOrder.date))}</span>
              </span>
              <span class="account-status-badge" style="--status-color: ${getStatusColor(recentOrder.status)}">
                ${escapeHTML(recentOrder.status)}
              </span>
              <span class="account-recent-order-total">${formatOrderAmount(recentOrder)}</span>
              <span class="account-recent-order-items">${recentItemCount} ${recentItemCount === 1 ? 'item' : 'items'}</span>
            </a>
          </section>
        ` : ''}

        <section class="account-section" id="profile" aria-labelledby="account-profile-title">
          <div class="account-section-header">
            <div>
              <p class="account-eyebrow">PERSONAL DETAILS</p>
              <h2 id="account-profile-title">Profile information</h2>
            </div>
            <button class="account-edit-btn" id="account-edit-profile" type="button" aria-controls="account-profile-form">Edit profile</button>
          </div>
          <div class="account-profile-info" id="account-profile-view">
            <div class="account-info-row">
              <span class="account-info-label">Full name</span>
              <span class="account-info-value">${escapeHTML(name)}</span>
            </div>
            <div class="account-info-row">
              <span class="account-info-label">Email</span>
              <span class="account-info-value">${escapeHTML(profile.email || '—')}</span>
            </div>
            <div class="account-info-row account-info-row-no-border">
              <span class="account-info-label">Phone</span>
              <span class="account-info-value">${escapeHTML(profile.phone || '—')}</span>
            </div>
          </div>
          <form class="account-profile-form" id="account-profile-form" hidden>
            <div class="account-form-field">
              <label for="edit-name">Full name</label>
              <input type="text" id="edit-name" value="${escapeHTML(name)}" required>
            </div>
            <div class="account-form-field">
              <label for="edit-email">Email</label>
              <input type="email" id="edit-email" value="${escapeHTML(profile.email || '')}" required>
            </div>
            <div class="account-form-field">
              <label for="edit-phone">Phone</label>
              <input type="tel" id="edit-phone" value="${escapeHTML(profile.phone || '')}">
            </div>
            <div class="account-form-actions">
              <button class="account-btn-save" type="submit">Save changes</button>
              <button class="account-btn-cancel" id="account-cancel-profile" type="button">Cancel</button>
            </div>
          </form>
        </section>

        <section class="account-section" id="address" aria-labelledby="account-address-title">
          <div class="account-section-header">
            <div>
              <p class="account-eyebrow">DELIVERY DETAILS</p>
              <h2 id="account-address-title">Default address</h2>
            </div>
            <span class="account-address-default">Default</span>
          </div>
          <div class="account-info-row account-info-row-no-border">
            <span class="account-info-label">Address</span>
            <span class="account-info-value">${escapeHTML([
    address.line1,
    address.city,
    address.state,
    address.pin,
  ].filter(Boolean).join(', ') || 'No address saved yet')}</span>
          </div>
        </section>

        <nav class="account-quick-links" aria-label="Quick links">
          <a href="/account/orders" class="account-quick-link">
            <span class="account-quick-link-icon" aria-hidden="true">▣</span>
            <span class="account-quick-link-copy"><strong>Track your orders</strong><small>Check delivery progress</small></span>
            <span class="account-quick-link-arrow" aria-hidden="true">→</span>
          </a>
          <a href="/cart" class="account-quick-link">
            <span class="account-quick-link-icon" aria-hidden="true">🛒</span>
            <span class="account-quick-link-copy"><strong>View your cart</strong><small>Pick up where you left off</small></span>
            <span class="account-quick-link-arrow" aria-hidden="true">→</span>
          </a>
          <a href="/category/all" class="account-quick-link">
            <span class="account-quick-link-icon" aria-hidden="true">⌕</span>
            <span class="account-quick-link-copy"><strong>Explore products</strong><small>Find something you’ll love</small></span>
            <span class="account-quick-link-arrow" aria-hidden="true">→</span>
          </a>
        </nav>
      </div>
    </div>
  `;

  const editButton = block.querySelector('#account-edit-profile');
  const profileView = block.querySelector('#account-profile-view');
  const profileForm = block.querySelector('#account-profile-form');

  editButton?.addEventListener('click', () => {
    profileView.hidden = true;
    profileForm.hidden = false;
    editButton.hidden = true;
    block.querySelector('#edit-name').focus();
  });

  block.querySelector('#account-cancel-profile')?.addEventListener('click', () => {
    profileView.hidden = false;
    profileForm.hidden = true;
    editButton.hidden = false;
    editButton.focus();
  });

  profileForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;

    const updatedName = block.querySelector('#edit-name').value.trim();
    const email = block.querySelector('#edit-email').value.trim();
    const phone = block.querySelector('#edit-phone').value.trim();
    if (!updatedName || !email) return;

    saveProfile({
      ...profile,
      name: updatedName,
      email,
      phone,
      avatar: updatedName.slice(0, 2).toUpperCase(),
    });
    window.location.reload();
  });
}
