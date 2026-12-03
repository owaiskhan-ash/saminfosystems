// Progressive enhancement: filtering and form delivery leave useful HTML fallbacks.
const filters = document.querySelector('[data-product-filters]');
if (filters) {
  const items = [...document.querySelectorAll('#products .tiles > [data-category]')];
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    const category = button.dataset.filter;
    let visible = 0;
    items.forEach(item => { item.hidden = category !== 'all' && !item.dataset.category.split(' ').includes(category); if (!item.hidden) visible++; });
    document.querySelector('[data-filter-status]').textContent = `${visible} products shown`;
  });
}
// Mark the service reached by an anchor or while browsing; all links work without JavaScript.
const serviceLinks = [...document.querySelectorAll('.solution-nav a[href^="#"]')];
function markService(id) {
  serviceLinks.forEach(link => {
    const active = link.hash === `#${id}`;
    if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
  });
}
if (serviceLinks.length) {
  if (location.hash) markService(decodeURIComponent(location.hash.slice(1)));
  serviceLinks.forEach(link => link.addEventListener('click', () => markService(link.hash.slice(1))));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) markService(visible.target.id);
    }, { rootMargin: '-20% 0px -60% 0px', threshold: [0, .1, .5] });
    document.querySelectorAll('.solution-detail').forEach(item => observer.observe(item));
  }
}
// Enable direct delivery only when the server reports that its mail provider is configured.
const quote = document.querySelector('#quote form.form');
if (quote) {
  fetch('/api/enquiry', { headers: { Accept: 'application/json' }, cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(config => {
      if (!config?.available) return;
      const description = document.querySelector('#quote .section-head p');
      if (description) description.textContent = 'Tell us what you need and we will get back to you with a price and a plan.';
      quote.addEventListener('submit', async event => {
        event.preventDefault(); event.stopImmediatePropagation();
        if (!quote.reportValidity()) return;
        const button = quote.querySelector('[type="submit"]'), status = quote.querySelector('[data-form-status]');
        button.disabled = true; button.setAttribute('aria-busy', 'true'); status.textContent = 'Sending your enquiry…';
        try {
          const response = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(quote))) });
          if (!response.ok) throw new Error('Delivery failed');
          quote.reset(); status.textContent = 'Your enquiry has been sent. Thank you.';
        } catch { status.textContent = 'Your enquiry was not sent. Please try again or email sales@saminfosystems.com directly.'; }
        finally { button.disabled = false; button.removeAttribute('aria-busy'); }
      }, true);
    }).catch(() => {});
}
