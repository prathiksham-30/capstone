export default async function decorate(block) {
  // Gallery is handled inside product-detail block
  // This block waits for product data then renders additional gallery if needed
  const checkProduct = () => {
    if (window.__pdpProduct) {
      const product = window.__pdpProduct;
      if (!product.images?.length) { block.remove(); return; }

      block.innerHTML = `
        <div class="product-gallery-inner">
          <h3>Product Gallery</h3>
          <div class="product-gallery-grid">
            ${product.images.slice(0, 6).map((img) => `
              <div class="product-gallery-item">
                <img src="${img}" alt="${product.title}" loading="lazy">
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      setTimeout(checkProduct, 300);
    }
  };
  checkProduct();
}