const { test, expect } = require("@playwright/test");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const PROJECT = "demo-sbfhero-e2e";
const ORIGIN = "http://127.0.0.1:4173";
const DOCUMENTS = "http://127.0.0.1:8080/v1/projects/" + PROJECT + "/databases/(default)/documents";
const OOB = "http://127.0.0.1:9099/emulator/v1/projects/" + PROJECT + "/oobCodes";

// The emulator catalog is the source of the offers, not the application build.
const single = ["Feb2026"];
const bundle = ["Feb2026", "Feb2027"];
const unlimited = ["Unlimited"];
const pastCode = "Jul2025";
const catalog = [
  { name: single[0], preOrder: false },
  { name: bundle[1], preOrder: true },
  { name: pastCode, preOrder: false },
];

const configSource = fs.readFileSync(path.join(__dirname, "../../src/config/envConfig.js"), "utf8");
const source = fs.readFileSync(path.join(__dirname, "../../src/config/testData.js"), "utf8");
const fixture = JSON.parse(source.slice(source.indexOf("["), source.lastIndexOf("]") + 1));
const sample = fixture.filter(row => row.sbfCode === pastCode).slice(0, 40);
if (!sample.length) throw new Error("Expected sample dashboard rows");

async function writeDoc(request, document, fields) {
  const response = await request.patch(DOCUMENTS + "/" + document, {
    headers: { Authorization: "Bearer owner" },
    data: { fields },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
}
async function seedCatalog(request, entries = catalog, offers = null) {
  await writeDoc(request, "system/config", {
    sbfCodes: {
      arrayValue: { values: entries.map(({ name, preOrder }) => ({
        mapValue: { fields: { name: { stringValue: name }, preOrder: { booleanValue: preOrder } } },
      })) },
    },
    ...(offers ? { salesOffers: { mapValue: { fields: {
      current: { stringValue: offers.current },
      next: { stringValue: offers.next },
      prices: { mapValue: { fields: Object.fromEntries(
        Object.entries(offers.prices).map(([key, value]) => [key, { integerValue: String(value) }])
      ) } },
    } } } } : {}),
  });
}
async function grant(request, uid, codes) {
  for (const code of codes) {
    await writeDoc(request, "access/" + uid + "-" + code, {
      userId: { stringValue: uid },
      sbfCode: { stringValue: code },
    });
  }
}

// Block external services, including real Firebase/Stripe endpoints and map
// tiles. The app still makes genuine auth and Firestore SDK calls locally.
test.beforeEach(async ({ page, request }) => {
  await seedCatalog(request);
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (["127.0.0.1", "localhost"].includes(url.hostname)) {
      if (url.port === "5001") {
        // Callables must be explicitly stubbed per test; never contact Stripe.
        return route.abort();
      }
      return route.continue();
    }
    return route.abort();
  });
});

async function login(page, request, email = "e2e-" + randomUUID() + "@example.com") {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Join SBFHERO Today" })).toBeVisible();
  await page.getByRole("textbox", { name: "Email address" }).fill(email);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByText(/check your inbox/i)).toBeVisible();
  await expect(page.locator('form button[type="submit"]')).toBeDisabled();
  let code;
  await expect.poll(async () => {
    const response = await request.get(OOB);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    code = body.oobCodes.find(item => item.email === email)?.oobCode;
    return code || "";
  }).not.toBe("");
  const authResponse = page.waitForResponse(r =>
    r.url().includes("accounts:signInWithEmailLink") && r.request().method() === "POST"
  );
  // Complete the real Firebase email-link flow using the emulator-generated code.
  await page.goto("/?mode=signIn&apiKey=fake-api-key&oobCode=" + encodeURIComponent(code));
  const response = await authResponse;
  expect(response.ok(), await response.text()).toBeTruthy();
  const { localId } = await response.json();
  expect(localId).toBeTruthy();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { name: "SBF Dashboard Access" })).toBeVisible();
  return { uid: localId, email };
}

function plan(page, name) {
  return page.getByRole("heading", { name, exact: true });
}
function checkoutButton(page) {
  return page.getByRole("button", { name: /^(Buy |Get Lifetime Access|Processing)/ });
}
async function mockCallable(page, name, handler) {
  await page.route("http://127.0.0.1:5001/" + PROJECT + "/asia-southeast1/" + name, async route => {
    const headers = {
      "access-control-allow-origin": ORIGIN,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, content-type, x-firebase-appcheck, x-firebase-instance-id-token",
    };
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    const reply = await handler(route.request().postDataJSON().data);
    await route.fulfill({ headers, status: reply.status || 200, json: reply.body });
  });
}
async function mockSupply(page, requests) {
  await mockCallable(page, "getJsonFile", ({ sbfCode }) => {
    requests.push(sbfCode);
    return { body: { result: { data: sample.map(row => ({ ...row, sbfCode })) } } };
  });
}
async function showFilters(page, testInfo) {
  if (testInfo.project.name.startsWith("mobile")) {
    const trigger = page.getByRole("button", { name: "Filters", exact: true });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Filters", exact: true })).toBeVisible();
    return dialog;
  }
  await expect(page.getByRole("heading", { name: "Filters", exact: true })).toBeVisible();
  return page;
}

test("guest cannot enter protected home or payment routes; invalid email is rejected", async ({ page }) => {
  for (const url of ["/home", "/business", "/payment-success", "/payment-failure"]) {
    await page.goto(url);
    await expect(page).toHaveURL(ORIGIN + "/");
    await expect(page.getByRole("heading", { name: "Join SBFHERO Today" })).toBeVisible();
  }
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByText(/Please enter a valid email address/)).toBeVisible();
});

test("email link signs in, reload retains session, non-admin is redirected, sign-out locks home", async ({ page, request }) => {
  await login(page, request);
  await page.reload();
  await expect(page.getByRole("heading", { name: "SBF Dashboard Access" })).toBeVisible();
  await page.goto("/business");
  await expect(page).toHaveURL(/\/home$/);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(ORIGIN + "/");
  await page.goto("/home");
  await expect(page).toHaveURL(ORIGIN + "/");
});

for (const [name, codes, label] of [
  ["Single", single, /^Buy /],
  ["Bundle", bundle, /^Buy Bundle/],
  ["Unlimited", unlimited, /^Get Lifetime Access/],
]) {
  test(name + " selects the correct plan and sends exact checkout payload", async ({ page, request }) => {
    const { email } = await login(page, request);
    await expect(checkoutButton(page)).toBeDisabled();
    const requests = [];
    await mockCallable(page, "createCheckoutSession", data => {
      requests.push(data);
      return { body: { result: { url: ORIGIN + "/payment-failure" } } };
    });
    // Exercise changing the choice, not just the first selection.
    await plan(page, name === "Bundle" ? "Unlimited" : "Bundle").click();
    await expect(checkoutButton(page)).toBeEnabled();
    await plan(page, name).click();
    await expect(page.getByRole("button", { name: label })).toBeEnabled();
    await checkoutButton(page).click();
    await expect(page.getByRole("heading", { name: /Payment Failed/ })).toBeVisible();
    expect(requests).toEqual([{ email, productCodes: codes }]);
    await page.getByRole("button", { name: "Back to Home" }).click();
    await expect(page.getByRole("heading", { name: "SBF Dashboard Access" })).toBeVisible();
  });
}

test("missing future exercise cannot be sold as a bundle", async ({ page, request }) => {
  await seedCatalog(request, [catalog[0]]);
  await login(page, request);
  await expect(plan(page, "Single")).toBeVisible();
  await expect(plan(page, "Bundle")).toHaveCount(0);
});

test("exercise rollover updates the live offers and clears the old cart", async ({ page, request }) => {
  await login(page, request);
  await plan(page, "Bundle").click();
  await expect(checkoutButton(page)).toBeEnabled();
  await seedCatalog(request, [
    { name: "Feb2026", preOrder: false },
    { name: "Feb2027", preOrder: false },
    { name: "Feb2028", preOrder: true },
  ], { current: "Feb2027", next: "Feb2028", prices: { single: 2000, bundle: 2490, unlimited: 4990 } });
  await expect(page.getByText("Feb2027 + Feb2028 (Pre-order)")).toBeVisible();
  await expect(checkoutButton(page)).toBeDisabled();
  await plan(page, "Bundle").click();
  const requests = [];
  await mockCallable(page, "createCheckoutSession", data => {
    requests.push(data);
    return { body: { result: { url: ORIGIN + "/payment-failure" } } };
  });
  await checkoutButton(page).click();
  await expect(page.getByRole("heading", { name: /Payment Failed/ })).toBeVisible();
  expect(requests[0].productCodes).toEqual(["Feb2027", "Feb2028"]);
});

test("checkout errors keep bundle selected, allow retry and prevent duplicate submission", async ({ page, request }) => {
  await login(page, request);
  const requests = [];
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await mockCallable(page, "createCheckoutSession", async data => {
    requests.push(data);
    if (requests.length === 1) {
      await pending;
      return { status: 500, body: { error: { status: "INTERNAL", message: "Simulated checkout error" } } };
    }
    return { body: { result: { url: ORIGIN + "/payment-failure" } } };
  });
  await plan(page, "Bundle").click();
  await checkoutButton(page).click();
  try {
    await expect(page.getByRole("button", { name: /Processing/ })).toBeDisabled();
    await expect.poll(() => requests.length).toBe(1);
    const dialog = page.waitForEvent("dialog");
    release();
    const alert = await dialog;
    expect(alert.message()).toMatch(/Payment failed/);
    await alert.accept();
    await expect(page.getByRole("button", { name: /^Buy Bundle/ })).toBeEnabled();
    await checkoutButton(page).click();
    await expect(page.getByRole("heading", { name: /Payment Failed/ })).toBeVisible();
    expect(requests.map(data => data.productCodes)).toEqual([bundle, bundle]);
  } finally {
    release();
  }
});

test("successful bundle payment returns to a paid dashboard and pre-order stays inaccessible", async ({ page, request }, testInfo) => {
  const { uid, email } = await login(page, request);
  const dataRequests = [];
  await mockSupply(page, dataRequests);
  await mockCallable(page, "createCheckoutSession", async data => {
    expect(data).toEqual({ email, productCodes: bundle });
    // Simulate the verified payment webhook writing both entitlements.
    await grant(request, uid, bundle);
    return { body: { result: { url: ORIGIN + "/payment-success" } } };
  });
  await plan(page, "Bundle").click();
  await checkoutButton(page).click();
  await expect(page.getByRole("heading", { name: /Payment Successful/ })).toBeVisible();
  await page.getByRole("button", { name: "Go to Dashboard" }).click();
  await expect(page.getByRole("heading", { name: /Investment Analysis/ })).toBeVisible({ timeout: 45000 });
  expect(dataRequests).toContain(single[0]);
  expect(dataRequests).not.toContain(bundle[1]);
  await expect(page.getByRole("heading", { name: "SBF Dashboard Access" })).toHaveCount(0);
  const filters = await showFilters(page, testInfo);
  await filters.getByRole("button", { name: "Clear Filters" }).click();
  if (testInfo.project.name.startsWith("mobile")) {
    await filters.getByRole("button", { name: "Apply Filters" }).click();
    await expect(filters).toBeHidden();
    await expect(page.getByRole("button", { name: "Filters", exact: true })).toHaveAttribute("aria-expanded", "false");
  }
  await expect(page.getByRole("heading", { name: "Location Map" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /Investment Analysis/ })).toBeVisible({ timeout: 45000 });
});

test("unlimited entitlement opens the latest released dashboard without an upsell", async ({ page, request }) => {
  const { uid } = await login(page, request);
  const dataRequests = [];
  await mockSupply(page, dataRequests);
  await grant(request, uid, ["Unlimited"]);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Investment Analysis/ })).toBeVisible({ timeout: 45000 });
  expect(dataRequests).toContain(single[0]);
  expect(dataRequests).not.toContain(bundle[1]);
  await expect(page.getByRole("heading", { name: "Unlock another dashboard" })).toHaveCount(0);
});

test("pre-order-only buyers see pending access instead of an infinite spinner", async ({ page, request }) => {
  const { uid } = await login(page, request);
  await grant(request, uid, [bundle[1]]);
  await expect(page.getByRole("heading", { name: "No released dashboards yet" })).toBeVisible();
  await expect(page.getByText("Pending: " + bundle[1])).toBeVisible();
  await expect(page.getByRole("heading", { name: /Investment Analysis/ })).toHaveCount(0);
  const select = page.getByRole("combobox");
  await expect(select.locator("option", { hasText: bundle[1] })).toHaveCount(0);
});

test("live entitlement revocation clears the paid dashboard without reloading", async ({ page, request }) => {
  const { uid } = await login(page, request);
  const dataRequests = [];
  await mockSupply(page, dataRequests);
  await grant(request, uid, [single[0]]);
  await expect(page.getByRole("heading", { name: /Investment Analysis/ })).toBeVisible({ timeout: 45000 });
  const revoked = await request.delete(DOCUMENTS + "/access/" + uid + "-" + single[0], {
    headers: { Authorization: "Bearer owner" },
  });
  expect(revoked.ok(), await revoked.text()).toBeTruthy();
  await expect(page.getByRole("heading", { name: "SBF Dashboard Access" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Investment Analysis/ })).toHaveCount(0);
});

test("settled empty supply data has a recovery state rather than a blank dashboard", async ({ page, request }) => {
  const { uid } = await login(page, request);
  await mockCallable(page, "getJsonFile", () => ({ body: { result: { data: [] } } }));
  await grant(request, uid, [single[0]]);
  await expect(page.getByRole("heading", { name: "No units available for this launch" })).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole("button", { name: "Refresh data" })).toBeEnabled();
});

test("landing page encourages sign-up and keeps plan pricing behind authentication", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Master Singapore.s SBF Market/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Join SBFHERO Today", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email address" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Continue with Email/ })).toBeVisible();
  await expect(page.getByText(/Historical sample from Jul 2025/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /pricing|single launch|two-launch bundle|lifetime access/i })).toHaveCount(0);
  for (const key of ["singleDashboardPrice", "bundleDashboardPrice", "unlimitedDashboardPrice"]) {
    const match = configSource.match(new RegExp(key + ':\\s*"([^"]+)"'));
    expect(match).not.toBeNull();
    const amount = Number(match[1]);
    for (const digits of [0, 2]) {
      const price = new Intl.NumberFormat("en-SG", { style: "currency", currency: "SGD", currencyDisplay: "narrowSymbol", minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(amount);
      await expect(page.getByText(price, { exact: true })).toHaveCount(0);
    }
  }
  await page.getByRole("link", { name: "Join SBFHERO", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Join SBFHERO Today", exact: true })).toBeInViewport();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await testInfo.attach("landing-page", { body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

