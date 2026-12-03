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

      // 422: sold out, not enough stock or the variant is unavailable; description explains which.
      this.setStatus(response.ok ? this.dataset.addedMessage : data.description || data.message || this.dataset.errorMessage);

      // A 422 can still add part of the quantity, so the cart is re-read either way.
      // If only this read fails, the add result above stands and the cart UI keeps its old state.
      const cart = await this.fetchCart().catch(() => null);
      if (!cart) {
        deferred.reject(new Error('Cart refresh failed'));
        return;
      }

      deferred.resolve({
        cart: CartLinesUpdateEvent.createCartFromAjaxResponse(cart),
        detail: { didError: !response.ok, sections: response.ok ? data.sections : undefined },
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
    if (!response.ok) throw new Error(`Cart request failed: ${response.status}`);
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
