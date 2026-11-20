import { test, expect } from "@playwright/test";
import { privatePageView } from "../src/lib/analytics";

test("page views cannot include invitation, account, reset, or room information", () => {
  for (const url of [
    "https://afterhours.casa/?online=private-room-id&invite=private-invitation",
    "https://afterhours.casa/?email=person@example.invalid&token=private-reset#code",
    "https://afterhours.casa/private-room-id?online#private-fragment",
    "https://afterhours.casa/?utm_source=shared-link",
  ]) {
    const sanitized = privatePageView({ type: "pageview", url });
    expect(sanitized).toEqual({
      type: "pageview",
      url: "https://afterhours.casa/",
    });
  }
  expect(
    privatePageView({ type: "event", url: "https://afterhours.casa/" }),
  ).toBeNull();
  expect(privatePageView({ type: "pageview", url: "not-a-url" })).toBeNull();
  expect(
    privatePageView({ type: "pageview", url: "javascript:private-data" }),
  ).toBeNull();
});
