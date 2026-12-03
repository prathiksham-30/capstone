const BADGE_ICONS = [
  {
    terms: ['ship', 'deliver'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v10H3z"/><path d="M14 10h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
  },
  {
    terms: ['secure', 'payment', 'security'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></svg>',
  },
  {
    terms: ['return', 'refund'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  },
  {
    terms: ['support', 'help', 'service', 'care'],
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13v-2a8 8 0 0 1 16 0v2"/><path d="M4 13H3v4h4v-4H4zm16 0h1v4h-4v-4h3z"/><path d="M17 20c-1 1-2.5 1-4 1"/></svg>',
  },
];

function getBadgeIcon(heading) {
  const text = heading.textContent.trim().toLowerCase();
  return BADGE_ICONS.find(({ terms }) => terms.some((term) => text.includes(term)))?.svg;
}

export default function decorate(block) {
  [...block.children].forEach((row) => {
    row.classList.add('trust-badges-row');
    [...row.children].forEach((card) => {
      card.classList.add('trust-badges-card');
      const heading = card.querySelector('h3');
      if (!heading || card.querySelector('.trust-badges-icon')) return;

      const svg = getBadgeIcon(heading);
      if (!svg) return;

      const icon = document.createElement('span');
      icon.className = 'trust-badges-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = svg;
      heading.before(icon);
    });
  });
}
