import { fetchProductsByApiCategory } from '../../scripts/api.js';

function getConfig(block) {
  const rows = [...block.querySelectorAll(':scope > div')];
  const firstRowCells = [...(rows[0]?.querySelectorAll(':scope > div') || [])];
  const headings = firstRowCells
    .map((cell) => cell.textContent.trim().toLowerCase());
  const hasHeaderRow = (
    rows.length > 1
    && headings.includes('category slug')
    && headings.includes('headline')
    && headings.includes('body text')
    && headings.includes('cta label')
    && headings.includes('cta url')
  );
  const row = rows[hasHeaderRow ? 1 : 0];
  const cells = [...(row?.querySelectorAll(':scope > div') || [])];
  if (cells.length < 5) return null;

  const [category, headline, body, ctaLabel, ctaUrl] = cells.map((cell) => cell.textContent.trim());
  if (!category || !headline) return null;

  return {
    category,
    headline,
    body,
    ctaLabel,
    ctaUrl,
  };
}

function renderConfig(block, config) {
  const content = document.createElement('div');
  content.className = 'category-hero-content';

  const headline = document.createElement('h1');
  headline.textContent = config.headline;
  content.append(headline);

  if (config.body) {
    const body = document.createElement('p');
    body.textContent = config.body;
    content.append(body);
  }

  if (config.ctaLabel && config.ctaUrl) {
    const cta = document.createElement('a');
    cta.className = 'category-hero-cta';
    cta.href = config.ctaUrl;
    cta.textContent = config.ctaLabel;
    content.append(cta);
  }

  block.replaceChildren(content);
}

export default async function decorate(block) {
  const config = getConfig(block);
  const isDark = block.classList.contains('dark');

  if (config) {
    renderConfig(block, config);

    if (isDark) {
      const products = await fetchProductsByApiCategory(config.category, 1);
      const product = products.find((item) => item.images?.length) || products[0];
      const imageUrl = product?.images?.[0] || product?.thumbnail;
      if (imageUrl) {
        const background = document.createElement('div');
        background.className = 'category-hero-background';
        background.setAttribute('aria-hidden', 'true');
        const image = document.createElement('img');
        image.src = imageUrl;
        image.alt = '';
        background.append(image);
        block.prepend(background);
      }
    }
  }

  // Check for tag filter in URL
  const urlParams = new URLSearchParams(window.location.search);
  const tagFilter = urlParams.get('tag');
  const brandFilter = urlParams.get('brand');

  const h1 = block.querySelector('h1');
  const desc = block.querySelector('p');

  // Update title for tag filter (groceries types)
  if (tagFilter && h1) {
    const tagLabel = tagFilter.charAt(0).toUpperCase() + tagFilter.slice(1);
    h1.textContent = `${tagLabel} — Groceries`;
    if (desc) desc.textContent = `Browsing ${tagLabel} products from our Groceries collection.`;
  }

  // Update title for brand filter
  if (brandFilter && h1) {
    const original = h1.textContent;
    h1.textContent = `${brandFilter} — ${original}`;
    if (desc) desc.textContent = `Browsing all products from ${brandFilter}.`;
  }
}
