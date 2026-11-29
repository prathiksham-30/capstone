export default async function decorate(block) {
  const checkProduct = () => {
    if (window.__pdpProduct) {
      const p = window.__pdpProduct;

      const specs = [
        { key: 'SKU', value: p.sku || `SE-${p.id}` },
        { key: 'Brand', value: p.brand || '—' },
        { key: 'Category', value: p.category?.replace(/-/g, ' ') || '—' },
        { key: 'Rating', value: `${p.rating?.toFixed(1)} / 5` },
        { key: 'Stock', value: `${p.stock} units` },
        { key: 'Weight', value: p.weight ? `${p.weight} kg` : '—' },
        { key: 'Dimensions', value: p.dimensions
          ? `${p.dimensions.width} × ${p.dimensions.height} × ${p.dimensions.depth} cm`
          : '—' },
        { key: 'Warranty', value: p.warrantyInformation || '—' },
        { key: 'Shipping', value: p.shippingInformation || '—' },
        { key: 'Return Policy', value: p.returnPolicy || '—' },
        { key: 'Availability', value: p.availabilityStatus || '—' },
        { key: 'Min Order', value: p.minimumOrderQuantity ? `${p.minimumOrderQuantity} units` : '1 unit' },
      ].filter((s) => s.value && s.value !== '—');

      block.innerHTML = `
        <div class="product-specs-inner">
          <h3>Product Specifications</h3>
          <table class="product-specs-table">
            <tbody>
              ${specs.map((s) => `
                <tr>
                  <th>${s.key}</th>
                  <td>${s.value}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      setTimeout(checkProduct, 300);
    }
  };
  checkProduct();
}