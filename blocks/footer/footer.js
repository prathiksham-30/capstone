import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  if (!block.textContent.trim()) {
    const footerMeta = document.querySelector('meta[name="footer"]');
    const footerPath = footerMeta
      ? new URL(footerMeta.content, window.location).pathname
      : '/footer';

    const fragment = await loadFragment(footerPath);
    if (!fragment) throw new Error(`Unable to load footer fragment: ${footerPath}`);

    block.textContent = '';
    while (fragment.firstElementChild) block.append(fragment.firstElementChild);
  }

  const footerContent = block.querySelector('.footer') || block;
  const bottomRow = footerContent.lastElementChild;
  const copyright = bottomRow && bottomRow.querySelector('p');
  if (copyright) {
    copyright.innerHTML = copyright.innerHTML.replace(
      /\d{4}/,
      new Date().getFullYear(),
    );
  }

  // Hide footer on checkout
  if (window.location.pathname === '/checkout') {
    block.closest('footer').style.display = 'none';
  }
}
