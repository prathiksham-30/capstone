export default function decorate(block) {
  block.querySelectorAll('a[href]').forEach((link) => {
    link.classList.add('help-cta-link');
  });
}
