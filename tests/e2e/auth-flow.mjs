// End-to-end check of account creation, onboarding, sign-out and sign-in
// against a running app wired to a Neon *development* branch.
//
//   E2E_BASE_URL=http://localhost:8080 node tests/e2e/auth-flow.mjs
//
// The Neon branch must allow sign-up without email verification (dev only).
// Creates a throwaway user and organization named e2e-<timestamp>. Never point
// this at production.
import { chromium } from "playwright";

const base = process.env.E2E_BASE_URL;
if (!base) {
  console.error("Set E2E_BASE_URL to the app URL (a Neon dev branch deployment).");
  process.exit(2);
}

const stamp = Date.now();
const email = `e2e-${stamp}@example.com`;
const password = `E2e-${stamp}-pw!`;
const results = [];
const check = (name, ok) => {
  results.push(`${ok ? "ok" : "FAIL"} - ${name}`);
  if (!ok) process.exitCode = 1;
};

const browser = await chromium.launch();
const page = await browser.newPage();
try {
  // Account creation
  await page.goto(`${base}/auth`);
  await page.getByRole("button", { name: "Create a workspace" }).click();
  await page.getByLabel("Your name").fill("E2E Owner");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL(/\/onboarding/, { timeout: 20000 });
  check("sign-up lands on onboarding", page.url().includes("/onboarding"));

  // Organization creation (create_organization RPC through the Data API)
  await page.getByLabel("Agency name").fill(`e2e-${stamp} Travels`);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  check("onboarding creates the workspace", page.url().includes("/dashboard"));

  // Sign out, then protected pages redirect to sign-in
  await page.getByText("Sign out").click();
  await page.goto(`${base}/dashboard`);
  await page.waitForURL(/\/auth/, { timeout: 20000 });
  check("signed-out user is sent to /auth", page.url().includes("/auth"));

  // Wrong password is refused
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(`${password}-wrong`);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForTimeout(2000);
  check("wrong password stays on /auth", page.url().includes("/auth"));

  // Sign in
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  check("sign-in reaches the dashboard", page.url().includes("/dashboard"));

  // Password reset request shows the neutral confirmation
  await page.getByText("Sign out").click();
  await page.goto(`${base}/auth`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Forgot password?" }).click();
  check(
    "password reset request is confirmed",
    await page
      .getByText("If an account exists for this email")
      .isVisible({ timeout: 10000 })
      .catch(() => false),
  );
} catch (error) {
  check(`unexpected error: ${error instanceof Error ? error.message : String(error)}`, false);
} finally {
  await browser.close();
  console.log(results.join("\n"));
}
