/* eslint import/no-extraneous-dependencies: ["error", { devDependencies: true }] */
const path = require('node:path');
const XLSX = require('xlsx');

const rows = [
  {
    path: '/', title: 'Home | ShopEdge', description: 'ShopEdge — Shop Gadgets, Clothing, Shoes, Watches, Accessories and more.', image: '', lastModified: '',
  },
  {
    path: '/category/all', title: 'All Products | ShopEdge', description: 'Browse all ShopEdge products.', image: '', lastModified: '',
  },
  {
    path: '/category/clothing', title: 'Clothing | ShopEdge', description: "Shop Men's Shirts, Women's Dresses and Tops at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/accessories', title: 'Accessories | ShopEdge', description: 'Shop Shoes, Jewellery, Watches and more at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/gadgets', title: 'Gadgets | ShopEdge', description: 'Shop Smartphones, Laptops, Tablets and more at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/beauty', title: 'Beauty | ShopEdge', description: 'Shop Makeup, Skincare and Fragrances at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/home-living', title: 'Home & Living | ShopEdge', description: 'Shop Furniture, Home Decoration and Kitchen Accessories at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/groceries', title: 'Groceries | ShopEdge', description: 'Shop Groceries at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/mens-shirts', title: "Men's Shirts | ShopEdge", description: "Shop the latest Men's Shirts at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/womens-dresses', title: "Women's Dresses | ShopEdge", description: "Shop Women's Dresses at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/tops', title: 'Tops | ShopEdge', description: 'Shop the latest Tops at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/mens-shoes', title: "Men's Shoes | ShopEdge", description: "Shop Men's Shoes at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/womens-shoes', title: "Women's Shoes | ShopEdge", description: "Shop Women's Shoes at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/womens-jewellery', title: "Women's Jewellery | ShopEdge", description: "Shop Women's Jewellery at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/mens-watches', title: "Men's Watches | ShopEdge", description: "Shop Men's Watches at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/womens-watches', title: "Women's Watches | ShopEdge", description: "Shop Women's Watches at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/sunglasses', title: 'Sunglasses | ShopEdge', description: 'Shop Sunglasses at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/womens-bags', title: "Women's Bags | ShopEdge", description: "Shop Women's Bags at ShopEdge.", image: '', lastModified: '',
  },
  {
    path: '/category/smartphones', title: 'Smartphones | ShopEdge', description: 'Shop the latest Smartphones at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/laptops', title: 'Laptops | ShopEdge', description: 'Shop Laptops at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/tablets', title: 'Tablets | ShopEdge', description: 'Shop Tablets at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/mobile-accessories', title: 'Mobile Accessories | ShopEdge', description: 'Shop Mobile Accessories at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/fragrances', title: 'Fragrances | ShopEdge', description: 'Shop Fragrances and Perfumes at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/skin-care', title: 'Skin Care | ShopEdge', description: 'Shop Skin Care products at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/furniture', title: 'Furniture | ShopEdge', description: 'Shop Furniture at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/home-decoration', title: 'Home Decoration | ShopEdge', description: 'Shop Home Decoration at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/category/kitchen-accessories', title: 'Kitchen Accessories | ShopEdge', description: 'Shop Kitchen Accessories at ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/cart', title: 'Cart | ShopEdge', description: 'Your ShopEdge shopping cart.', image: '', lastModified: '',
  },
  {
    path: '/checkout', title: 'Checkout | ShopEdge', description: 'Complete your ShopEdge order.', image: '', lastModified: '',
  },
  {
    path: '/checkout/complete', title: 'Order Complete | ShopEdge', description: 'Your ShopEdge order has been placed.', image: '', lastModified: '',
  },
  {
    path: '/account', title: 'My Account | ShopEdge', description: 'Manage your ShopEdge account.', image: '', lastModified: '',
  },
  {
    path: '/account/orders', title: 'My Orders | ShopEdge', description: 'View your ShopEdge order history.', image: '', lastModified: '',
  },
  {
    path: '/search', title: 'Search | ShopEdge', description: 'Search for products on ShopEdge.', image: '', lastModified: '',
  },
  {
    path: '/help', title: 'Help Center | ShopEdge', description: 'Get help with your ShopEdge orders, payments and account.', image: '', lastModified: '',
  },
  {
    path: '/shipping', title: 'Shipping Info | ShopEdge', description: 'Learn about ShopEdge shipping options, charges and delivery timelines.', image: '', lastModified: '',
  },
  {
    path: '/returns', title: 'Returns & Exchanges | ShopEdge', description: 'Learn about ShopEdge return and exchange policy.', image: '', lastModified: '',
  },
  {
    path: '/privacy', title: 'Privacy Policy | ShopEdge', description: 'Read the ShopEdge Privacy Policy to understand how we collect and use your data.', image: '', lastModified: '',
  },
  {
    path: '/terms', title: 'Terms & Conditions | ShopEdge', description: 'Read the ShopEdge Terms and Conditions governing use of our website and services.', image: '', lastModified: '',
  },
  {
    path: '/pages/about', title: 'About Us | ShopEdge', description: 'Learn about ShopEdge — your one-stop destination for everything.', image: '', lastModified: '',
  },
  {
    path: '/product/index', title: 'Product | ShopEdge', description: 'View product details on ShopEdge.', image: '', lastModified: '',
  },
];

const headers = ['path', 'title', 'description', 'image', 'lastModified'];
const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, worksheet, 'helix-default');
XLSX.writeFile(workbook, path.join(__dirname, '..', 'query-index.xlsx'));

process.stdout.write('query-index.xlsx created successfully!\n');
