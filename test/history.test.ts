import { describe, expect, it } from "vitest";
import { ACCOUNTS, buildTree, generateMetrics } from "../src/worker/providers/mock";
import { findResolvedIssues } from "../src/worker/rules/history";
import { evaluateDetailed } from "../src/worker/rules/rules";
import { contextFromProviderData } from "../src/worker/rules/context";
import { addDays } from "../src/worker/lib/dates";
import type { Platform } from "../src/worker/providers/types";

const TODAY = "2026-12-03";
function data(platform: Platform, externalId: string) {
  const acct = ACCOUNTS[platform].find((a) => a.externalId === externalId)!;
  const tree = buildTree(platform, externalId);
  const rows = generateMetrics(platform, externalId, { start: addDays(TODAY, -89), end: TODAY }, new Date(`${TODAY}T12:00:00Z`));
  return { account: { id: externalId, platform, currency: acct.currency }, today: TODAY, entities: tree.entities, rows, ads: tree.ads };
}

describe("resolved history", () => {
  it("finds the recovered Meta CPA spike, and not the low-CTR card that became fatigue", () => {
    const d = data("meta", "act_1000000001");
    const resolved = findResolvedIssues(d);
    const spikeGroup = d.ads.find((a) => a.anomaly === "recovered_cpa_spike")!.adGroupExternalId;
    const fatigueAd = d.ads.find((a) => a.anomaly === "fatigue")!.externalId;
    expect(resolved.map((r) => [r.finding.ruleId, r.finding.entityId])).toContainEqual(["cpa_spike", spikeGroup]);
    expect(resolved.some((r) => r.finding.entityId === fatigueAd)).toBe(false);
    const spike = resolved.find((r) => r.finding.entityId === spikeGroup)!;
    expect(spike.clearedOn > spike.lastFlagged).toBe(true);
    expect(spike.clearedOn <= TODAY).toBe(true);
  });

  it("finds the recovered Google zero-conversion ad group", () => {
    const d = data("google", "1234567890");
    const group = d.ads.find((a) => a.anomaly === "recovered_no_conversions")!.adGroupExternalId;
    expect(findResolvedIssues(d).map((r) => [r.finding.ruleId, r.finding.entityId])).toContainEqual(["wasted_spend", group]);
  });

  it("never reports an issue that is still open today", () => {
    for (const [p, id] of [["meta", "act_1000000001"], ["meta", "act_1000000002"], ["google", "1234567890"], ["google", "1234567891"]] as const) {
      const d = data(p, id);
      const { findings, superseded } = evaluateDetailed(contextFromProviderData(d));
      const live = new Set([...findings, ...superseded].map((f) => `${f.ruleId}:${f.entityId}`));
      for (const r of findResolvedIssues(d)) expect(live.has(`${r.finding.ruleId}:${r.finding.entityId}`)).toBe(false);
    }
  });

  it("marks low CTR as superseded (not cleared) when the ad is fatigued", () => {
    const d = data("meta", "act_1000000001");
    const { superseded } = evaluateDetailed(contextFromProviderData(d));
    const fatigueAd = d.ads.find((a) => a.anomaly === "fatigue")!.externalId;
    expect(superseded.map((f) => [f.ruleId, f.entityId])).toContainEqual(["low_ctr", fatigueAd]);
  });
});
