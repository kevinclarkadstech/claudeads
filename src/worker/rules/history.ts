/**
 * Replays the rules day by day over past data to find issues that were flagged and later cleared.
 * Used by the demo to show real "resolved" history; the server gets the same outcome incrementally,
 * one sync at a time, in engine.ts.
 */
import { addDays } from "../lib/dates";
import type { ProviderDailyMetric, ProviderEntity } from "../providers/types";
import { contextFromProviderData } from "./context";
import { fingerprintOf } from "./fingerprint";
import { evaluateDetailed } from "./rules";
import type { Finding, RuleContext } from "./types";

export interface ResolvedIssue {
  /** The finding as it last appeared before clearing. */
  finding: Finding;
  firstFlagged: string;
  lastFlagged: string;
  /** First day the issue was no longer detected. */
  clearedOn: string;
}

export function findResolvedIssues(opts: {
  account: RuleContext["account"];
  today: string;
  entities: ProviderEntity[];
  rows: ProviderDailyMetric[];
  lookbackDays?: number;
  /** Ignore issues flagged for fewer consecutive days than this (threshold noise). */
  minDays?: number;
}): ResolvedIssue[] {
  const lookback = opts.lookbackDays ?? 30;
  const minDays = opts.minDays ?? 3;
  const runs = new Map<string, { finding: Finding; start: string; last: string; days: number }>();
  const resolved = new Map<string, ResolvedIssue>();

  for (let back = lookback; back >= 0; back--) {
    const day = addDays(opts.today, -back);
    const { findings, superseded } = evaluateDetailed(
      contextFromProviderData({ account: opts.account, today: day, entities: opts.entities, rows: opts.rows }),
    );
    const live = new Map(findings.map((f) => [fingerprintOf(f), f]));
    const replaced = new Set(superseded.map(fingerprintOf));

    for (const [fp, f] of live) {
      const run = runs.get(fp);
      if (run) Object.assign(run, { finding: f, last: day, days: run.days + 1 });
      else runs.set(fp, { finding: f, start: day, last: day, days: 1 });
      resolved.delete(fp); // flagged again: an earlier clearing no longer counts
    }
    for (const [fp, run] of runs) {
      if (live.has(fp) || replaced.has(fp)) continue; // still ongoing (or replaced by a more specific card)
      runs.delete(fp);
      if (run.days >= minDays) resolved.set(fp, { finding: run.finding, firstFlagged: run.start, lastFlagged: run.last, clearedOn: day });
    }
  }
  return [...resolved.values()].sort((a, b) => b.clearedOn.localeCompare(a.clearedOn));
}
