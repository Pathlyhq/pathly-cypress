# @pathlyhq/cypress

[![npm](https://img.shields.io/npm/v/@pathlyhq/cypress.svg)](https://www.npmjs.com/package/@pathlyhq/cypress)
[![CI](https://github.com/Pathlyhq/pathly-cypress/actions/workflows/ci.yml/badge.svg)](https://github.com/Pathlyhq/pathly-cypress/actions/workflows/ci.yml)
[![Checkout monitoring by Pathly](https://img.shields.io/badge/checkout%20monitoring-Pathly-0b7285)](https://pathlyhq.com/en?utm_source=npm&utm_medium=cypress)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A Cypress plugin for teams who already test their cart and checkout.

- **Without an API key**, it prints a short summary of the run and of your checkout journeys, plus a link to the [free Pathly audit](https://pathlyhq.com/en?utm_source=npm&utm_medium=cypress) of your cart, payment and forms.
- **With a Pathly API key**, it can turn a passing checkout test into a journey that [Pathly](https://pathlyhq.com/en?utm_source=npm&utm_medium=cypress) replays around the clock, through the public `POST /v1/scenarios` endpoint.

It is a thin client: it reads the results of your own run and calls the public Pathly API. Nothing is sent while your tests run, and nothing is sent at all without a key.

## Install

```bash
npm install --save-dev @pathlyhq/cypress
```

```ts
// cypress.config.ts
import { defineConfig } from "cypress";
import { setupPathly } from "@pathlyhq/cypress/plugin";

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      return setupPathly(on, config);
    },
  },
});
```

```ts
// cypress/support/e2e.ts
import "@pathlyhq/cypress/support";
```

The summary is printed at the end of `cypress run`:

```text
Pathly | 12 passed, 0 failed, 0 flaky, 1 skipped
Pathly | 1 checkout journey(s) declared:
  ok   Shopify - add to cart and reach checkout
Pathly | Free audit of your cart, checkout and forms:
  https://pathlyhq.com/en?utm_source=npm&utm_medium=cypress
```

Cypress keeps a single `after:run` handler. If you already have one, use the collector directly:

```ts
import { PathlyCollector, setupPathly } from "@pathlyhq/cypress/plugin";

setupNodeEvents(on, config) {
  const pathly = new PathlyCollector();
  on("task", { "pathly:journey": (p) => pathly.record(p) });
  on("after:run", async (results) => {
    await myOwnAfterRun(results);
    await pathly.afterRun(results);
  });
  return config;
}
```

## Turn a checkout test into a monitored journey

Describe the journey once, play it with `cy.pathlyRun`, and mark the test with `cy.pathlyJourney`:

```ts
import { journey } from "@pathlyhq/cypress";

const checkout = journey("Shop - reach checkout", { severity: "critical", intervalSec: 600 })
  .goto("https://shop.example.com/products/mug")
  .click('button[name="add"]')
  .goto("https://shop.example.com/cart")
  .click('[name="checkout"]')
  .assertUrl({ includes: "/checkout" });

it("checkout opens", () => {
  cy.pathlyJourney(checkout);
  cy.pathlyRun(checkout);
});
```

Then, in CI:

```bash
PATHLY_API_KEY=... PATHLY_CREATE_SCENARIOS=1 npx cypress run
```

Only the journeys whose test **passed** are sent, and only if no scenario with the same name exists: the plugin never updates nor deletes anything. Errors from the API are printed and never fail your run.

| Variable | Role |
| --- | --- |
| `PATHLY_API_KEY` | Pathly API key (`PATHLY_API_TOKEN`, used by the Pathly SDKs, also works). |
| `PATHLY_CREATE_SCENARIOS` | `1` to create the passing journeys. Off by default. |
| `PATHLY_API_URL` | API base URL, default `https://api.pathlyhq.com`. |

Plugin options: `setupPathly(on, config, { createScenarios: true, silent: false })`.

Available steps: `goto`, `click`, `fill` (`{ secret: true }` hides the value in the Cypress log and keeps it encrypted at rest on Pathly), `select`, `press` (`Tab` needs Cypress 14.3+), `wait`, `waitFor`, `assertText`, `assertVisible`, `assertUrl`. A journey starts with `goto` and has at most 50 steps.

> Sending the result of every test run to Pathly is not available yet: the public API has no endpoint for it. The plugin will use it once it exists.

## Examples

Each example stops before payment: no order is placed.

### Shopify

```ts
const shopifyCheckout = journey("Shopify - add to cart and reach checkout", { severity: "critical" })
  .goto("https://your-store.myshopify.com/products/your-product")
  .click('form[action*="/cart/add"] [type="submit"]')
  .goto("https://your-store.myshopify.com/cart")
  .click('[name="checkout"]')
  .assertUrl({ includes: "/checkouts/" })
  .assertVisible('input[name="email"], #email');
```

### WooCommerce

```ts
const wooCheckout = journey("WooCommerce - add to cart and reach checkout", { severity: "critical" })
  .goto("https://shop.example.com/product/your-product/")
  .click("button.single_add_to_cart_button")
  .waitFor(".woocommerce-message")
  .goto("https://shop.example.com/cart/")
  .click("a.checkout-button")
  .assertUrl({ includes: "/checkout" })
  .assertVisible("#billing_email");
```

### PrestaShop

```ts
const prestaCheckout = journey("PrestaShop - add to cart and reach order", { severity: "critical" })
  .goto("https://shop.example.com/en/home/1-your-product.html")
  .click("button.add-to-cart")
  .waitFor("#blockcart-modal")
  .click("#blockcart-modal a.btn-primary")
  .click(".cart-detailed-actions a.btn-primary")
  .assertUrl({ includes: "/order" })
  .assertVisible("#checkout-personal-information-step");
```

Full files in [`examples/`](examples).

## Related

- [@pathlyhq/playwright](https://github.com/Pathlyhq/pathly-playwright), the same for Playwright, with a Docker image.
- [Pathly TypeScript SDK](https://github.com/Pathlyhq/pathly-sdk-typescript) for the full API.
- [pathlyhq.com](https://pathlyhq.com/en?utm_source=npm&utm_medium=cypress): monitoring of carts, payments and forms.

## License

[MIT](LICENSE)
