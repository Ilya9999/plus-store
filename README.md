# plus-store

Monorepo for a Shopify Plus store: a checkout upsell extension and a custom theme section.

| Path | What it is |
| --- | --- |
| `upsell-app/` | Extension-only Shopify app. `extensions/checkout-upsell` shows two products from a chosen collection in checkout, skips products already in the cart and refills the slot after **Add**. |
| `theme/` | Horizon theme with a custom `highlight-window` section (`sections/`, `blocks/_highlight-*`, `assets/section-highlight-window.*`). |
| `.github/workflows/` | CI runs the upsell tests on `dev` and pull requests. A push to `main` deploys the app and pushes the theme. |

## Run locally

Requires Node 22 and Shopify CLI 5. Each command runs from the repo root.

```bash
cd upsell-app && npm install && shopify app dev               # checkout extension
cd upsell-app && npm test -w checkout-upsell                  # unit tests
cd theme && shopify theme dev --store <store>.myshopify.com   # theme
```

## Use in the store

- **Checkout upsell:** Settings → Checkout → Customize → Add app block → *checkout-upsell*. Set **Collection handle** (for example `upsell`) and an optional **Heading**. Products appear in collection order.
- **Highlight window:** Online Store → Themes → Customize → Add section → *Highlight window*. Pick a **Featured product** to show its image and enable the add to cart button; without it the card shows only text. Layout, colours and every text are section or block settings.

## How this was built

The code was written with Claude Code and the Shopify Dev MCP server, which was used to check APIs, Liquid and CLI flags against current Shopify docs. The rules it worked by are in [`CLAUDE.md`](CLAUDE.md). Every change was reviewed and tested before it was committed.
