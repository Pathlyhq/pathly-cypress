const { setupPathly } = require("../dist/plugin.js");

module.exports = {
  video: false,
  screenshotOnRunFailure: false,
  e2e: {
    supportFile: "cypress/support/e2e.js",
    specPattern: "cypress/e2e/**/*.cy.js",
    setupNodeEvents(on, config) {
      return setupPathly(on, config);
    },
  },
};
