/**
 * Browser side. Import it once in cypress/support/e2e.ts:
 *   import "@pathlyhq/cypress/support";
 * It adds cy.pathlyJourney(journey) and cy.pathlyRun(journey).
 */
import { TASK_NAME } from "./constants.js";
import type { Journey } from "./journey.js";
import { runJourneyWith } from "./runner.js";

declare const Cypress: any;
declare const cy: any;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable<Subject = any> {
      /** Marks the current test as a checkout journey for the Pathly plugin. */
      pathlyJourney(journey: Journey): Chainable<null>;
      /** Plays the steps of the journey with Cypress commands. */
      pathlyRun(journey: Journey): Chainable<Subject>;
    }
  }
}

Cypress.Commands.add("pathlyJourney", (j: Journey) =>
  cy.task(
    TASK_NAME,
    {
      spec: Cypress.spec.relative,
      title: Cypress.currentTest.titlePath,
      journey: j.toJSON(),
    },
    { log: false },
  ),
);

Cypress.Commands.add("pathlyRun", (j: Journey) => {
  runJourneyWith(cy, j);
});

export {};
