const { journey } = require("../../../dist/index.js");

const checkout = journey("Demo checkout")
  .goto("http://localhost:8080/index.html")
  .fill("#email", "buyer@example.com")
  .click("#add")
  .assertText("Thank you")
  .assertUrl({ path: "/index.html" });

describe("shop", () => {
  it("checkout", () => {
    cy.pathlyJourney(checkout);
    cy.pathlyRun(checkout);
  });
});
