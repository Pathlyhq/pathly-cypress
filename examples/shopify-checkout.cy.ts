import { journey } from "@pathlyhq/cypress";

// Stops on the checkout page: no order is placed.
const shopifyCheckout = journey("Shopify - add to cart and reach checkout", { severity: "critical" })
  .goto("https://your-store.myshopify.com/products/your-product")
  .click('form[action*="/cart/add"] [type="submit"]')
  .goto("https://your-store.myshopify.com/cart")
  .click('[name="checkout"]')
  .assertUrl({ includes: "/checkouts/" })
  .assertVisible('input[name="email"], #email');

describe("Shopify", () => {
  it("checkout opens", () => {
    cy.pathlyJourney(shopifyCheckout);
    cy.pathlyRun(shopifyCheckout);
  });
});
