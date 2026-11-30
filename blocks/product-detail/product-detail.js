import { fetchProductById } from '../../scripts/api.js';

function getProductId(block) {
  // 1. Check ?id= query param
  const urlParams = new URLSearchParams(window.location.search);
  const qId = parseInt(urlParams.get('id'), 10);
  if (!Number.isNaN(qId)) return qId;

  // 2. Check block config
  const configured = block.querySelector(':scope > div > div:last-child')?.textContent.trim();
  if (configured && configured !== 'auto') return parseInt(configured, 10);

  // 3. Check URL path /product/42
  const parts = window.location.pathname.split('/').filter(Boolean);
  const pId = parseInt(parts[parts.length - 1], 10);
  return Number.isNaN(pId) ? null : pId;
}

export default async function decorate(block) {
  const id = getProductId(block);
  if (!id) {
    block.innerHTML = '<p class="pdp-error">Product not found.</p>';
    return;
  }

  block.innerHTML = `
    <div class="pdp-loading">
      <div class="pdp-spinner"></div>
      <p>Loading product...</p>
    </div>
  `;

  const product = await fetchProductById(id);
  if (!product) {
    block.innerHTML = '<p class="pdp-error">Product not found.</p>';
    return;
  }

  // Update page title + meta
  document.title = `${product.title} | ShopEdge`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', product.description);

  const discount = product.discountPercentage > 0
    ? Math.round(product.discountPercentage) : 0;
  const originalPrice = discount > 0
    ? (product.price / (1 - discount / 100)).toFixed(2) : null;
  const stars = '★'.repeat(Math.round(product.rating))
    + '☆'.repeat(5 - Math.round(product.rating));

  // Key features from description sentences
  const features = product.description
    .split('.')
    .map((s) => s.trim())
    .filter((s) => s.length > 10)
    .slice(0, 5);
  const stockMarkup = product.stock < 10
    ? `<p class="pdp-stock-warning">⚠️ Only ${product.stock} left in stock!</p>`
    : `<p class="pdp-stock-ok">✅ In Stock (${product.stock} available)</p>`;

  block.innerHTML = '';
  block.innerHTML = `
    <div class="pdp-inner">
      <div class="pdp-image-col">
        <div class="pdp-media">
          <div class="pdp-thumbnails">
            ${(product.images || [product.thumbnail]).slice(0, 5).map((img, i) => `
              <button class="pdp-thumb${i === 0 ? ' active' : ''}" data-src="${img}" aria-label="View image ${i + 1}">
                <img src="${img}" alt="${product.title} ${i + 1}" loading="lazy">
              </button>
            `).join('')}
          </div>
          <div class="pdp-main-image">
            <img
              src="${product.images?.[0] || product.thumbnail}"
              alt="${product.title}"
              id="pdp-main-img"
              loading="eager"
            >
            ${discount > 0 ? `<span class="pdp-badge">-${discount}% off</span>` : ''}
          </div>
        </div>
      </div>
      <div class="pdp-info-col">
        <div class="pdp-breadcrumb">
          <a href="/">Home</a>
          <span>›</span>
          <a href="/category/${product.category}">${product.category.replace(/-/g, ' ')}</a>
          <span>›</span>
          <span>${product.title}</span>
        </div>
        <p class="pdp-brand">${product.brand || product.category}</p>
        <h1 class="pdp-title">${product.title}</h1>
        <div class="pdp-rating">
          <span class="pdp-stars">${stars}</span>
          <span class="pdp-rating-value">${product.rating.toFixed(1)}</span>
          <span class="pdp-reviews">(${product.reviews?.length || 0} reviews)</span>
        </div>
        <div class="pdp-pricing">
          <span class="pdp-price">$${product.price}</span>
          ${originalPrice ? `
            <span class="pdp-original">$${originalPrice}</span>
            <span class="pdp-discount">${discount}% off</span>
          ` : ''}
        </div>
        ${stockMarkup}
        <p class="pdp-description">${product.description}</p>
        <div class="pdp-features">
          <h3>Key Features</h3>
          <ul>
            ${features.map((f) => `<li>${f}</li>`).join('')}
          </ul>
        </div>
        <div class="pdp-meta">
          <p><strong>SKU:</strong> ${product.sku || `SE-${product.id}`}</p>
          <p><strong>Category:</strong> <a href="/category/${product.category}">${product.category.replace(/-/g, ' ')}</a></p>
          ${product.brand ? `<p><strong>Brand:</strong> ${product.brand}</p>` : ''}
        </div>
      </div>
      <aside class="pdp-buy-box" aria-label="Purchase options">
        <div class="pdp-buy-price">
          <span class="pdp-price">$${product.price}</span>
          ${discount > 0 ? `<span class="pdp-buy-discount">${discount}% off</span>` : ''}
        </div>
        ${originalPrice ? `<p class="pdp-buy-mrp">List price <span>$${originalPrice}</span></p>` : ''}
        <p class="pdp-delivery">FREE delivery<br><strong>Ships from ShopEdge</strong></p>
        <p class="${product.stock < 10 ? 'pdp-stock-warning' : 'pdp-stock-ok'}">
          ${product.stock > 0 ? 'In Stock' : 'Currently unavailable'}
        </p>
        <div class="pdp-quantity">
          <label for="pdp-qty">Quantity</label>
          <div class="pdp-quantity-control">
            <button class="pdp-qty-btn" id="pdp-qty-minus" aria-label="Decrease quantity">−</button>
            <span class="pdp-qty-value" id="pdp-qty">1</span>
            <button class="pdp-qty-btn" id="pdp-qty-plus" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="pdp-actions">
          <button class="pdp-add-cart" id="pdp-add-cart">Add to Cart</button>
          <button class="pdp-buy-now" id="pdp-buy-now">Buy Now</button>
        </div>
        <p class="pdp-secure">🔒 Secure transaction</p>
      </aside>
    </div>
  `;

  // Thumbnail click — update main image
  const mainImg = block.querySelector('#pdp-main-img');
  block.querySelectorAll('.pdp-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      block.querySelectorAll('.pdp-thumb').forEach((t) => t.classList.remove('active'));
      thumb.classList.add('active');
      mainImg.src = thumb.dataset.src;
    });
  });

  // Quantity
  let qty = 1;
  const qtyEl = block.querySelector('#pdp-qty');
  block.querySelector('#pdp-qty-minus').addEventListener('click', () => {
    if (qty > 1) { qty -= 1; qtyEl.textContent = qty; }
  });
  block.querySelector('#pdp-qty-plus').addEventListener('click', () => {
    if (qty < product.stock) { qty += 1; qtyEl.textContent = qty; }
  });

  // Add to cart
  block.querySelector('#pdp-add-cart').addEventListener('click', () => {
    const cart = JSON.parse(localStorage.getItem('shopedge-cart') || '[]');
    const existing = cart.find((i) => i.id === product.id);
    if (existing) existing.qty += qty;
    else cart.push({ id: product.id, qty });
    localStorage.setItem('shopedge-cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    const btn = block.querySelector('#pdp-add-cart');
    btn.textContent = 'Added to Cart ✓';
    btn.classList.add('added');
    setTimeout(() => {
      btn.textContent = 'Add to Cart';
      btn.classList.remove('added');
    }, 2000);
  });

  // Buy now
  block.querySelector('#pdp-buy-now').addEventListener('click', () => {
    const cart = JSON.parse(localStorage.getItem('shopedge-cart') || '[]');
    const existing = cart.find((i) => i.id === product.id);
    if (existing) existing.qty += qty;
    else cart.push({ id: product.id, qty });
    localStorage.setItem('shopedge-cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    window.location.href = '/cart';
  });

  // Store product data for other blocks
  Reflect.set(window, '__pdpProduct', product);
}
