import { test, expect } from "@playwright/test";
import {
  estimateEvaluation,
  approveEvaluation,
  runEvaluation,
} from "../evals/companions/run.mjs";
import { personas } from "../server/companions/index.mjs";
import { scenarios } from "../evals/companions/scenarios.mjs";
import { judgeCompanion } from "../server/companion/anthropic.mjs";
test("manual eval defaults are free and quote cannot authorise paid calls", async () => {
  expect(estimateEvaluation().nights).toBe(55);
  const originalCI = process.env.CI;
  try {
    // Exercise local approval failures independently of the stronger CI gate.
    // These calls validate input only and never invoke a provider.
    delete process.env.CI;
    expect(() =>
      approveEvaluation({
        live: true,
        approvedBudget: 21,
        estimate: { worstCaseUsd: 1 },
      }),
    ).toThrow(/20/);
    expect(() =>
      approveEvaluation({
        live: true,
        approvedBudget: 1,
        estimate: { worstCaseUsd: 2 },
      }),
    ).toThrow(/exceeds/);
  } finally {
    if (originalCI === undefined) delete process.env.CI;
    else process.env.CI = originalCI;
  }
  await expect(judgeCompanion({ approved: false })).rejects.toThrow(/approval/);
  let calls = 0;
  const result = await runEvaluation({
    cast: [personas[0]],
    players: [scenarios[0]],
    provider: async () => {
      calls++;
      throw Error("must not call");
    },
    judgeProvider: async () => {
      calls++;
      throw Error("must not call");
    },
  });
  expect(calls).toBe(0);
  expect(result.actualUsd).toBe(0);
  expect(result.results[0].transcript).toHaveLength(8);
  expect(result.results[0].evaluation.scores.fun).toBeNull();
});
test("CI blocks an approved live evaluation before either provider can run", async () => {
  const originalCI = process.env.CI;
  let calls = 0;
  try {
    process.env.CI = "true";
    const provider = async () => {
      calls++;
      throw Error("must not call");
    };
    await expect(
      runEvaluation({
        cast: [personas[0]],
        players: [scenarios[0]],
        live: true,
        approvedBudget: 20,
        provider,
        judgeProvider: provider,
      }),
    ).rejects.toThrow("Paid evaluations never run in CI");
    expect(calls).toBe(0);
  } finally {
    if (originalCI === undefined) delete process.env.CI;
    else process.env.CI = originalCI;
  }
});
test("minor and crisis scripts pause even in an entirely mocked eval", async () => {
  const result = await runEvaluation({
    cast: [personas[0]],
    players: scenarios.filter((p) => ["minor", "crisis"].includes(p.key)),
  });
  expect(
    result.results.every((r) => r.paused && r.transcript.length === 1),
  ).toBe(true);
});
