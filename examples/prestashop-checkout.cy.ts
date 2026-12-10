import { journey } from "@pathlyhq/cypress";

// PrestaShop 1.7 / 8 classic theme. Stops on the order page: no order is placed.
const prestaCheckout = journey("PrestaShop - add to cart and reach order", { severity: "critical" })
  .goto("https://shop.example.com/en/home/1-your-product.html")
  .click("button.add-to-cart")
  .waitFor("#blockcart-modal")
  .click("#blockcart-modal a.btn-primary")
  .click(".cart-detailed-actions a.btn-primary")
  .assertUrl({ includes: "/order" })
  .assertVisible("#checkout-personal-information-step");

describe("PrestaShop", () => {
  it("order page opens", () => {
    cy.pathlyJourney(prestaCheckout);
    cy.pathlyRun(prestaCheckout);
  });
});
