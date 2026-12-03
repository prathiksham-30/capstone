export function getProductPresentation(product) {
  const discount = product.discountPercentage > 0
    ? Math.round(product.discountPercentage)
    : 0;
  const originalPrice = discount > 0
    ? (product.price / (1 - discount / 100)).toFixed(2)
    : null;
  const rating = Math.round(product.rating);
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);

  return { discount, originalPrice, stars };
}

export function getProductWithBestImage(products) {
  const product = products.find((entry) => entry.images?.length > 0) || products[0];
  return {
    product,
    image: product?.images?.[0] || product?.thumbnail || '',
  };
}

export function waitForPdpProduct() {
  return new Promise((resolve) => {
    const wait = () => {
      const product = Reflect.get(window, '__pdpProduct');
      if (product) resolve(product);
      else window.setTimeout(wait, 300);
    };
    wait();
  });
}
