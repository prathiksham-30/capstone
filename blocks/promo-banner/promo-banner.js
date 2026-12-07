import { fetchProductsByApiCategory } from '../../scripts/api.js';
import { getProductWithBestImage } from '../../scripts/product-utils.js';

export default async function decorate(block) {
  const rows = [...block.querySelectorAll(':scope > div')];
  const cells = [...(rows[0]?.querySelectorAll(':scope > div') || [])];
  const content = cells.find((cell) => cell.querySelector('h2, h3'));
  const categoryCell = cells.find((cell) => /^category\s*:/i.test(cell.textContent.trim()));
  let category = categoryCell?.textContent.trim().replace(/^category\s*:\s*/i, '') || '';
  if (!category && cells[0]?.textContent.trim().toLowerCase() === 'category') {
    category = cells[1]?.textContent.trim() || '';
  }
  if (!category) category = 'womens-dresses';
  const link = content?.querySelector('a');
  const title = content?.querySelector('h2, h3')?.textContent.trim()
    || cells[2]?.textContent.trim()
    || 'End of Season Sale';
  const description = [...(content?.querySelectorAll('p') || [])]
    .find((paragraph) => !paragraph.querySelector('a'))?.textContent.trim()
    || cells[3]?.textContent.trim()
    || 'Up to 50% off on selected items.';
  const ctaText = link?.textContent.trim() || cells[4]?.textContent.trim() || 'Shop Now';
  const ctaLink = link?.getAttribute('href') || cells[5]?.textContent.trim() || '/category/all';

  block.innerHTML = '<div class="promo-banner-loading"></div>';

  // Fetch product image from API
  const products = await fetchProductsByApiCategory(category, 5);
  const { image } = getProductWithBestImage(products);

  block.innerHTML = '';

  block.innerHTML = `
    <div class="promo-banner-inner">
      <div class="promo-banner-content">
        <span class="promo-banner-tag">Limited Time Offer</span>
        <h2 class="promo-banner-title">${title}</h2>
        <p class="promo-banner-desc">${description}</p>
        <a href="${ctaLink}" class="promo-banner-cta">${ctaText} →</a>
      </div>
      <div class="promo-banner-image">
        ${image ? `<img src="${image}" alt="${title}" loading="lazy" decoding="async">` : ''}
        <div class="promo-banner-image-overlay"></div>
      </div>
    </div>
  `;
}
