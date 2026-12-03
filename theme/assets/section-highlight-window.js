import { CartLinesUpdateEvent } from '@shopify/events';

// If this module fails to load, the element is never defined and the form posts natively to /cart/add.
class HighlightAtc extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.button = this.querySelector('button[type="submit"]');
    this.status = this.querySelector('[role="status"]');
    this.form?.addEventListener('submit', this.onSubmit);
  }

  disconnectedCallback() {
    this.form?.removeEventListener('submit', this.onSubmit);
  }

  onSubmit = async (event) => {
    if (!this.button) return;

    event.preventDefault();
    if (this.button.getAttribute('aria-busy') === 'true') return;

    this.setBusy(true);
    this.setStatus('');

    const formData = new FormData(this.form);
    const sectionIds = this.getCartSectionIds();
    if (sectionIds.length) formData.append('sections', sectionIds.join(','));

    // Horizon's cart drawer, cart items and cart icon listen for this event and wait for its promise.
    const deferred = CartLinesUpdateEvent.createPromise();
    this.dispatchEvent(
      new CartLinesUpdateEvent({
        action: 'add',
        context: 'product',
        lines: [{ merchandiseId: String(formData.get('id')), quantity: 1 }],
        promise: deferred.promise,
      })
    );

    try {
      const response = await fetch(`${this.form.action}.js`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: formData,
      });
      const data = await response.json();
      const cart = await this.fetchCart();

      if (!response.ok) {
        // 422: sold out, not enough stock or the variant is unavailable; description explains which.
        this.setStatus(data.description || data.message || this.dataset.errorMessage);
        deferred.resolve({ cart: CartLinesUpdateEvent.createCartFromAjaxResponse(cart), detail: { didError: true } });
        return;
      }

      this.setStatus(this.dataset.addedMessage);
      deferred.resolve({
        cart: CartLinesUpdateEvent.createCartFromAjaxResponse(cart),
        detail: { didError: false, itemCount: 1, sections: data.sections },
      });
    } catch (error) {
      console.error('[highlight-atc]', error);
      this.setStatus(this.dataset.errorMessage);
      deferred.reject(error);
    } finally {
      this.setBusy(false);
    }
  };

  getCartSectionIds() {
    return [...document.querySelectorAll('cart-items-component[data-section-id]')].map((el) => el.dataset.sectionId);
  }

  async fetchCart() {
    const response = await fetch(`${this.dataset.cartUrl}.js`, { headers: { Accept: 'application/json' } });
    return response.json();
  }

  setBusy(isBusy) {
    // aria-disabled instead of disabled keeps keyboard focus on the button.
    this.button.setAttribute('aria-busy', String(isBusy));
    this.button.setAttribute('aria-disabled', String(isBusy));
  }

  setStatus(text) {
    if (this.status) this.status.textContent = text ?? '';
  }
}

if (!customElements.get('highlight-atc')) {
  customElements.define('highlight-atc', HighlightAtc);
}
