import { loadFragment } from '../fragment/fragment.js';

function decorateFooterContent(content) {
  content.classList.add('footer-content');

  const rows = [...content.children];
  const brandRow = rows.find((row) => row.querySelector('h2'));
  const legalRow = rows.find((row) => (
    !row.querySelector('h2, h3')
    && row.querySelector('p')
    && row.querySelector('ul')
  ));

  if (brandRow) {
    brandRow.classList.add('footer-brand-row');
    [...brandRow.children].forEach((column) => {
      if (column.querySelector('h2')) {
        column.classList.add('footer-brand-column');
        column.querySelector('ul')?.classList.add('footer-social-links');
      } else if (column.querySelector('h3')) {
        column.classList.add('footer-link-column');
        column.querySelector('ul')?.classList.add('footer-link-list');
      }
    });
  }

  if (legalRow) {
    legalRow.classList.add('footer-legal-row');
    const copyright = legalRow.querySelector('p');
    copyright?.classList.add('footer-copyright');
    copyright?.parentElement?.classList.add('footer-legal-content');
    legalRow.querySelector('ul')?.classList.add('footer-legal-links');
  }
}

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
  decorateFooterContent(footerContent);

  const copyright = footerContent.querySelector('.footer-copyright');
  if (copyright) {
    copyright.innerHTML = copyright.innerHTML.replace(
      /\d{4}/,
      new Date().getFullYear(),
    );
  }

  // Hide footer on checkout
  const footer = block.closest('footer');
  if (window.location.pathname === '/checkout' && footer) footer.style.display = 'none';
}
