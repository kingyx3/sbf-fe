# Core user journey E2E gate

This suite uses the **real built React app and normal routing**, not the existing testMode which bypasses authentication and grants unlimited access. Firebase Auth, Firestore, and Realtime Database run in disposable local emulators under demo-sbfhero-e2e. Stripe checkout and supply-data callables are intercepted at the Firebase Functions HTTP boundary; there are no live payments, emails, or production data writes. The browser blocks external requests.

## Local execution (Node 22, Java 21)

From the repository root:

```bash
cd app
npm ci
npm install --prefix e2e
(cd e2e && npx playwright install chromium)
REACT_APP_NODE_ENV=development REACT_APP_TEST_MODE=false REACT_APP_E2E_EMULATORS=true npm run build
(cd e2e && npm run test:local)
```

For Windows PowerShell, set the three environment variables using $env:NAME="value" before npm run build, then cd e2e and npm run test:local. Never deploy the emulator build. The emulator switch is opt-in, development-only and localhost-only; normal deployment workflows do not set it.

## Coverage

The frontend regression suite also tests the pure access model and purchase component using Jest/React Testing Library. The browser suite covers:

- Guests cannot access the dashboard, admin page or payment callbacks; invalid email is rejected.
- Real emulator email-link login, session persistence, non-admin redirect and logout.
- Single, bundle and unlimited selection, initial disabled CTA, switching plans, exact callable payload.
- Bundle survives missing pre-order and empty dashboard catalog.
- Checkout errors, loading/duplicate-submit prevention, retry and cancellation.
- Successful payment return, simulated entitlement grant, released dashboard loading, pre-order exclusion, filter controls, reload.
- Unlimited access opens the latest released dashboard without upsell.
- A pre-order-only entitlement shows pending access instead of an infinite loading state.
- Live entitlement revocation clears the paid dashboard without a reload.
- A settled empty supply dataset displays a recovery state rather than a blank dashboard.
- The landing page encourages sign-up and keeps plan pricing behind authentication.
- Every scenario runs on desktop and mobile Chromium.

## Required merge gate configuration (verify once and after rule changes)

The workflow runs on every PR into develop and main (no path exclusions) and on merge queues. **A workflow alone cannot block merging.** After the check appears on the PR, a repository administrator must configure the branch rule:

1. Open https://github.com/kingyx3/sbf-fe/settings/branches or https://github.com/kingyx3/sbf-fe/settings/rules.
2. Create or update a rule targeting develop (and optionally a separate rule for main).
3. Require a pull request before merging and require status checks to pass.
4. Require the exact check **Core user journey (required)** from GitHub Actions. Require branches to be up to date before merging.
5. Prevent bypass (including administrators, if appropriate) and direct pushes. Save.
6. Verify a failing E2E check blocks merge. Do not make this check optional or use continue-on-error.

The integration test verifies the UI and callable contract, not the live Stripe service, Firebase App Check, Google OAuth, production security rules, or the actual payment webhook implementation in kingyx3/sbf. Those need separate backend/emulator contract and staging tests. Add regression tests for new critical paths before merging.

The Actions report contains screenshots and traces on failure. Run the suite locally before opening a PR; investigate failures rather than blindly retrying.
