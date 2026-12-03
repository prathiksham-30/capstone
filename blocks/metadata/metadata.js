export default function decorate(block) {
  const metadata = {};
  [...block.querySelectorAll(':scope > div')].forEach((row) => {
    const cells = row.querySelectorAll(':scope > div');
    const key = cells[0]?.textContent.trim().toLowerCase();
    const value = cells[1]?.textContent.trim();
    if (key && value) metadata[key] = value;
  });

  if (metadata.title) document.title = metadata.title;

  if (metadata.description) {
    let description = document.head.querySelector('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = metadata.description;
  }

  block.remove();
}
