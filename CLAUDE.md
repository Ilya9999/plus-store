# Project guide for Claude Code

This repo is built with Claude Code. This file sets the rules it works by. Humans can read it as the project's conventions.

## Layout

- `upsell-app/`: Shopify app (Shopify CLI, extension-only). `extensions/checkout-upsell` holds the checkout upsell block.
- `theme/`: the store theme (pulled with Shopify CLI). Custom sections are written from scratch.
- `.github/workflows/`: CI (tests on `dev` and PRs) and CD (deploy app and theme on `main`).

## Working rules

- **Don't invent APIs.** Shopify changes quickly, so check every API, component and CLI flag with the Shopify Dev MCP (`search_docs_chunks`, `validate`) or shopify.dev. Don't rely on memory of older versions (`@shopify/ui-extensions-react`, APIs before 2025-10).
- Validate GraphQL operations and Polaris components with the Dev MCP `validate` tool before committing.
- Plan big steps first, then write code. After each part, do a separate review pass covering edge cases, a11y, bundle size and dead code.
- Keep business logic in pure functions with unit tests (`node:test`, no extra deps).
- Write code, comments and commits in English. Add comments only where the code can't explain itself.

## Git

- Work on `dev`. Merge into `main` only working code, because every push to `main` deploys to the store.
- Make small commits in Conventional Commits style: `feat(upsell): ...`, `fix(section): ...`, `ci: ...`.
- Ask the maintainer before `shopify app deploy`, `shopify theme push`, merging into `main`, or any other action that changes the store.

## Checkout UI extension (`checkout-upsell`)

- Latest stable API version, Preact plus Polaris web components (`s-*`), global `shopify` object.
- It runs in a web worker: no DOM, no `window`. The compressed bundle limit is 64 KB, so add no heavy dependencies.
- Target `purchase.checkout.block.render`, so the merchant places the block in the Checkout editor.
- Settings support only basic types; there is no collection picker. The collection is a `collection_handle` text setting with regex validation.
- Data comes from the Storefront API via `shopify.query` (`api_access = true`), sorted with `COLLECTION_DEFAULT` to keep the collection order.
- Before adding a line, check `shopify.instructions.value.lines.canAddCartLine`. Handle both `result.type === 'error'` and thrown errors from `applyCartLinesChange`.

## Theme sections

- Write sections from scratch, never copied from the theme. Put CSS and JS in `assets/`.
- Every text and the background colour come from settings; nothing is hardcoded. Content goes into reorderable blocks, and layout options are `select` settings (desktop and mobile).
- Add to cart works without JS through `{% form 'product' %}`, with progressive enhancement via `fetch('/cart/add.js')` and a theme cart refresh. Handle a missing product, sold out and 422 errors.
- Scope styles by `section.id`. Use `image_tag` with `width`/`sizes` and lazy loading, and keep the section accessible.
