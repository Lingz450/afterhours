import { test, expect } from "@playwright/test";
import {
  companionMocked,
  companionConfigured,
} from "../server/companion/config.mjs";
test("production platform and Node flags both prohibit simulated companions", () => {
  const keys = [
    "NODE_ENV",
    "VERCEL_ENV",
    "AFTERHOURS_COMPANIONS_ENABLED",
    "AFTERHOURS_COMPANION_MOCK",
    "ANTHROPIC_API_KEY",
    "AFTERHOURS_COMPANION_BUDGET_SECRET",
    "SESSION_SECRET",
  ];
  const before = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    keys.forEach((k) => delete process.env[k]);
    process.env.AFTERHOURS_COMPANIONS_ENABLED = "true";
    process.env.AFTERHOURS_COMPANION_MOCK = "true";
    process.env.NODE_ENV = "test";
    expect(companionMocked()).toBe(true);
    expect(companionConfigured()).toBe(true);
    process.env.NODE_ENV = "production";
    expect(companionMocked()).toBe(false);
    expect(companionConfigured()).toBe(false);
    delete process.env.NODE_ENV;
    process.env.VERCEL_ENV = "production";
    expect(companionMocked()).toBe(false);
    expect(companionConfigured()).toBe(false);
    process.env.ANTHROPIC_API_KEY = "unit-test-placeholder";
    expect(companionConfigured()).toBe(false);
    process.env.AFTERHOURS_COMPANION_BUDGET_SECRET = "unit-test-budget-secret";
    expect(companionConfigured()).toBe(true);
  } finally {
    for (const k of keys) {
      if (before[k] === undefined) delete process.env[k];
      else process.env[k] = before[k];
    }
  }
});
