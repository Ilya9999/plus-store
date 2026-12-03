import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getVisibleUpsells, normalizeProduct} from './getVisibleUpsells.js';

const product = (n, available = true) => ({
  id: `gid://shopify/Product/${n}`,
  title: `Product ${n}`,
  image: null,
  variant: available ? {id: `gid://shopify/ProductVariant/${n}1`, price: {amount: '10.0', currencyCode: 'USD'}} : null,
});
const line = (productN, variantSuffix = 1) => ({
  merchandise: {id: `gid://shopify/ProductVariant/${productN}${variantSuffix}`, product: {id: `gid://shopify/Product/${productN}`}},
});
const ids = (list) => list.map((p) => p.id.split('/').pop());

const collection = [product(1), product(2), product(3), product(4)];

test('empty cart shows the first two in collection order', () => {
  assert.deepEqual(ids(getVisibleUpsells(collection, [])), ['1', '2']);
});

test('one product in cart is replaced by the next one', () => {
  assert.deepEqual(ids(getVisibleUpsells(collection, [line(1)])), ['2', '3']);
});

test('two products in cart', () => {
  assert.deepEqual(ids(getVisibleUpsells(collection, [line(2), line(1)])), ['3', '4']);
});

test('only one product left shows just that one', () => {
  assert.deepEqual(ids(getVisibleUpsells(collection, [line(1), line(2), line(4)])), ['3']);
});

test('all products in cart returns an empty list', () => {
  assert.deepEqual(getVisibleUpsells(collection, [line(1), line(2), line(3), line(4)]), []);
});

test('another variant of the same product counts as in cart', () => {
  assert.deepEqual(ids(getVisibleUpsells(collection, [line(1, 9)])), ['2', '3']);
});

test('sold out products are skipped', () => {
  const withSoldOut = [product(1, false), product(2), product(3, false), product(4)];
  assert.deepEqual(ids(getVisibleUpsells(withSoldOut, [])), ['2', '4']);
});

test('respects a custom limit', () => {
  assert.deepEqual(ids(getVisibleUpsells(collection, [], 3)), ['1', '2', '3']);
});

test('normalizeProduct picks the first available variant', () => {
  const node = {
    id: 'gid://shopify/Product/1',
    title: 'Tee',
    featuredImage: null,
    variants: {
      nodes: [
        {id: 'v1', availableForSale: false, price: {amount: '1.0', currencyCode: 'USD'}},
        {id: 'v2', availableForSale: true, price: {amount: '2.0', currencyCode: 'USD'}},
      ],
    },
  };
  assert.equal(normalizeProduct(node).variant.id, 'v2');
  node.variants.nodes[1].availableForSale = false;
  assert.equal(normalizeProduct(node).variant, null);
});
