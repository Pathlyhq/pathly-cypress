import { journey } from "@pathlyhq/cypress";

// Stops on the checkout form: no order is placed.
const wooCheckout = journey("WooCommerce - add to cart and reach checkout", { severity: "critical" })
  .goto("https://shop.example.com/product/your-product/")
  .click("button.single_add_to_cart_button")
  .waitFor(".woocommerce-message")
  .goto("https://shop.example.com/cart/")
  .click("a.checkout-button")
  .assertUrl({ includes: "/checkout" })
  .assertVisible("#billing_email");

describe("WooCommerce", () => {
  it("checkout opens", () => {
    cy.pathlyJourney(wooCheckout);
    cy.pathlyRun(wooCheckout);
  });
});
