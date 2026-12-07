import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const theme of ["dark", "light"]) {
  for (const width of [320, 768, 1024, 1440]) {
    test(`TrustCode contact is accessible and spaced at ${width}px in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript(
        (theme) => localStorage.setItem("afterhours-theme", theme),
        theme,
      );
      await page.goto("/?page=contact");
      await expect(
        page.getByRole("heading", { name: "Contact TrustCode." }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", {
          name: "hello@trustcodesystem.tech",
          exact: true,
        }),
      ).toHaveAttribute("href", "mailto:hello@trustcodesystem.tech");
      await expect(
        page.getByRole("link", { name: "+234 913 406 2773", exact: true }),
      ).toHaveAttribute("href", "tel:+2349134062773");
      const email = page.getByLabel("Your email", { exact: true });
      await email.focus();
      await expect(email).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(
        page.getByLabel("Your message", { exact: true }),
      ).toBeFocused();
      const boxes = await Promise.all([
        email.boundingBox(),
        page.getByLabel("Your message", { exact: true }).boundingBox(),
        page.getByRole("button", { name: "Send message" }).boundingBox(),
      ]);
      expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height + 12);
      expect(boxes[2]!.y).toBeGreaterThan(boxes[1]!.y + boxes[1]!.height + 12);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const audit = await new AxeBuilder({ page })
        .include(".public-info")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(audit.violations).toEqual([]);
    });
  }
}

test("contact keeps a failed message editable and confirms a successful retry", async ({
  page,
}) => {
  let attempts = 0;
  await page.route("**/api/contact", async (route) => {
    attempts++;
    expect(route.request().postDataJSON()).toEqual({
      email: "visitor@example.invalid",
      message: "Help with Afterhours",
    });
    await route.fulfill({
      status: attempts === 1 ? 503 : 200,
      contentType: "application/json",
      body: JSON.stringify(
        attempts === 1 ? { error: "Unavailable" } : { received: true },
      ),
    });
  });
  await page.goto("/?page=contact");
  await page
    .getByLabel("Your email", { exact: true })
    .fill("visitor@example.invalid");
  await page
    .getByLabel("Your message", { exact: true })
    .fill("Help with Afterhours");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("alert")).toContainText("try again");
  await expect(page.getByLabel("Your message", { exact: true })).toHaveValue(
    "Help with Afterhours",
  );
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText(
    "TrustCode support team",
  );
});
