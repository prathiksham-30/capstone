import { searchProducts } from '../../scripts/api.js';
import { searchPages } from '../../scripts/query-index.js';
import {
  createProductSortSelect,
  loadProductTeaserStyles,
  renderProductCard,
  sortProducts,
} from '../../scripts/teaser-utils.js';

function renderSearchHeader(query, count, hasProducts) {
  const header = document.createElement('div');
  header.className = 'search-results-header';

  const countLabel = document.createElement('p');
  countLabel.className = 'search-results-count';
  const resultCount = document.createElement('strong');
  resultCount.textContent = `${count} ${count === 1 ? 'result' : 'results'}`;
  const queryLabel = document.createElement('span');
  queryLabel.className = 'search-results-query';
  queryLabel.textContent = `for “${query}”`;
  countLabel.append(resultCount, queryLabel);

  let sort;
  if (hasProducts) {
    sort = createProductSortSelect('Sort product results', 'search-sort');
    sort.id = 'search-sort';
    header.append(countLabel, sort);
  } else {
    header.append(countLabel);
  }
  return { header, sort };
}

function renderPageResults(pages) {
  const section = document.createElement('section');
  section.className = 'search-pages';
  const heading = document.createElement('h2');
  heading.className = 'search-pages-heading';
  heading.textContent = 'Pages';
  const list = document.createElement('ul');
  list.className = 'search-pages-list';

  pages.forEach((page) => {
    if (typeof page.path !== 'string'
        || !page.path.startsWith('/')
        || typeof page.title !== 'string'
        || !page.title.trim()) return;
    const url = new URL(page.path, window.location.origin);
    if (url.origin !== window.location.origin) return;

    const item = document.createElement('li');
    item.className = 'search-page-item';
    const link = document.createElement('a');
    link.className = 'search-page-link';
    link.href = url.pathname + url.search + url.hash;
    link.textContent = page.title.replace(/\s*\|\s*ShopEdge\s*$/i, '').trim();
    item.append(link);

    if (typeof page.description === 'string' && page.description.trim()) {
      const description = document.createElement('p');
      description.className = 'search-page-description';
      description.textContent = page.description.trim();
      item.append(description);
    }

    list.append(item);
  });

  if (!list.childElementCount) return null;
  section.append(heading, list);
  return section;
}

function renderPlaceholder(resultsArea) {
  resultsArea.innerHTML = `
    <div class="search-placeholder">
      <span class="search-placeholder-icon" aria-hidden="true">⌕</span>
      <h2>Start with a search</h2>
      <p>Search products, brands, or categories to find your next favorite.</p>
    </div>
  `;
}

export default async function decorate(block) {
  await loadProductTeaserStyles();
  const initialQuery = new URLSearchParams(window.location.search).get('q')?.trim() || '';

  block.innerHTML = `
    <div class="search-inner">
      <section class="search-hero" aria-labelledby="search-title">
        <p class="search-eyebrow">SHOPEDGE SEARCH</p>
        <h1 id="search-title">Find something you’ll love.</h1>
        <p class="search-intro">Search products, brands, and categories from across the store.</p>
        <form class="search-form" id="search-form" role="search">
          <div class="search-input-wrap">
            <svg class="search-icon-svg" xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <label class="search-visually-hidden" for="search-input">Search products</label>
            <input
              type="search"
              id="search-input"
              class="search-input"
              placeholder="Try “wireless headphones”"
              autocomplete="off"
              required
            >
            <button type="button" class="search-clear" id="search-clear" aria-label="Clear search" hidden>×</button>
            <button type="submit" class="search-submit">Search</button>
          </div>
        </form>
        <div class="search-suggestions" aria-label="Popular searches">
          <span>Popular searches</span>
          <a href="/search?q=shoes" data-query="shoes">Shoes</a>
          <a href="/search?q=dress" data-query="dress">Dresses</a>
          <a href="/search?q=watch" data-query="watch">Watches</a>
          <a href="/search?q=laptop" data-query="laptop">Laptops</a>
          <a href="/search?q=phone" data-query="phone">Phones</a>
          <a href="/search?q=perfume" data-query="perfume">Fragrance</a>
        </div>
      </section>
      <section class="search-results-panel" aria-label="Search results">
        <div class="search-results-area" id="search-results-area" aria-live="polite" aria-busy="false"></div>
      </section>
    </div>
  `;

  const resultsArea = block.querySelector('#search-results-area');
  const input = block.querySelector('#search-input');
  const clearButton = block.querySelector('#search-clear');
  let latestRequest = 0;

  function updateURL(query, addHistory) {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (url.href === window.location.href) return;
    if (addHistory) window.history.pushState({}, '', url);
    else window.history.replaceState({}, '', url);
  }

  function showNoResults(query) {
    const panel = document.createElement('div');
    panel.className = 'search-no-results';
    panel.innerHTML = `
      <span class="search-no-results-icon" aria-hidden="true">⌕</span>
      <h2></h2>
      <p>Try another phrase, or browse all products to explore the store.</p>
      <a href="/category/all" class="search-browse-link">Browse all products <span aria-hidden="true">→</span></a>
    `;
    panel.querySelector('h2').textContent = `No results for “${query}”`;
    resultsArea.replaceChildren(panel);
  }

  async function performSearch(rawQuery, addHistory = true) {
    const query = rawQuery.trim();
    input.value = query;
    clearButton.hidden = !query;
    updateURL(query, addHistory);

    if (!query) {
      latestRequest += 1;
      document.title = 'Search | ShopEdge';
      resultsArea.setAttribute('aria-busy', 'false');
      renderPlaceholder(resultsArea);
      return;
    }

    latestRequest += 1;
    const requestId = latestRequest;
    document.title = `“${query}” — Search | ShopEdge`;
    resultsArea.setAttribute('aria-busy', 'true');
    resultsArea.innerHTML = `
      <div class="search-loading" role="status">
        <span class="search-spinner" aria-hidden="true"></span>
        <p>Searching for <strong></strong></p>
      </div>
    `;
    resultsArea.querySelector('strong').textContent = query;

    try {
      const [productsResult, pagesResult] = await Promise.allSettled([
        searchProducts(query, 20),
        searchPages(query),
      ]);
      if (requestId !== latestRequest) return;

      const productSearchFailed = productsResult.status === 'rejected';
      const pageSearchFailed = pagesResult.status === 'rejected';
      if (productSearchFailed && pageSearchFailed) {
        throw productsResult.reason;
      }

      const products = productsResult.status === 'fulfilled' ? productsResult.value : [];
      const pages = pagesResult.status === 'fulfilled' ? pagesResult.value : [];
      const pageResults = renderPageResults(pages);
      if (!products.length && !pageResults) {
        if (productSearchFailed || pageSearchFailed) {
          throw productSearchFailed ? productsResult.reason : pagesResult.reason;
        }
        showNoResults(query);
        return;
      }

      const { header, sort } = renderSearchHeader(
        query,
        products.length + (pageResults ? pageResults.querySelectorAll('.search-page-item').length : 0),
        products.length > 0,
      );
      const content = [header];

      if (products.length) {
        const grid = document.createElement('div');
        grid.className = 'product-teaser-grid';
        grid.id = 'search-grid';

        const renderGrid = (list) => {
          grid.replaceChildren(...list.map((product) => renderProductCard(product)));
        };

        renderGrid(products);
        content.push(grid);
        sort.addEventListener('change', () => renderGrid(sortProducts(products, sort.value)));
      }
      if (pageResults) content.push(pageResults);
      if (productSearchFailed || pageSearchFailed) {
        const notice = document.createElement('p');
        notice.className = 'search-partial-error';
        notice.setAttribute('role', 'status');
        notice.textContent = 'Some results could not be loaded. Try again to see all matches.';
        content.push(notice);
      }
      resultsArea.replaceChildren(...content);
    } catch {
      if (requestId !== latestRequest) return;
      resultsArea.innerHTML = `
        <div class="search-error" role="alert">
          <span class="search-error-icon" aria-hidden="true">!</span>
          <h2>We couldn’t load your results</h2>
          <p>Check your connection and try the search again.</p>
          <button type="button" class="search-retry">Try again</button>
        </div>
      `;
      resultsArea.querySelector('.search-retry').addEventListener('click', () => {
        performSearch(query, false);
      });
    } finally {
      if (requestId === latestRequest) resultsArea.setAttribute('aria-busy', 'false');
    }
  }

  input.value = initialQuery;
  clearButton.hidden = !initialQuery;
  block.querySelector('#search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (input.value.trim()) performSearch(input.value);
  });

  input.addEventListener('input', () => {
    clearButton.hidden = !input.value;
  });

  clearButton.addEventListener('click', () => {
    performSearch('');
    input.focus();
  });

  block.querySelectorAll('.search-suggestions a').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      performSearch(link.dataset.query);
    });
  });

  window.addEventListener('popstate', () => {
    const query = new URLSearchParams(window.location.search).get('q')?.trim() || '';
    performSearch(query, false);
  });

  if (initialQuery) performSearch(initialQuery, false);
  else renderPlaceholder(resultsArea);
}
