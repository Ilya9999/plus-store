import '@shopify/ui-extensions/preact';
import {render} from 'preact';
import {useEffect, useState} from 'preact/hooks';
import {getVisibleUpsells, normalizeProduct} from './getVisibleUpsells.js';

// No pagination: collections with more than 50 products are truncated.
const PRODUCTS_LIMIT = 50;

const COLLECTION_QUERY = `query UpsellCollection($handle: String!, $first: Int!) {
  collection(handle: $handle) {
    products(first: $first, sortKey: COLLECTION_DEFAULT) {
      nodes {
        id
        title
        featuredImage { url altText }
        variants(first: 10) {
          nodes { id availableForSale price { amount currencyCode } }
        }
      }
    }
  }
}`;

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const {i18n} = shopify;
  const handle = shopify.settings.value.collection_handle?.trim();
  const heading = shopify.settings.value.heading?.trim() || i18n.translate('heading');

  const [status, setStatus] = useState('loading');
  const [products, setProducts] = useState([]);
  const [addingId, setAddingId] = useState(null);
  const [addError, setAddError] = useState(false);
  // Products that passed availableForSale but were rejected by checkout (e.g. no sellable inventory).
  const [rejectedIds, setRejectedIds] = useState(() => new Set());

  useEffect(() => {
    if (!handle) {
      console.warn('[checkout-upsell] Collection handle is not set.');
      setStatus('empty');
      return;
    }

    let cancelled = false;
    setStatus('loading');

    shopify
      .query(COLLECTION_QUERY, {variables: {handle, first: PRODUCTS_LIMIT}})
      .then(({data, errors}) => {
        if (cancelled) return;
        if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
        if (!data?.collection) {
          console.warn(`[checkout-upsell] Collection "${handle}" not found.`);
          setStatus('empty');
          return;
        }
        setProducts(data.collection.products.nodes.map(normalizeProduct));
        setStatus('ready');
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('[checkout-upsell] Failed to load collection.', error);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [handle]);

  if (!shopify.instructions.value.lines.canAddCartLine) return null;
  if (status === 'empty') return null;
  if (status === 'loading') return <Skeleton heading={heading} />;
  if (status === 'error') {
    return <s-banner tone="critical">{i18n.translate('loadError')}</s-banner>;
  }

  const offerable = products.filter((product) => !rejectedIds.has(product.id));
  const visible = getVisibleUpsells(offerable, shopify.lines.value);
  if (visible.length === 0) return null;

  async function handleAdd(product) {
    setAddingId(product.variant.id);
    setAddError(false);
    try {
      const result = await shopify.applyCartLinesChange({
        type: 'addCartLine',
        merchandiseId: product.variant.id,
        quantity: 1,
      });
      if (result.type === 'error') {
        console.error('[checkout-upsell] Failed to add line.', result.message);
        setRejectedIds((prev) => new Set(prev).add(product.id));
        setAddError(true);
      }
    } catch (error) {
      // Unexpected failure (e.g. network): keep the product, just show the error.
      console.error('[checkout-upsell] Failed to add line.', error);
      setAddError(true);
    } finally {
      setAddingId(null);
    }
  }

  return (
    <s-stack gap="base">
      <s-heading>{heading}</s-heading>
      {visible.map((product) => (
        <UpsellRow
          key={product.id}
          product={product}
          adding={addingId === product.variant.id}
          disabled={addingId !== null}
          onAdd={() => handleAdd(product)}
        />
      ))}
      {addError && (
        <s-banner tone="critical" dismissible onDismiss={() => setAddError(false)}>
          {i18n.translate('addError')}
        </s-banner>
      )}
    </s-stack>
  );
}

function UpsellRow({product, adding, disabled, onAdd}) {
  const {i18n} = shopify;
  const {title, image, variant} = product;

  return (
    <s-grid gridTemplateColumns="64px 1fr auto" gap="base" alignItems="center">
      <s-image
        src={image?.url}
        alt={image?.altText || title}
        aspectRatio="1"
        borderRadius="base"
        loading="lazy"
      />
      <s-stack gap="none">
        <s-text type="strong">{title}</s-text>
        <s-text color="subdued">{i18n.formatCurrency(Number(variant.price.amount), {
            currency: variant.price.currencyCode,
          })}</s-text>
      </s-stack>
      <s-button
        variant="secondary"
        loading={adding}
        disabled={disabled && !adding}
        accessibilityLabel={i18n.translate('addAccessibilityLabel', {title})}
        onClick={onAdd}
      >
        {i18n.translate('add')}
      </s-button>
    </s-grid>
  );
}

function Skeleton({heading}) {
  return (
    <s-stack gap="base">
      <s-heading>{heading}</s-heading>
      {[0, 1].map((i) => (
        <s-grid key={i} gridTemplateColumns="64px 1fr auto" gap="base" alignItems="center">
          <s-image aspectRatio="1" borderRadius="base" />
          <s-skeleton-paragraph />
          <s-button variant="secondary" disabled>
            {shopify.i18n.translate('add')}
          </s-button>
        </s-grid>
      ))}
    </s-stack>
  );
}
