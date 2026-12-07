import { fetchProductsByApiCategory } from '../../scripts/api.js';
import { getProductWithBestImage } from '../../scripts/product-utils.js';
import { getPagesByPath } from '../../scripts/query-index.js';

export default async function decorate(block) {
  const rows = [...block.querySelectorAll(':scope > div')];
  const scrollEnabled = block.classList.contains('scroll');

  let categories = rows.map((row) => {
    const cols = [...row.querySelectorAll(':scope > div')];
    return {
      key: cols[0]?.textContent.trim().toLowerCase(),
      slug: cols[1]?.textContent.trim(),
      name: cols[2]?.textContent.trim(),
      description: cols[3]?.textContent.trim(),
    };
  }).filter((category) => category.key === 'category' && category.slug && category.name);

  if (!categories.length) {
    try {
      const pages = await getPagesByPath('/category/');
      categories = pages.map((page) => {
        const path = typeof page.path === 'string'
          ? page.path.split(/[?#]/)[0].replace(/\/+$/, '')
          : '';
        const slug = path.split('/').pop();
        return {
          slug,
          name: typeof page.title === 'string'
            ? page.title.replace(/\s*\|\s*ShopEdge\s*$/i, '').trim()
            : '',
          description: typeof page.description === 'string' ? page.description.trim() : '',
        };
      }).filter((category) => category.slug && category.name);
    } catch (error) {
      // Category cards are optional when there is no authored config.
      // eslint-disable-next-line no-console
      console.warn('Unable to load promo-grid categories from the query index', error);
      return;
    }
  }

  if (!categories.length) return;

  block.innerHTML = '<div class="promo-grid-loading">Loading...</div>';

  // Use the full product image instead of the smaller thumbnail.
  const enriched = await Promise.all(
    categories.map(async (category) => {
      const products = await fetchProductsByApiCategory(category.slug, 1);
      return {
        ...category,
        image: getProductWithBestImage(products).image,
      };
    }),
  );

  block.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'promo-grid-wrapper';

  const track = document.createElement('div');
  track.className = 'promo-grid-track';

  enriched.forEach((category) => {
    const card = document.createElement('div');
    card.className = 'promo-grid-card';

    const link = document.createElement('a');
    link.href = `/category/${encodeURIComponent(category.slug)}`;
    link.className = 'promo-grid-link';
    const imageContainer = document.createElement('div');
    imageContainer.className = 'promo-grid-image';
    if (category.image) {
      const image = document.createElement('img');
      image.src = category.image;
      image.alt = category.name;
      image.loading = 'lazy';
      image.decoding = 'async';
      imageContainer.append(image);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'promo-grid-placeholder';
      imageContainer.append(placeholder);
    }

    const icon = document.createElement('span');
    icon.className = 'promo-grid-card-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M7 7h10v10"/></svg>';
    imageContainer.append(icon);

    const title = document.createElement('h3');
    title.className = 'promo-grid-title';
    title.textContent = category.name;
    link.append(imageContainer, title);
    if (category.description) {
      const description = document.createElement('p');
      description.className = 'promo-grid-description';
      description.textContent = category.description;
      link.append(description);
    }
    card.append(link);
    track.append(card);
  });

  wrapper.append(track);

  block.append(wrapper);

  if (scrollEnabled) {
    const prevBtn = document.createElement('button');
    prevBtn.className = 'promo-grid-arrow promo-grid-arrow-prev';
    prevBtn.setAttribute('aria-label', 'Scroll left');
    prevBtn.disabled = true;
    prevBtn.setAttribute('aria-disabled', 'true');
    prevBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>';

    const nextBtn = document.createElement('button');
    nextBtn.className = 'promo-grid-arrow promo-grid-arrow-next';
    nextBtn.setAttribute('aria-label', 'Scroll right');
    nextBtn.setAttribute('aria-disabled', 'false');
    nextBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>';
    wrapper.append(prevBtn, nextBtn);

    const scrollBy = () => (track.querySelector('.promo-grid-card')?.offsetWidth || 280) + 20;
    prevBtn.addEventListener('click', () => track.scrollBy({ left: -scrollBy(), behavior: 'smooth' }));
    nextBtn.addEventListener('click', () => track.scrollBy({ left: scrollBy(), behavior: 'smooth' }));

    const updateArrows = () => {
      if (!track.clientWidth) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      const atStart = track.scrollLeft <= 4;
      const atEnd = maxScroll <= 4 || track.scrollLeft >= maxScroll - 4;
      prevBtn.disabled = atStart;
      nextBtn.disabled = atEnd;
      prevBtn.setAttribute('aria-disabled', String(atStart));
      nextBtn.setAttribute('aria-disabled', String(atEnd));
    };

    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    const resizeObserver = new ResizeObserver(updateArrows);
    resizeObserver.observe(track);
    const visibilityObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        updateArrows();
        observer.disconnect();
      }
    });
    visibilityObserver.observe(block);
    updateArrows();
    requestAnimationFrame(updateArrows);
  }
}
