import { waitForPdpProduct } from '../../scripts/product-utils.js';

export default async function decorate(block) {
  const product = await waitForPdpProduct();
  if (!product.images?.length) {
    block.remove();
    return;
  }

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
}
