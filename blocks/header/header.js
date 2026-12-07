import { getMetadata } from '../../scripts/aem.js';
import { getCount, getItems, getTotals } from '../../scripts/cart.js';
import { fetchProductsByIds } from '../../scripts/api.js';
import { formatPriceInINR } from '../../scripts/currency.js';
import { getPagesByPath } from '../../scripts/query-index.js';
import escapeHTML from '../../scripts/utils.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(min-width: 900px)');

// Map nav label → DummyJSON API categories (for brand fetching + image)
const megaMenuCategories = {
  Clothing: ['mens-shirts', 'womens-dresses', 'tops'],
  Accessories: ['mens-shoes', 'womens-shoes', 'womens-jewellery', 'mens-watches', 'womens-watches', 'sunglasses', 'womens-bags'],
  Gadgets: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'],
  Beauty: ['beauty', 'fragrances', 'skin-care'],
  'Home & Living': ['furniture', 'home-decoration', 'kitchen-accessories'],
  Groceries: ['groceries'],
};

async function fetchCategoryBrands(apiCategory) {
  try {
    const resp = await fetch(`https://dummyjson.com/products/category/${apiCategory}?limit=50`);
    if (!resp.ok) return { brands: [], image: null };
    const data = await resp.json();
    const brands = [...new Set(data.products.map((p) => p.brand).filter(Boolean))];
    return { brands, image: data.products[0]?.thumbnail || null };
  } catch {
    return { brands: [], image: null };
  }
}

function openOnKeydown(e) {
  const focused = document.activeElement;
  if (focused.classList.contains('nav-drop') && (e.code === 'Enter' || e.code === 'Space')) {
    const dropExpanded = focused.getAttribute('aria-expanded') === 'true';
    focused.closest('.nav-sections').querySelectorAll('.nav-drop')
      .forEach((d) => d.setAttribute('aria-expanded', 'false'));
    focused.setAttribute('aria-expanded', dropExpanded ? 'false' : 'true');
  }
}

function focusNavSection() {
  document.activeElement.addEventListener('keydown', openOnKeydown);
}

function toggleAllNavSections(sections, expanded = false) {
  sections.querySelectorAll('.nav-drop').forEach((s) => s.setAttribute('aria-expanded', expanded));
}

function toggleMenu(nav, navSections, forceExpanded = null) {
  const isExpanded = nav.getAttribute('aria-expanded') === 'true';
  const shouldExpand = forceExpanded === null ? !isExpanded : forceExpanded;
  const button = nav.querySelector('.nav-hamburger button');
  document.body.style.overflowY = (shouldExpand && !isDesktop.matches) ? 'hidden' : '';
  nav.setAttribute('aria-expanded', shouldExpand ? 'true' : 'false');
  toggleAllNavSections(navSections, false);
  button.setAttribute('aria-label', shouldExpand ? 'Close navigation' : 'Open navigation');
}

function closeOnEscape(e) {
  if (e.code === 'Escape') {
    const nav = document.getElementById('nav');
    const navSections = nav?.querySelector('.nav-sections');
    const expanded = navSections?.querySelector('[aria-expanded="true"]');
    if (expanded && isDesktop.matches) {
      expanded.setAttribute('aria-expanded', 'false');
      expanded.focus();
    } else if (nav && navSections && !isDesktop.matches) {
      toggleMenu(nav, navSections, false);
      nav.querySelector('button').focus();
    }
    document.querySelector('.mini-cart')?.classList.remove('open');
    document.querySelector('.nav-cart-icon')?.setAttribute('aria-expanded', 'false');
  }
}

function updateCartCount() {
  const countEl = document.querySelector('[data-cart-count]');
  if (countEl) {
    const count = getCount();
    countEl.textContent = count;
    countEl.dataset.cartCount = count;
  }
}

function getSafeImageUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function decorateMegaMenuList(list) {
  list.classList.add('mega-menu-nav-list');
  list.querySelectorAll('ul').forEach((sublist) => {
    sublist.classList.add('mega-menu-sublist');
  });
  list.querySelectorAll('li').forEach((item) => {
    item.classList.add('mega-menu-nav-item');
  });
  list.querySelectorAll('a').forEach((link) => {
    link.classList.add('mega-menu-nav-link');
  });
  list.querySelectorAll('p').forEach((label) => {
    label.classList.add('mega-menu-nav-label');
  });
}

function createCategoryLinks(pages) {
  const list = document.createElement('ul');
  const seenPaths = new Set();
  pages.forEach((page) => {
    if (typeof page.path !== 'string'
        || !page.path.startsWith('/category/')
        || typeof page.title !== 'string'
        || !page.title.trim()) return;
    const path = page.path.split(/[?#]/)[0].replace(/\/+$/, '');
    if (seenPaths.has(path)) return;
    seenPaths.add(path);

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = path;
    link.textContent = page.title.replace(/\s*\|\s*ShopEdge\s*$/i, '').trim();
    item.append(link);
    list.append(item);
  });
  return list;
}

function buildMiniCart(navWrapper) {
  const miniCart = document.createElement('aside');
  miniCart.className = 'mini-cart';
  miniCart.setAttribute('aria-label', 'Mini cart');
  miniCart.innerHTML = `
    <div class="mini-cart-inner">
      <div class="mini-cart-header">
        <h2>Your cart</h2>
        <button class="mini-cart-close" type="button" aria-label="Close cart">×</button>
      </div>
      <div class="mini-cart-items"></div>
      <div class="mini-cart-footer">
        <div class="mini-cart-subtotal">
          <span>Subtotal</span>
          <span class="mini-cart-subtotal-value">${formatPriceInINR(0)}</span>
        </div>
        <a href="/cart" class="mini-cart-btn-primary">View cart</a>
        <a href="/checkout" class="mini-cart-btn-secondary">Checkout <span aria-hidden="true">→</span></a>
      </div>
    </div>
  `;
  navWrapper.append(miniCart);

  const itemsEl = miniCart.querySelector('.mini-cart-items');
  const subtotalEl = miniCart.querySelector('.mini-cart-subtotal-value');
  const cartIcon = navWrapper.querySelector('.nav-cart-icon');
  let latestRender = 0;

  const closeMiniCart = () => {
    miniCart.classList.remove('open');
    cartIcon?.setAttribute('aria-expanded', 'false');
  };

  async function renderMiniCart() {
    latestRender += 1;
    const renderId = latestRender;
    const rawItems = getItems();
    const missingDetails = rawItems.filter((item) => (
      !item.name
      || !item.image
      || item.price === undefined
      || item.price === null
      || !Number.isFinite(Number(item.price))
    ));
    let items = rawItems;

    if (missingDetails.length) {
      const products = await fetchProductsByIds(
        missingDetails.map((item) => item.id).filter(Boolean),
      );
      if (renderId !== latestRender) return;
      items = rawItems.map((item) => {
        const product = products.find((entry) => String(entry.id) === String(item.id));
        return {
          ...item,
          name: item.name || product?.title || `Product ${item.id}`,
          image: item.image || product?.thumbnail || '',
          price: item.price ?? product?.price ?? 0,
        };
      });
    }

    if (renderId !== latestRender) return;
    const totals = getTotals(items);
    subtotalEl.textContent = formatPriceInINR(totals.subtotal);

    if (!items.length) {
      itemsEl.innerHTML = `
        <div class="mini-cart-empty">
          <span class="mini-cart-empty-icon" aria-hidden="true">🛒</span>
          <p class="mini-cart-empty-copy">Your cart is empty</p>
          <a class="mini-cart-empty-link" href="/category/all">Start shopping <span aria-hidden="true">→</span></a>
        </div>
      `;
      return;
    }

    itemsEl.innerHTML = [...items].reverse().slice(0, 3).map((item) => {
      const id = encodeURIComponent(item.id);
      const name = escapeHTML(item.name || `Product ${item.id}`);
      const price = Number(item.price) || 0;
      const quantity = Number(item.qty) || 0;
      const image = getSafeImageUrl(item.image);
      return `
        <article class="mini-cart-item">
          <a href="/product/?id=${id}" class="mini-cart-item-img" aria-label="View ${name}">
            ${image
    ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">`
    : '<span class="mini-cart-image-placeholder" aria-hidden="true">🛍</span>'}
          </a>
          <div class="mini-cart-item-info">
            <a href="/product/?id=${id}" class="mini-cart-item-name">${name}</a>
            <p class="mini-cart-item-price">${formatPriceInINR(price)} × ${quantity}</p>
          </div>
          <p class="mini-cart-item-total">${formatPriceInINR(price * quantity)}</p>
        </article>
      `;
    }).join('');

    if (items.length > 3) {
      const remaining = items.length - 3;
      itemsEl.insertAdjacentHTML(
        'beforeend',
        `<p class="mini-cart-more">+${remaining} more ${remaining === 1 ? 'item' : 'items'}</p>`,
      );
    }
  }

  cartIcon?.setAttribute('aria-haspopup', 'dialog');
  cartIcon?.setAttribute('aria-expanded', 'false');
  cartIcon?.setAttribute('aria-controls', 'mini-cart');
  miniCart.id = 'mini-cart';

  miniCart.querySelector('.mini-cart-close').addEventListener('click', closeMiniCart);
  miniCart.addEventListener('click', (event) => event.stopPropagation());
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (!miniCart.contains(event.target) && !event.target.closest('.nav-cart-icon')) {
      closeMiniCart();
    }
  });
  window.addEventListener('cart-updated', renderMiniCart);
  renderMiniCart();

  return miniCart;
}

async function buildMegaMenu(navSection, label) {
  const apiCategories = megaMenuCategories[label];
  const existingUl = navSection.querySelector(':scope > ul');
  if (!existingUl) return;

  const panel = document.createElement('div');
  panel.className = 'mega-menu-panel';

  const linksCol = document.createElement('div');
  linksCol.className = 'mega-menu-links';

  // ── Col 1: Nav links from DA (always use actual DA content) ──
  const navLinksDiv = document.createElement('div');
  navLinksDiv.className = 'mega-menu-nav-links';
  const navList = existingUl.cloneNode(true);
  decorateMegaMenuList(navList);
  navLinksDiv.append(navList);
  linksCol.append(navLinksDiv);

  // ── Col 2: Popular brands from API ──
  let image = null;
  if (apiCategories) {
    const categoryData = await fetchCategoryBrands(apiCategories[0]);
    image = categoryData.image;

    if (categoryData.brands.length) {
      const brandSection = document.createElement('div');
      brandSection.className = 'mega-menu-brands';
      brandSection.innerHTML = '<p class="mega-menu-brands-title">Popular Brands</p>';
      const brandList = document.createElement('ul');
      brandList.className = 'mega-menu-brand-list';
      categoryData.brands.slice(0, 8).forEach((brand) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'mega-menu-brand-link';
        link.href = `/category/${apiCategories[0]}?brand=${encodeURIComponent(brand)}`;
        link.textContent = brand;
        li.append(link);
        brandList.append(li);
      });
      brandSection.append(brandList);
      linksCol.append(brandSection);
    }
  }

  panel.append(linksCol);

  // ── Category image ──
  if (image) {
    panel.classList.add('has-image');
    const imgCol = document.createElement('div');
    imgCol.className = 'mega-menu-image';
    imgCol.innerHTML = `
      <img src="${image}" alt="${label}" loading="lazy">
      <p class="mega-menu-label">${label}</p>
    `;
    panel.append(imgCol);
  }

  existingUl.replaceWith(panel);
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  const classes = ['brand', 'sections', 'tools'];
  classes.forEach((c, i) => {
    const section = nav.children[i];
    if (section) section.classList.add(`nav-${c}`);
  });

  const navBrand = nav.querySelector('.nav-brand');
  const brandContent = navBrand?.querySelector(':scope > .default-content-wrapper');
  const brandLink = brandContent?.querySelector(':scope > p > a');
  if (brandLink) {
    brandLink.className = 'nav-brand-link';
    brandContent.className = 'nav-brand-content';
  }

  const navSections = nav.querySelector('.nav-sections');
  if (navSections) {
    const buildPromises = [];
    const navSectionsContent = navSections.querySelector(':scope > .default-content-wrapper');
    const topLevelList = navSectionsContent?.querySelector(':scope > ul');
    if (navSectionsContent) navSectionsContent.className = 'nav-sections-content';
    topLevelList?.classList.add('nav-top-level');
    const topLevelItems = [...(topLevelList?.children || [])];
    topLevelItems.forEach((item) => {
      item.classList.add('nav-top-item');
      item.querySelector(':scope > p > a, :scope > a')?.classList.add('nav-top-label');
    });
    const allCategories = topLevelItems.find((item) => {
      const label = item.querySelector(':scope > p > a, :scope > a');
      return label?.textContent.trim() === 'All Categories';
    });

    if (allCategories) {
      try {
        const categoryPages = await getPagesByPath('/category/');
        const categoryList = createCategoryLinks(categoryPages);
        const existingList = allCategories.querySelector(':scope > ul');
        if (categoryList.childElementCount) {
          if (existingList) existingList.replaceWith(categoryList);
          else allCategories.append(categoryList);
        }
      } catch (error) {
        // Keep authored category links available if the query index cannot be loaded.
        // eslint-disable-next-line no-console
        console.warn('Unable to load category links from the query index', error);
      }
    }

    if (allCategories && !allCategories.querySelector(':scope > ul')) {
      const categoryList = document.createElement('ul');
      topLevelItems
        .filter((item) => item !== allCategories)
        .forEach((item) => {
          item.querySelectorAll(':scope > ul > li > a').forEach((link) => {
            const listItem = document.createElement('li');
            listItem.append(link.cloneNode(true));
            categoryList.append(listItem);
          });
        });
      allCategories.append(categoryList);
    }

    topLevelItems.forEach((navSection) => {
      if (navSection.querySelector('ul')) {
        navSection.classList.add('nav-drop');
        navSection.setAttribute('aria-expanded', 'false');

        const labelEl = navSection.querySelector(':scope > p')
          || navSection.querySelector(':scope > a');
        labelEl?.classList.add('nav-top-label');
        const label = labelEl
          ? labelEl.textContent.replace(/[›»>\u203a]/g, '').trim()
          : '';
        if (label === 'All Categories') navSection.classList.add('nav-drop-all-categories');
        if (label === 'Groceries') navSection.classList.add('nav-drop-groceries');

        buildPromises.push(buildMegaMenu(navSection, label));
      }

      navSection.addEventListener('focus', focusNavSection);
    });

    topLevelItems.slice(-2)
      .filter((item) => item.classList.contains('nav-drop'))
      .forEach((item) => item.classList.add('nav-drop-align-right'));

    await Promise.all(buildPromises);

    // Hover logic with leaveTimer
    let leaveTimer = null;

    navSections.querySelectorAll('.nav-drop').forEach((navSection) => {
      navSection.addEventListener('mouseenter', () => {
        clearTimeout(leaveTimer);
        if (isDesktop.matches) {
          toggleAllNavSections(navSections, false);
          navSection.setAttribute('aria-expanded', 'true');
        }
      });

      navSection.addEventListener('mouseleave', () => {
        if (isDesktop.matches) {
          leaveTimer = setTimeout(() => {
            navSection.setAttribute('aria-expanded', 'false');
          }, 200);
        }
      });

      const panel = navSection.querySelector('.mega-menu-panel');
      if (panel) {
        panel.addEventListener('mouseenter', () => clearTimeout(leaveTimer));
        panel.addEventListener('mouseleave', () => {
          if (isDesktop.matches) {
            leaveTimer = setTimeout(() => {
              navSection.setAttribute('aria-expanded', 'false');
            }, 200);
          }
        });
      }

      navSection.addEventListener('click', (e) => {
        if (!isDesktop.matches) {
          e.stopPropagation();
          const labelLink = navSection.querySelector(':scope > p > a, :scope > a');
          if (labelLink && e.target.closest('a') === labelLink) e.preventDefault();
          const isExpanded = navSection.getAttribute('aria-expanded') === 'true';
          toggleAllNavSections(navSections, false);
          navSection.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
        }
      });
    });

    document.addEventListener('click', () => toggleAllNavSections(navSections, false));
  }

  const navHamburger = document.createElement('div');
  navHamburger.classList.add('nav-hamburger');
  navHamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
    <span class="nav-hamburger-icon"></span>
  </button>`;
  navHamburger.addEventListener('click', () => toggleMenu(nav, navSections));
  nav.insertBefore(navHamburger, navBrand);

  const navBackdrop = document.createElement('button');
  navBackdrop.type = 'button';
  navBackdrop.className = 'nav-backdrop';
  navBackdrop.setAttribute('aria-label', 'Close navigation');
  navBackdrop.addEventListener('click', () => toggleMenu(nav, navSections, false));
  nav.insertBefore(navBackdrop, navSections);

  nav.setAttribute('aria-expanded', 'false');

  isDesktop.addEventListener('change', () => toggleMenu(nav, navSections, false));
  document.addEventListener('keydown', closeOnEscape);

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  nav.querySelectorAll('.nav-tools ul').forEach((list) => {
    list.classList.add('nav-tools-list');
    list.querySelectorAll(':scope > li').forEach((item) => {
      item.classList.add('nav-tool-item');
    });
  });

  // SVG icons — match by href
  const iconMap = [
    {
      href: '/search',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
      className: 'nav-search-icon',
    },
    {
      href: '/account',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      className: 'nav-account-icon',
    },
    {
      href: '/cart',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
      className: 'nav-cart-icon',
      badge: true,
    },
  ];

  iconMap.forEach(({
    href,
    svg,
    className,
    badge,
  }) => {
    const link = navWrapper.querySelector(`a[href="${href}"]`);
    if (link) {
      link.className = className;
      if (badge) {
        link.innerHTML = svg;
        const badgeEl = document.createElement('span');
        badgeEl.className = 'cart-count';
        badgeEl.setAttribute('data-cart-count', '0');
        badgeEl.textContent = '0';
        link.append(badgeEl);
      } else {
        link.innerHTML = svg;
      }
    }
  });

  const miniCart = buildMiniCart(navWrapper);
  const cartIcon = navWrapper.querySelector('.nav-cart-icon');
  cartIcon?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const isOpen = miniCart.classList.toggle('open');
    cartIcon.setAttribute('aria-expanded', String(isOpen));
    toggleAllNavSections(navSections, false);
  });

  block.append(navWrapper);
  updateCartCount();
  window.addEventListener('cart-updated', updateCartCount);
}
