import { readBlockConfig } from '../../scripts/aem.js';
import { fetchAllProducts } from '../../scripts/api.js';
import {
  decorateProductShowcaseIntro,
  loadProductTeaserStyles,
  renderProductGrid,
  showLoading,
  showEmpty,
} from '../../scripts/teaser-utils.js';

export default async function decorate(block) {
  const config = readBlockConfig(block);
  const parsedLimit = Number.parseInt(config.limit, 10);
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 6;
  const section = block.closest('.new-arrivals-container');
  const intro = section?.querySelector(':scope > .section-content-wrapper');
  section?.classList.add('product-showcase-container');
  section?.classList.toggle('centered', block.classList.contains('centered'));
  block.parentElement?.classList.add('product-showcase-wrapper');
  if (intro) {
    intro.classList.toggle('centered', block.classList.contains('centered'));
    intro.classList.add('product-showcase-intro');
  }

  showLoading(block);
  await loadProductTeaserStyles();

  // New arrivals = latest products (highest ID = most recently added)
  const data = await fetchAllProducts(0);
  const products = (data.products || [])
    .sort((a, b) => b.id - a.id) // highest ID = newest
    .slice(0, limit);

  if (!products.length) {
    showEmpty(block, 'No new arrivals found.');
    return;
  }

  decorateProductShowcaseIntro(intro, {
    kicker: 'JUST IN',
    description: 'Discover the latest additions to ShopEdge.',
    ctaLabel: 'Explore new arrivals',
    ctaHref: '/category/all',
  });

  block.innerHTML = '';
  block.append(renderProductGrid(products, 'product-showcase-grid new-arrivals-grid'));
}
