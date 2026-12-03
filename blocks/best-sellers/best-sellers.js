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
  const section = block.closest('.best-sellers-container');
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

  // Best sellers are the highest-rated products across the full catalog.
  const data = await fetchAllProducts(0);
  const products = (data.products || [])
    .filter((p) => p.rating >= 4.5)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, limit);

  if (!products.length) {
    showEmpty(block, 'No best sellers found.');
    return;
  }

  decorateProductShowcaseIntro(intro, {
    kicker: 'CUSTOMER FAVORITES',
    heading: 'Our best sellers',
    description: 'Top-rated finds our shoppers keep coming back for.',
    ctaLabel: 'Explore best sellers',
    ctaHref: '/category/all',
  });

  block.innerHTML = '';
  block.append(renderProductGrid(products, 'product-showcase-grid best-sellers-grid'));
}
