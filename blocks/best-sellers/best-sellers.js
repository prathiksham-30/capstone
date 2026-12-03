import { fetchAllProducts } from '../../scripts/api.js';
import {
  loadProductTeaserStyles, renderProductGrid, showLoading, showEmpty,
} from '../../scripts/teaser-utils.js';

export default async function decorate(block) {
  const config = {};
  [...block.querySelectorAll(':scope > div')].forEach((row) => {
    const key = row.children[0]?.textContent.trim().toLowerCase();
    const value = row.children[1]?.textContent.trim();
    if (key && value) config[key] = value;
  });

  const parsedLimit = Number.parseInt(config.limit, 10);
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 6;
  const intro = block.closest('.best-sellers-container')
    ?.querySelector(':scope > .default-content-wrapper');
  if (intro) {
    intro.classList.toggle('centered', block.classList.contains('centered'));
    intro.classList.add('best-sellers-intro');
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

  if (intro) {
    if (!intro.querySelector('.best-sellers-kicker')) {
      const heading = intro.querySelector('h2');
      const kicker = document.createElement('p');
      kicker.className = 'best-sellers-kicker';
      kicker.textContent = 'CUSTOMER FAVORITES';
      const description = document.createElement('p');
      description.className = 'best-sellers-description';
      description.textContent = 'Top-rated finds our shoppers keep coming back for.';
      const link = document.createElement('a');
      link.className = 'best-sellers-cta';
      link.href = '/category/all';
      link.textContent = 'Explore best sellers';

      if (heading) {
        heading.textContent = 'Our best sellers';
        intro.insertBefore(kicker, heading);
      } else {
        intro.prepend(kicker);
      }
      intro.append(description, link);
    }
  }

  block.innerHTML = '';
  block.append(renderProductGrid(products, 'best-sellers-grid'));
}
