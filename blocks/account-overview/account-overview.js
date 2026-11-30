import {
  getProfile, getOrders, getOrderCount, formatDate,
} from '../../scripts/account.js';

export default function decorate(block) {
  const profile = getProfile();
  const orders = getOrders();
  const recentOrder = orders[0];

  block.innerHTML = `
    <div class="account-overview-inner">

      <!-- Sidebar -->
      <div class="account-sidebar">
        <div class="account-avatar">
          <span>${profile.avatar || profile.name.slice(0, 2).toUpperCase()}</span>
        </div>
        <h2 class="account-name">${profile.name}</h2>
        <p class="account-email">${profile.email}</p>
        <p class="account-member">Member since ${formatDate(profile.memberSince)}</p>
        <nav class="account-nav">
          <a href="/account" class="account-nav-link active">
            <span>👤</span> Overview
          </a>
          <a href="/account/orders" class="account-nav-link">
            <span>📦</span> My Orders
          </a>
          <a href="/account#profile" class="account-nav-link">
            <span>✏️</span> Edit Profile
          </a>
          <a href="/account#address" class="account-nav-link">
            <span>📍</span> Addresses
          </a>
          <a href="/wishlist" class="account-nav-link">
            <span>❤️</span> Wishlist
          </a>
        </nav>
      </div>

      <!-- Main content -->
      <div class="account-main">

        <!-- Stats -->
        <div class="account-stats">
          <div class="account-stat">
            <span class="account-stat-num">${getOrderCount()}</span>
            <span class="account-stat-label">Total Orders</span>
          </div>
          <div class="account-stat">
            <span class="account-stat-num">${orders.filter(o => o.status === 'Delivered').length}</span>
            <span class="account-stat-label">Delivered</span>
          </div>
          <div class="account-stat">
            <span class="account-stat-num">${orders.filter(o => o.status === 'Processing' || o.status === 'Shipped').length}</span>
            <span class="account-stat-label">In Progress</span>
          </div>
          <div class="account-stat">
            <span class="account-stat-num">$${orders.reduce((sum, o) => sum + parseFloat(o.total), 0).toFixed(0)}</span>
            <span class="account-stat-label">Total Spent</span>
          </div>
        </div>

        <!-- Recent Order -->
        ${recentOrder ? `
          <div class="account-section">
            <div class="account-section-header">
              <h3>Recent Order</h3>
              <a href="/account/orders" class="account-section-link">View All Orders →</a>
            </div>
            <div class="account-recent-order">
              <div class="account-recent-order-info">
                <p class="account-recent-order-id">${recentOrder.id}</p>
                <p class="account-recent-order-date">${formatDate(recentOrder.date)}</p>
              </div>
              <span class="account-status-badge" style="background: ${import('./account-overview.js').then ? '' : ''}">
                ${recentOrder.status}
              </span>
              <p class="account-recent-order-total">$${recentOrder.total}</p>
              <p class="account-recent-order-items">${recentOrder.itemsCount} item${recentOrder.itemsCount !== 1 ? 's' : ''}</p>
            </div>
          </div>
        ` : ''}

        <!-- Profile -->
        <div class="account-section" id="profile">
          <div class="account-section-header">
            <h3>Profile Information</h3>
            <button class="account-edit-btn" id="account-edit-profile">Edit</button>
          </div>
          <div class="account-profile-info" id="account-profile-view">
            <div class="account-info-row">
              <span class="account-info-label">Full Name</span>
              <span class="account-info-value">${profile.name}</span>
            </div>
            <div class="account-info-row">
              <span class="account-info-label">Email</span>
              <span class="account-info-value">${profile.email}</span>
            </div>
            <div class="account-info-row">
              <span class="account-info-label">Phone</span>
              <span class="account-info-value">${profile.phone || '—'}</span>
            </div>
          </div>
          <div class="account-profile-form" id="account-profile-form" style="display:none">
            <div class="account-form-field">
              <label>Full Name</label>
              <input type="text" id="edit-name" value="${profile.name}">
            </div>
            <div class="account-form-field">
              <label>Email</label>
              <input type="email" id="edit-email" value="${profile.email}">
            </div>
            <div class="account-form-field">
              <label>Phone</label>
              <input type="tel" id="edit-phone" value="${profile.phone || ''}">
            </div>
            <div class="account-form-actions">
              <button class="account-btn-save" id="account-save-profile">Save Changes</button>
              <button class="account-btn-cancel" id="account-cancel-profile">Cancel</button>
            </div>
          </div>
        </div>

        <!-- Address -->
        <div class="account-section" id="address">
          <div class="account-section-header">
            <h3>Default Address</h3>
          </div>
          <div class="account-info-row">
            <span class="account-info-label">Address</span>
            <span class="account-info-value">
              ${profile.address?.line1 || '—'},
              ${profile.address?.city || ''},
              ${profile.address?.state || ''},
              ${profile.address?.pin || ''}
            </span>
          </div>
        </div>

        <!-- Quick Links -->
        <div class="account-quick-links">
          <a href="/category/all" class="account-quick-link">
            <span>🛍️</span>
            <span>Continue Shopping</span>
          </a>
          <a href="/cart" class="account-quick-link">
            <span>🛒</span>
            <span>View Cart</span>
          </a>
          <a href="/account/orders" class="account-quick-link">
            <span>📦</span>
            <span>Track Orders</span>
          </a>
          <a href="/category/all" class="account-quick-link">
            <span>❤️</span>
            <span>Wishlist</span>
          </a>
        </div>

      </div>
    </div>
  `;

  // Status badge colors
  const badge = block.querySelector('.account-status-badge');
  if (badge && recentOrder) {
    const colors = { Delivered: '#27ae60', Shipped: '#3498db', Processing: '#f5a623', Cancelled: '#e94560' };
    badge.style.background = colors[recentOrder.status] || '#aaa';
  }

  // Edit profile toggle
  const editBtn = block.querySelector('#account-edit-profile');
  const profileView = block.querySelector('#account-profile-view');
  const profileForm = block.querySelector('#account-profile-form');

  editBtn?.addEventListener('click', () => {
    profileView.style.display = 'none';
    profileForm.style.display = 'flex';
    editBtn.style.display = 'none';
  });

  block.querySelector('#account-cancel-profile')?.addEventListener('click', () => {
    profileView.style.display = 'flex';
    profileForm.style.display = 'none';
    editBtn.style.display = 'block';
  });

  block.querySelector('#account-save-profile')?.addEventListener('click', () => {
    const name = block.querySelector('#edit-name').value.trim();
    const email = block.querySelector('#edit-email').value.trim();
    const phone = block.querySelector('#edit-phone').value.trim();
    if (!name || !email) { alert('Name and email are required.'); return; }
    const { saveProfile } = import('../../scripts/account.js');
    const updated = { ...profile, name, email, phone, avatar: name.slice(0, 2).toUpperCase() };
    localStorage.setItem('shopedge-profile', JSON.stringify(updated));
    location.reload();
  });
}