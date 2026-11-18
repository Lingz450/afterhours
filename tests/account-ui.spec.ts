import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [320, 768, 1440]) {
  test(`account forms remain readable and keyboard usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?online");
    await expect(
      page.getByRole("heading", { name: "Welcome back." }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Switch to create account" })
      .focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Join the table." }),
    ).toBeVisible();
    await page.getByLabel("Your name", { exact: true }).fill("A friend");
    await page
      .getByLabel("Email", { exact: true })
      .fill("friend@example.invalid");
    const password = page.locator(".account-password input");
    await password.fill("short");
    expect(
      await password.evaluate((input: HTMLInputElement) =>
        input.checkValidity(),
      ),
    ).toBe(false);
    await password.fill("a-long-private-password");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
    expect(
      await password.evaluate((input: HTMLInputElement) =>
        input.checkValidity(),
      ),
    ).toBe(true);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      audit.violations.filter((issue) =>
        ["serious", "critical"].includes(issue.impact ?? ""),
      ),
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
    await page
      .getByRole("button", { name: "Back to sign in", exact: true })
      .click();
    await page.getByRole("button", { name: "Forgot your password?" }).click();
    await expect(
      page.getByRole("heading", { name: "Let’s get you back in." }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Send reset code" }),
    ).toBeVisible();
    await expect(page.locator(".account-password")).toHaveCount(0);
    await page
      .getByRole("button", { name: "Back to sign in", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Welcome back." }),
    ).toBeVisible();
    // Decorative card light must respect motion preferences and never block controls.
    const frame = page.locator(".auth-card-art .flame-frame").first();
    await expect(frame).toHaveCSS("pointer-events", "none");
    await expect(frame.locator(".flame-edge-runner")).toHaveCSS(
      "animation-name",
      "none",
    );
  });
}
