import { test, expect } from "@playwright/test";

test("saved system cards use current wording while personal cards keep their own text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const legacyText =
    "How soon do you prefer to discuss sexual compatibility with someone you are dating?";
  await page.addInitScript(
    ({ legacyText }) => {
      localStorage.setItem(
        "afterhours:v1:favorites",
        JSON.stringify([
          {
            id: "adult-0-6",
            kind: "truth",
            heat: "afterdark",
            text: legacyText,
            adult: true,
          },
          {
            id: "adult-4-31",
            kind: "rather",
            heat: "afterdark",
            text: "Would you rather…",
            options: [
              "Know whether your sexual expectations match before dating",
              "Discover them through patient, honest conversations",
            ],
            adult: true,
          },
          {
            id: "custom-keep-my-words",
            kind: "truth",
            heat: "bold",
            text: "My own card, in my own words.",
            custom: true,
          },
        ]),
      );
    },
    { legacyText },
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Your cards", exact: true }).click();
  const shelf = page.getByRole("dialog");
  await expect(shelf).toContainText(
    "How soon do you talk about what you both want from sex?",
  );
  await expect(shelf).not.toContainText(legacyText);
  await expect(shelf).toContainText(
    "Talk about what you like in bed before dating",
  );
  await expect(shelf).toContainText("Get to know each other's likes slowly");
  await expect(shelf).toContainText("My own card, in my own words.");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("afterhours:v1:favorites")!),
  );
  expect(saved.map((card: { id: string }) => card.id)).toEqual([
    "adult-0-6",
    "adult-4-31",
    "custom-keep-my-words",
  ]);
  expect(saved[2]).toMatchObject({
    custom: true,
    text: "My own card, in my own words.",
  });
});

test("landing sample changes questions, keeps the demo honest, and the hero card works with a keyboard", async ({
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
  const preview = page.locator(".sample-options");
  const first = await preview.innerText();
  await page
    .getByRole("button", { name: "Try another example", exact: true })
    .click();
  await expect(preview).not.toHaveText(first);
  await expect(
    page.getByText("This is a solo example.", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Invite someone for the real thing →",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
});
