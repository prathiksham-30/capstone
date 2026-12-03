import { fetchProductsByCategory, fetchProductsByApiCategory } from '../../scripts/api.js';
import { addItem } from '../../scripts/cart.js';
import { formatPriceInINR } from '../../scripts/currency.js';
import { createProductSortSelect, sortProducts } from '../../scripts/teaser-utils.js';

const SHOPEDGE_CATEGORIES = ['all', 'shoes', 'clothing', 'accessories', 'gadgets', 'beauty', 'home-living', 'groceries'];

function getConfig(block) {
  const rows = [...block.querySelectorAll(':scope > div')];
  const firstCells = [...(rows[0]?.querySelectorAll(':scope > div') || [])];
  const firstValues = firstCells.map((cell) => cell.textContent.trim());
  const headers = firstValues.map((value) => value.toLowerCase());
  const categoryIndex = headers.indexOf('category');
  const apiSlugIndex = headers.indexOf('api-slug');
  const limitIndex = headers.indexOf('limit');

  if (rows.length > 1 && categoryIndex >= 0 && apiSlugIndex >= 0 && limitIndex >= 0) {
    const values = [...rows[1].querySelectorAll(':scope > div')].map((cell) => cell.textContent.trim());
    return {
      category: values[categoryIndex],
      apiSlug: values[apiSlugIndex],
      limit: values[limitIndex],
    };
  }

  if (firstCells.length >= 3) {
    return {
      category: firstValues[0],
      apiSlug: firstValues[1],
      limit: firstValues[2],
    };
  }

  const config = {};
  rows.forEach((row) => {
    const cells = [...row.querySelectorAll(':scope > div')];
    const key = cells[0]?.textContent.trim().toLowerCase();
    const value = cells[1]?.textContent.trim();
    if (key && value) config[key] = value;
  });
  return {
    category: config.category,
    apiSlug: config['api-slug'],
    limit: config.limit,
  };
}

function renderCard(product, category) {
  const card = document.createElement('div');
  card.className = 'product-teaser-card';

  const discount = product.discountPercentage > 0
    ? Math.round(product.discountPercentage)
    : 0;
  const originalPrice = discount > 0
    ? (product.price / (1 - discount / 100)).toFixed(2)
    : null;
  const stars = '★'.repeat(Math.round(product.rating)) + '☆'.repeat(5 - Math.round(product.rating));

  const brand = product.brand || product.category;
  const brandFilter = encodeURIComponent(brand);
  const categoryPath = encodeURIComponent(category);
  card.innerHTML = `
    <div class="product-teaser-image">
      <a href="/product/?id=${product.id}" class="product-teaser-image-link">
        <img
          src="${product.thumbnail}"
          alt="${product.title}"
          loading="lazy"
          decoding="async"
        >
      </a>
      ${product.stock < 10 ? `<span class="product-teaser-stock">Only ${product.stock} left</span>` : ''}
      <button
        class="product-teaser-cta"
        data-id="${product.id}"
        aria-label="Add ${product.title} to cart"
      >+</button>
    </div>
    <div class="product-teaser-info">
      ${discount > 0 ? `
        <div class="product-teaser-deal">
          <span class="product-teaser-badge">${discount}% off</span>
          <span>Limited time deal</span>
        </div>
      ` : ''}
      <div class="product-teaser-pricing">
        <span class="product-teaser-price">${formatPriceInINR(product.price)}</span>
        ${originalPrice ? `<span class="product-teaser-original">M.R.P. ${formatPriceInINR(originalPrice)}</span>` : ''}
      </div>
      <h3 class="product-teaser-title">
        <a href="/product/?id=${product.id}" class="product-teaser-title-link">${product.title}</a>
      </h3>
      <div class="product-teaser-rating">
        <span class="product-teaser-rating-value">${(product.rating || 0).toFixed(1)}</span>
        <span class="product-teaser-stars">${stars}</span>
        <span class="product-teaser-reviews">(${product.reviews?.length || 0})</span>
      </div>
      <a class="product-teaser-brand-deals" href="/category/${categoryPath}?brand=${brandFilter}">
        Shop ${brand} deals
      </a>
    </div>
  `;

  const addToCartButton = card.querySelector('.product-teaser-cta');
  const originalAriaLabel = addToCartButton.getAttribute('aria-label');
  addToCartButton.addEventListener('click', (e) => {
    e.preventDefault();
    addItem(product, 1);
    const btn = e.target;
    btn.textContent = '✓';
    btn.classList.add('added');
    btn.setAttribute('aria-label', `Added ${product.title} to cart`);
    setTimeout(() => {
      btn.textContent = '+';
      btn.classList.remove('added');
      if (originalAriaLabel) btn.setAttribute('aria-label', originalAriaLabel);
      else btn.removeAttribute('aria-label');
    }, 2000);
  });

  return card;
}

export default async function decorate(block) {
  const config = getConfig(block);
  const configuredCategory = config.category?.toLowerCase() === 'category'
    ? ''
    : config.category;
  const category = configuredCategory || config.apiSlug || 'all';
  const parsedLimit = Number.parseInt(config.limit, 10);
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 20;

  // Auto-detect category from current product (for PDP related products)
  let resolvedCategory = category;
  if (category === 'auto') {
    const getPdpProduct = () => Reflect.get(window, '__pdpProduct');
    await new Promise((resolve) => {
      const check = () => {
        if (getPdpProduct()) resolve();
        else setTimeout(check, 200);
      };
      check();
    });
    resolvedCategory = getPdpProduct()?.category || 'all';
  }

  // ✅ Read both brand and tag filters from URL
  const urlParams = new URLSearchParams(window.location.search);
  const brandFilter = urlParams.get('brand');
  const tagFilter = urlParams.get('tag')?.toLowerCase();

  block.innerHTML = `
    <div class="product-teaser-loading">
      <div class="product-teaser-spinner"></div>
      <p>Loading products...</p>
    </div>
  `;

  // Fetch more when filtering so we have enough after filtering
  const fetchLimit = (brandFilter || tagFilter) ? 200 : limit;
  const fetchCategory = config.apiSlug || resolvedCategory;
  const fetchedProducts = SHOPEDGE_CATEGORIES.includes(fetchCategory)
    ? await fetchProductsByCategory(fetchCategory, fetchLimit)
    : await fetchProductsByApiCategory(fetchCategory, fetchLimit);

  // ✅ Apply brand filter
  let products = fetchedProducts.filter((product) => (
    !brandFilter || (product.brand || product.category) === brandFilter
  ));

  // ✅ Apply tag filter (for groceries types)
  if (tagFilter) {
    products = products.filter((product) => (
      product.tags?.some((tag) => tag.toLowerCase().includes(tagFilter))
        || product.category?.toLowerCase().includes(tagFilter)
        || product.title?.toLowerCase().includes(tagFilter)
    ));
  }

  if (!products.length) {
    block.innerHTML = `<p class="product-teaser-empty">No products found${tagFilter ? ` for "${tagFilter}"` : ''}.</p>`;
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'product-teaser-grid';
  const isCategoryListing = window.location.pathname.startsWith('/category/');
  const renderProducts = (sortBy) => {
    const visibleProducts = sortProducts(products, sortBy).slice(0, limit);
    grid.replaceChildren(
      ...visibleProducts.map((product) => renderCard(product, resolvedCategory)),
    );
  };

  block.innerHTML = '';
  if (isCategoryListing) {
    block.classList.add('product-teaser-listing');
    const toolbar = document.createElement('div');
    toolbar.className = 'product-teaser-toolbar';

    const count = document.createElement('p');
    count.className = 'product-teaser-count';
    count.textContent = `Showing ${Math.min(products.length, limit)} products`;

    const sort = createProductSortSelect('Sort products');
    sort.addEventListener('change', () => renderProducts(sort.value));
    toolbar.append(count, sort);

    renderProducts(sort.value);
    block.append(toolbar, grid);
  } else {
    grid.replaceChildren(
      ...products.slice(0, limit).map((product) => renderCard(product, resolvedCategory)),
    );
    block.append(grid);
  }
}
