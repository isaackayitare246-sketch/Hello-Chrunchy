(function () {
  'use strict';

  const DELIVERY_FEE = 1500;
  // Reuse only the business WhatsApp destination already published on this site.
  const WHATSAPP_BASE = 'https://wa.me/250788861999';
  const menuPage = document.getElementById('page-menu');
  const form = document.getElementById('whatsapp-order-form');
  // Exact verified HTTPS checkout origin only; never append cart or customer data.
  const WEBSITE_ORDER_URL = 'https://voluble-crostata-ee7dd1.netlify.app/';
  const websiteOrderButton = document.getElementById('website-order-link');
  const websiteOrderStatus = document.getElementById('website-order-status');
  if (!menuPage || !form) return;

  if (websiteOrderButton && websiteOrderStatus && WEBSITE_ORDER_URL) {
    try {
      const target = new URL(WEBSITE_ORDER_URL);
      if (target.protocol === 'https:' && target.hostname === 'voluble-crostata-ee7dd1.netlify.app') {
        websiteOrderButton.disabled = false;
        websiteOrderButton.textContent = 'Continue to website order';
        websiteOrderStatus.textContent = 'Your current selections and details are not transferred. Select items again and enter delivery details on the website. Orders are requests, not confirmations; Kigali delivery is 1,500 RWF. Payment is handled manually after confirmation.';
        websiteOrderButton.addEventListener('click', () => {
          window.open(target.href, '_blank', 'noopener,noreferrer');
        });
      }
    } catch (_) {
      // Invalid/unverified destination fails closed: leave the option disabled.
    }
  }

  const cards = Array.from(menuPage.querySelectorAll('#menu-list article[data-name][data-price]'));
  const cta = document.getElementById('view-order-btn');
  const lines = document.getElementById('order-lines');
  const foodSubtotal = document.getElementById('food-subtotal');
  const total = document.getElementById('order-total');
  const error = document.getElementById('order-error');
  const rwf = value => `${Number(value).toLocaleString('en-US')} RWF`;

  function selectedItems() {
    return cards.map(card => {
      const quantity = Math.max(0, Number(card.querySelector('.qty-val').textContent) || 0);
      return { name: card.dataset.name, price: Number(card.dataset.price), quantity };
    }).filter(item => item.quantity > 0);
  }

  function refreshSummary() {
    const selected = selectedItems();
    const subtotal = selected.reduce((sum, item) => sum + item.price * item.quantity, 0);
    lines.replaceChildren();
    if (!selected.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No items selected yet.';
      lines.append(empty);
    } else {
      selected.forEach(item => {
        const row = document.createElement('li');
        row.textContent = `${item.quantity} × ${item.name} — ${rwf(item.price * item.quantity)}`;
        lines.append(row);
      });
    }
    foodSubtotal.textContent = rwf(subtotal);
    total.textContent = rwf(subtotal + (selected.length ? DELIVERY_FEE : 0));
    if (cta) {
      cta.hidden = document.querySelector('#page-menu.active') === null;
      cta.textContent = selected.length ? `Order via WhatsApp · ${rwf(subtotal + DELIVERY_FEE)}` : 'Order via WhatsApp';
    }
    cards.forEach(card => {
      const name = card.dataset.name;
      card.querySelector('.qty-dec').setAttribute('aria-label', `Decrease quantity of ${name}`);
      card.querySelector('.qty-inc').setAttribute('aria-label', `Increase quantity of ${name}`);
    });
  }

  menuPage.addEventListener('click', event => {
    const button = event.target.closest('.qty-inc, .qty-dec');
    if (!button) return;
    const card = button.closest('article[data-name]');
    const value = card.querySelector('.qty-val');
    let quantity = Number(value.textContent) || 0;
    quantity = button.classList.contains('qty-inc') ? quantity + 1 : Math.max(0, quantity - 1);
    value.textContent = String(quantity);
    refreshSummary();
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('#view-order-btn');
    if (link && !link.hidden) {
      // Keep navigation on the current page and scroll directly to the form.
      event.preventDefault();
      document.getElementById('order-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
      form.elements.customerName.focus({ preventScroll: true });
    }
  });

  // Sync the floating shortcut when visitors switch between pages.
  const navObserver = new MutationObserver(refreshSummary);
  navObserver.observe(menuPage, { attributes: true, attributeFilter: ['class'] });

  form.addEventListener('submit', event => {
    event.preventDefault();
    error.hidden = true;
    const selected = selectedItems();
    if (!selected.length) {
      error.textContent = 'Please choose at least one menu item first.';
      error.hidden = false;
      menuPage.querySelector('#menu-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const subtotal = selected.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const message = [
      'Hello Chrunchy! I would like to request a delivery order. Please confirm availability.',
      '',
      `Name: ${String(data.get('customerName')).trim()}`,
      `Phone: ${String(data.get('customerPhone')).trim()}`,
      `Kigali delivery address: ${String(data.get('deliveryAddress')).trim()}`,
      '',
      'Items:',
      ...selected.map(item => `${item.quantity} x ${item.name} — ${rwf(item.price * item.quantity)}`),
      '',
      `Food subtotal: ${rwf(subtotal)}`,
      `Kigali delivery fee: ${rwf(DELIVERY_FEE)}`,
      `Estimated total: ${rwf(subtotal + DELIVERY_FEE)}`,
      ...(String(data.get('notes') || '').trim() ? [`Extra instructions: ${String(data.get('notes')).trim()}`] : []),
      '',
      'Please confirm this request in chat before preparing. I will pay only after receiving your instructions.'
    ].join('\n');
    const url = `${WHATSAPP_BASE}?text=${encodeURIComponent(message)}`;
    // Opens a pre-filled draft only; the customer must review and tap Send in WhatsApp.
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  refreshSummary();
})();
