# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-10

### Added

- Cypress plugin `@pathlyhq/cypress/plugin`: local summary of the run and of the declared checkout journeys, with a link to the free Pathly audit.
- `journey()` builder and the `cy.pathlyRun(journey)` and `cy.pathlyJourney(journey)` commands (`@pathlyhq/cypress/support`).
- With `PATHLY_API_KEY` and `PATHLY_CREATE_SCENARIOS=1`, passing journeys that do not exist yet are created as browser scenarios through the public `POST /v1/scenarios` endpoint.

[Unreleased]: https://github.com/Pathlyhq/pathly-cypress/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Pathlyhq/pathly-cypress/releases/tag/v0.1.0
