# SBFHERO frontend

This repository contains the React web application for [SBFHERO](https://sbfhero.com), a Singapore HDB Sale of Balance Flats analytics dashboard.

- [Application README](app/README.md): architecture, setup, authentication, dashboard, payments, data contracts and deployment.
- [Core user journey E2E guide](app/e2e/README.md): isolated integration tests, coverage and merge gate.
- [Data pipeline and Firebase backend](https://github.com/kingyx3/sbf): companion repository (access required).

## Quick start

Use Node.js 22 and npm:

```bash
cd app
npm ci
npm start
```

The app runs at http://localhost:3000. The normal development build uses the shared development Firebase project; use the isolated E2E configuration for tests that exercise authentication, entitlements and checkout without live services. See the [application guide](app/README.md).

Feature work normally targets `develop`; `main` is the production deployment branch. Read the deployment and testing notes before opening a PR.
