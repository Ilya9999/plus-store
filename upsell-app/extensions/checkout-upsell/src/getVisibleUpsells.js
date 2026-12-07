/**
 * @typedef {{id: string, price: {amount: string, currencyCode: string}}} UpsellVariant
 * @typedef {{id: string, title: string, image: {url: string, altText: string | null} | null, variant: UpsellVariant | null}} UpsellProduct
 */

/**
 * Maps a Storefront API product node to the shape the UI needs.
 * `variant` is the first variant available for sale, or null when sold out.
 * When nothing is available, Storefront still returns the first variant, so availability is checked here.
 * @returns {UpsellProduct}
 */
export function normalizeProduct(node) {
  let variant = node.selectedOrFirstAvailableVariant;
  if (!variant?.availableForSale) variant = null;
  return {
    id: node.id,
    title: node.title,
    image: node.featuredImage,
    variant: variant && {id: variant.id, price: variant.price},
  };
}

/**
 * Returns up to `limit` products to offer, in collection order, skipping
 * products already in the cart (any variant) and products with no available variant.
 * @param {UpsellProduct[]} products
 * @param {{merchandise: {product: {id: string}}}[]} cartLines
 * @param {number} [limit]
 * @returns {UpsellProduct[]}
 */
export function getVisibleUpsells(products, cartLines, limit = 2) {
  const inCart = new Set(cartLines.map((line) => line.merchandise.product.id));
  return products
    .filter((product) => product.variant !== null && !inCart.has(product.id))
    .slice(0, limit);
}
