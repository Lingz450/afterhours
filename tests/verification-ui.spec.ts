import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function mockAuth(page: Page) {
  const attempts: Record<string, unknown>[] = [];
  await page.route("**/api/auth/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON() as Record<
      string,
      unknown
    > | null;
    let data: unknown = null;
    let status = 200;
    if (path.endsWith("sign-up/email")) {
      data = {
        user: {
          id: "ui-only",
          name: "A friend",
          email: "friend@example.invalid",
          emailVerified: false,
        },
        token: null,
      };
    } else if (
      path.endsWith("verify-email") ||
      path.endsWith("reset-password")
    ) {
      attempts.push({ path, ...body });
      if (body?.otp !== "482913") {
        status = 400;
        data = {
          code: "INVALID_OTP",
          message: "That code did not work. Try again.",
        };
      } else data = { success: true };
    } else if (path.includes("email-otp")) data = { success: true };
    await route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  });
  return attempts;
}

async function openVerification(page: Page) {
  await page.goto("/?online");
  await page.getByRole("button", { name: "Switch to create account" }).click();
  await page.getByLabel("Your name", { exact: true }).fill("A friend");
  await page
    .getByLabel("Email", { exact: true })
    .fill("friend@example.invalid");
  await page
    .getByLabel("Password", { exact: true })
    .fill("a-private-password-123");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Check your inbox." }),
  ).toBeVisible();
}

test("verification supports keyboard editing, paste, rejection and server acceptance at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const attempts = await mockAuth(page);
  await openVerification(page);
  const code = page.getByLabel("Verification code", { exact: true });
  const submit = page.getByRole("button", {
    name: "Verify email",
    exact: true,
  });
  await expect(code).toHaveAttribute("autocomplete", "one-time-code");
  await expect(submit).toBeDisabled();
  await code.pressSequentially("123456");
  await expect(code).toHaveValue("123456");
  await expect(page.getByText("Code accepted.", { exact: true })).toHaveCount(
    0,
  );
  await code.press("ArrowLeft");
  await code.press("Backspace");
  await expect(submit).toBeDisabled();
  await code.press("8");
  await expect(code).toHaveValue("123486");
  await submit.click();
  await expect(page.getByRole("alert")).toContainText("That code did not work");
  await expect(code).toHaveValue("");
  expect(attempts).toHaveLength(1);
  await code.pressSequentially("12");
  await code.press("Enter");
  expect(attempts).toHaveLength(1);
  await code.evaluate((input) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text", "482 913");
    input.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(code).toHaveValue("482913");
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await submit.click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Email verified");
  expect(attempts[1].otp).toBe("482913");
});

test("reset code accepts native autofill and only succeeds after the reset request", async ({
  page,
}) => {
  const attempts = await mockAuth(page);
  await page.goto("/?online");
  await page.getByRole("button", { name: "Forgot your password?" }).click();
  await page
    .getByLabel("Email", { exact: true })
    .fill("friend@example.invalid");
  await page
    .getByRole("button", { name: "Send reset code", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A fresh password." }),
  ).toBeVisible();
  const code = page.getByLabel("Verification code", { exact: true });
  await code.fill("482913");
  await expect(code).toHaveValue("482913");
  await code.press("ControlOrMeta+A");
  await code.pressSequentially("654321");
  await expect(code).toHaveValue("654321");
  await code.fill("482913");
  await page
    .getByLabel("New password", { exact: true })
    .fill("a-new-private-password-123");
  await page
    .getByRole("button", { name: "Save new password", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Password changed");
  expect(attempts).toHaveLength(1);
  expect(attempts[0]).toMatchObject({
    otp: "482913",
    password: "a-new-private-password-123",
  });
});
