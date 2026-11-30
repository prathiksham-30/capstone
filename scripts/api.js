import { addItem } from './cart.js';

const BASE_URL = 'https://dummyjson.com';

// ShopEdge → DummyJSON category mapping
export const CATEGORY_MAP = {
  all: null, // null = fetch from /products directly (all categories)
  clothing: ['mens-shirts', 'womens-dresses', 'tops'],
  accessories: ['mens-shoes', 'womens-shoes', 'womens-jewellery', 'sunglasses', 'mens-watches', 'womens-watches', 'womens-bags'],
  gadgets: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'],
  beauty: ['beauty', 'fragrances', 'skin-care'],
  'home-living': ['furniture', 'home-decoration', 'kitchen-accessories'],
  groceries: ['groceries'],
};

export async function fetchAllProducts(limit = 20, skip = 0) {
  try {
    const resp = await fetch(`${BASE_URL}/products?limit=${limit}&skip=${skip}`);
    if (!resp.ok) return { products: [], total: 0 };
    return resp.json();
  } catch {
    return { products: [], total: 0 };
  }
}

export async function fetchProductsByCategory(categorySlug, limit = 12) {
  try {
    const categories = CATEGORY_MAP[categorySlug];
    if (!categories) {
      const data = await fetchAllProducts(limit);
      return data.products;
    }
    const results = await Promise.all(
      categories.map((cat) => (
        fetch(`${BASE_URL}/products/category/${cat}`)
          .then((r) => r.json())
          .then((d) => d.products || [])
          .catch(() => [])
      )),
    );
    return results.flat().slice(0, limit);
  } catch {
    return [];
  }
}

export async function fetchProductsByApiCategory(apiCategory, limit = 12) {
  try {
    const resp = await fetch(`${BASE_URL}/products/category/${apiCategory}?limit=${limit}`);
    if (!resp.ok) return [];
    const data = await resp.json();
    return data.products;
  } catch {
    return [];
  }
}

export async function fetchProductById(id) {
  try {
    const resp = await fetch(`${BASE_URL}/products/${id}`);
    if (!resp.ok) return null;
    return resp.json();
  } catch {
    return null;
  }
}

export async function fetchProductsByIds(ids) {
  try {
    const results = await Promise.all(ids.map((id) => fetchProductById(id)));
    return results.filter(Boolean);
  } catch {
    return [];
  }
}

export async function searchProducts(query, limit = 20) {
  const resp = await fetch(`${BASE_URL}/products/search?q=${encodeURIComponent(query)}&limit=${limit}`);
  if (!resp.ok) throw new Error(`Product search failed (${resp.status})`);
  const data = await resp.json();
  return Array.isArray(data.products) ? data.products : [];
}

export function addToCart(product, qty = 1) {
  addItem(product, qty);
}
