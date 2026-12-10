import type { Journey, Step } from "./journey.js";

/** Cypress `type()` sequences for the keys of the public contract. */
const TYPE_KEYS: Record<string, string> = {
  Enter: "{enter}",
  Escape: "{esc}",
  ArrowDown: "{downArrow}",
  ArrowUp: "{upArrow}",
  Space: " ",
};

/**
 * Plays the journey steps with Cypress commands, so the same definition is
 * your test and, once created, the monitored journey. `cy` is passed in to
 * keep this file free of globals.
 */
export function runJourneyWith(cy: any, j: Journey | { steps: Step[] }): void {
  for (const step of j.steps) {
    switch (step.op) {
      case "goto":
        cy.visit(step.url);
        break;
      case "click":
        cy.get(step.selector).first().click();
        break;
      case "fill":
        cy.get(step.selector).first().clear().type(step.value, { log: !step.secret });
        break;
      case "select":
        cy.get(step.selector).first().select(step.value);
        break;
      case "press": {
        if (step.key === "Tab") {
          if (typeof cy.press !== "function") {
            throw new Error("press('Tab') needs Cypress 14.3 or later (cy.press).");
          }
          cy.press("Tab");
          break;
        }
        const target = step.selector ? cy.get(step.selector).first() : cy.focused();
        target.type(TYPE_KEYS[step.key]);
        break;
      }
      case "wait":
        cy.wait(step.ms);
        break;
      case "wait_for":
        cy.get(step.selector, step.timeoutMs ? { timeout: step.timeoutMs } : {}).first().should("be.visible");
        break;
      case "assert_text": {
        const opts = { matchCase: !step.ignoreCase };
        (step.selector ? cy.contains(step.selector, step.text, opts) : cy.contains(step.text, opts)).should(
          "be.visible",
        );
        break;
      }
      case "assert_visible":
        cy.get(step.selector).first().should("be.visible");
        break;
      case "assert_url":
        if (step.includes) cy.url().should("include", step.includes);
        if (step.path) cy.location("pathname").should("eq", step.path);
        break;
    }
  }
}
