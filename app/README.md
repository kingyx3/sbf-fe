# SBFHERO web application

The SBFHERO web app provides a sign-in and purchase experience, an exercise-specific HDB Sale of Balance Flats dashboard and administrative screens. Supply and demand data, authentication, payment and entitlements are provided by Firebase services and the [companion backend/data repository](https://github.com/kingyx3/sbf).

## Technology and local development

React 19, JavaScript, Create React App (react-scripts), React Router, Tailwind CSS, TanStack Query/Table, Firebase SDK, Dexie IndexedDB, Leaflet and chart libraries. See [package.json](package.json) for current versions.

Use Node.js **22** to match CI:

```bash
cd app
npm ci
npm start
```

Open http://localhost:3000. The default non-production configuration uses DEV Firebase. Do not use real customer data, payments or credentials for development tests.

| Script | Purpose |
| --- | --- |
| `npm start` | Local development server |
| `npm test` | Jest/React Testing Library watch mode |
| `npm test -- --watchAll=false --runInBand` | Run regression suite once |
| `npm run lint` | ESLint on src |
| `npm run build` | Build static application into build/ |

On a code change, run the relevant tests and build, then check mobile/desktop and light/dark modes. The E2E suite below is the preferred isolated test for core flows.

## Application layout

| Path (under src/) | Responsibility |
| --- | --- |
| [App.js](src/App.js) | Route table, shared app layout, auth and lazy screens |
| [screens/LoginScreen.js](src/screens/LoginScreen.js), [screens/landing/](src/screens/landing/) | Public landing, email-link sign-in and Google OAuth |
| [screens/HomeScreen/](src/screens/HomeScreen/) | Access model, purchase options, checkout guard, pending/released dashboards and upsell |
| [components/dashboard/](src/components/dashboard/) | Filters, table, map, demand/supply, valuation/ROI, lease and completion views |
| [hooks/](src/hooks/) | Auth, access snapshot, catalog, supply, demand and network state |
| [config/](src/config/) | Environment selection, Firebase SDK/App Check, query configuration and test fixture |
| [utils/](src/utils/) | IndexedDB, data normalization, auth/login and admin utilities |
| [screens/AdminDashboard.js](src/screens/AdminDashboard.js), [components/admin_dashboard/](src/components/admin_dashboard/) | Admin users, events, payments and analytics |
| [components/ui.js](src/components/ui.js), [index.css](src/index.css), [tailwind.config.js](tailwind.config.js) | Shared design primitives, theme, styling and reusable UI |

Routes: `/` login/landing, `/home` authenticated home/purchase/dashboard, `/business` admin-only, `/payment-success` and `/payment-failure` authenticated payment callbacks. Public policy/contact routes are `/privacy-policy`, `/terms-of-service` and `/contact`.

## Data, checkout and entitlement contracts

- Firebase Auth supports email-link and Google OAuth login. Admin authorization uses custom claims. Client route guards are not a substitute for server/rule enforcement.
- `useListSBFCodes` reads the exercise catalog from Firestore `system/config.sbfCodes` (name and preOrder metadata, cached locally). Catalog metadata does not grant access.
- `useDashboardAccess` observes the signed-in user's access records. [accessModel.js](src/screens/HomeScreen/accessModel.js) derives released, pending, unlimited and available codes. Pre-orders must not expose unreleased supply; Unlimited covers released dashboards. Exercise code changes or entitlement revocation must clear stale dashboard/purchase selections.
- The checkout callable takes `{email, productCodes}` and returns `{url}` for Stripe. The verified paid backend webhook grants access; a success redirect alone does not. Plan configuration lives in [envConfig.js](src/config/envConfig.js); coordinate product codes and prices with the backend before release. A bundle must retain all configured codes even if a future exercise is missing from the cached catalog.
- `useFetchCSV` is a legacy name: it calls Firebase `getJsonFile({sbfCode})` and consumes `{data: rows}`. Its query key includes the user, current access-record count and selected exercise. Dexie caches by user + exercise; never expose another account's data.
- `useGetDemand` queries the latest `demand` document for the selected exercise code. Missing demand should not hide the available supply dashboard.
- Preserve the supply schema's snake_case field names, explicit nulls, physical units and SBF codes (e.g. Feb2026). Resale value and ROI are modeled estimates, not promises. Check dashboard filters/table/map/charts when changing the contract.

## Isolated core user journey tests

See [e2e/README.md](e2e/README.md) for full coverage and CI branch protection guidance. Run with Node 22 and Java 21, from the repository root:

```bash
cd app
npm ci
npm test -- --watchAll=false --runInBand
npm install --prefix e2e
(cd e2e && npx playwright install chromium)
REACT_APP_NODE_ENV=development REACT_APP_TEST_MODE=false REACT_APP_E2E_EMULATORS=true npm run build
(cd e2e && npm run test:local)
```

The emulator build uses real app routes and disposable local Auth, Firestore and Realtime Database. The Stripe and supply-data callable HTTP boundaries are mocked. Tests run in desktop and mobile Chromium and cover account access, purchase plans, retry, entitlement changes, dashboard filters and empty/recovery states. They are not live Stripe, actual webhook, production rules or App Check tests.

The test fixture flag `REACT_APP_TEST_MODE=true` bypasses ordinary authentication and access with demo data; do not use it to verify the normal core flow. Never deploy an E2E emulator build.

## Environments and CI/CD

| Configuration | Firebase project | Host |
| --- | --- | --- |
| DEV (default) | sbfhero-dev | https://sbfhero-dev.web.app |
| PROD (`REACT_APP_NODE_ENV=production`) | sbfhero-92c25 | https://sbfhero.com |
| Isolated E2E | demo-sbfhero-e2e | localhost only |

The custom `REACT_APP_NODE_ENV` variable selects the environment; it is not the same as the value that react-scripts uses for NODE_ENV. Keep credentials and customer information out of code, docs and logs.

- [Core user journey](../.github/workflows/core_user_journey.yml) runs unit tests plus local-emulator browser tests on PRs to develop/main and merge groups. The required check is named **Core user journey (required)**; the repository's branch rules must actually require it.
- [Hosting deployment](../.github/workflows/deploy_firebase_hosting.yml) builds/deploys main to PROD and matched non-main events (including relevant PRs to develop) to shared DEV Hosting. A documentation-only change under app/ may also trigger it due to the paths filter. Do not deploy or promote branches unintentionally.
- Firebase Hosting serves build/ and rewrites SPA routes to index.html. See [firebase.json](firebase.json).

## Contributing

Start from develop and create a focused PR. Use existing shared UI primitives and dark/responsive styles. Test protected routes, pending states, cache isolation, error/empty cases, and any changed cross-repo contracts. Report tests actually run and investigate failures before merging.

For UI issues use [sbf-fe issues](https://github.com/kingyx3/sbf-fe/issues).
