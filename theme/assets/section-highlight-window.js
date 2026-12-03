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
    const updateCart = window.Shopify?.actions?.updateCart;
    // Without the standard actions API the form posts natively to /cart/add.
    if (!updateCart || !this.button) return;

    event.preventDefault();
    if (this.button.getAttribute('aria-busy') === 'true') return;

    this.setBusy(true);
    this.setStatus('');

    const merchandiseId = String(new FormData(this.form).get('id'));

    try {
      const { userErrors, warnings } = await updateCart({ lines: [{ merchandiseId, quantity: 1 }] });

      // userErrors: the line was not added. warnings: it was added with an adjustment (e.g. capped stock).
      if (userErrors?.length) {
        this.setStatus(userErrors[0].message ?? this.dataset.errorMessage);
      } else if (warnings?.length) {
        this.setStatus(warnings[0].message ?? this.dataset.addedMessage);
      } else {
        this.setStatus(this.dataset.addedMessage);
      }
    } catch (error) {
      console.error('[highlight-atc]', error);
      this.setStatus(this.dataset.errorMessage);
    } finally {
      this.setBusy(false);
    }
  };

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
