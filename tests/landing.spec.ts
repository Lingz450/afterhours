import { test, expect } from "@playwright/test";

test("landing preview changes cards and categories, and the hero card works with a keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const sample = page.getByRole("button", {
    name: "Flip the sample Truth or Dare card",
    exact: true,
  });
  await sample.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".scene-card-front .flip-card")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const preview = page.locator(".question-preview-content");
  const first = await preview.innerText();
  await page.getByRole("button", { name: "Another card", exact: true }).click();
  await expect(preview).not.toHaveText(first);
  await page
    .getByRole("button", { name: "A hard choice", exact: true })
    .click();
  await expect(page.locator(".question-preview")).toHaveClass(
    /question-rather/,
  );
  await expect(preview.locator(".preview-or")).toHaveText("or");
  await page.getByRole("button", { name: "A confession", exact: true }).click();
  await expect(preview).toContainText("Never have I ever");
  await page.getByRole("button", { name: "Deal us in", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Who's coming over?", exact: true }),
  ).toBeVisible();
});
